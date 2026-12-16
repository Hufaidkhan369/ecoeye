from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
from ..db import get_db
from ..models.entities import MonitoringZone, Observation, Detection, Alert, ChangeEvent
from ..services.satellite import latest_observation, compare_observations, KNOWN_SITES
from ..services.detection import score_site, change_between, MODEL_VERSION, MODEL_NOTE
from ..services.alerts import maybe_create_alert, severity_for
from datetime import datetime

router = APIRouter(prefix="/api", tags=["analysis"])


async def _ensure_zone(db: AsyncSession, lat: float, lon: float, name: str = None, country="", region=""):
    # find existing close zone
    res = await db.execute(select(MonitoringZone))
    for z in res.scalars().all():
        if abs(z.lat - lat) < 0.01 and abs(z.lon - lon) < 0.01:
            return z
    z = MonitoringZone(name=name or f"Location {lat:.4f},{lon:.4f}", lat=lat, lon=lon,
                       country=country, region=region)
    db.add(z); await db.flush()
    return z


@router.post("/analyze")
async def analyze_location(payload: dict, db: AsyncSession = Depends(get_db)):
    """Fetch latest real Sentinel-2 observation for a location and run baseline analysis."""
    lat = float(payload["lat"]); lon = float(payload["lon"])
    name = payload.get("name")
    country = payload.get("country",""); region = payload.get("region","")
    known = bool(payload.get("known", False))
    max_cloud = int(payload.get("max_cloud", 60))

    try:
        obs_data = await latest_observation(lat, lon, days_back=540, max_cloud=max_cloud)
    except Exception as e:
        raise HTTPException(502, f"Satellite data fetch failed: {e}")
    if not obs_data:
        raise HTTPException(404, "No Sentinel-2 observation found for this location/time window. Try increasing cloud threshold or different dates.")

    zone = await _ensure_zone(db, lat, lon, name, country, region)
    # store observation
    obs = Observation(zone_id=zone.id, **obs_data)
    db.add(obs); await db.flush()

    analysis = await score_site(lat, lon, cloud_cover=obs_data.get("cloud_cover", 20), known=known, image_url=obs_data.get("thumbnail") or obs_data.get("tile_url"), scene_stats=(obs_data.get("assets") or {}).get("scene_stats"))
    det = Detection(
        observation_id=obs.id, zone_id=zone.id, label="Potential Dumping Site",
        lat=lat, lon=lon, area_ha=analysis["area_ha"], confidence=analysis["confidence"],
        risk=analysis["risk"], model_version=analysis["model_version"], signals=analysis["signals"],
        explanation=analysis["explanation"], status="requires_verification",
        first_seen=obs.capture_date, last_seen=obs.capture_date,
    )
    db.add(det); await db.flush()

    # alert if notable
    if analysis["risk"] in ("High", "Critical") or analysis["confidence"] >= 0.6:
        sev = "Critical" if analysis["risk"] == "Critical" else "High"
        await maybe_create_alert(
            db, title=f"{'High-risk' if sev=='High' else 'Critical'} potential dumping site detected",
            location=zone.name, lat=lat, lon=lon,
            reason=analysis["explanation"],
            area_ha=analysis["area_ha"], change_pct=None, confidence=analysis["confidence"],
            severity=sev, zone_id=zone.id, detection_id=det.id,
            evidence={"observation_id": obs.id, "item_id": obs.item_id, "thumbnail": obs.thumbnail, "capture_date": obs.capture_date},
            dedupe_key=f"det:{zone.id}:{obs.capture_date}:{analysis['risk']}",
        )

    await db.commit(); await db.refresh(det); await db.refresh(obs)
    ai = (det.signals or {}).get("ai_dump_probability")
    pred = "Likely illegal dumping (screening)" if ((ai is not None and float(ai) >= 0.5) or (ai is None and (det.confidence or 0) >= 0.5)) else "Unlikely illegal dumping (screening)"
    return {
        "zone": {"id": zone.id, "name": zone.name, "lat": zone.lat, "lon": zone.lon, "country": zone.country, "region": zone.region},
        "observation": {
            "id": obs.id, "source": obs.source, "collection": obs.collection, "item_id": obs.item_id,
            "capture_date": obs.capture_date, "cloud_cover": obs.cloud_cover, "resolution_m": obs.resolution_m,
            "bbox": obs.bbox, "thumbnail": obs.thumbnail, "tile_url": obs.tile_url, "assets": obs.assets, "status": obs.status,
        },
        "detection": {
            "id": det.id, "label": det.label, "lat": det.lat, "lon": det.lon, "area_ha": det.area_ha,
            "confidence": det.confidence, "ai_dump_probability": ai, "prediction": pred,
            "risk": det.risk, "model_version": det.model_version,
            "signals": det.signals, "explanation": det.explanation, "status": det.status,
        },
        "model_note": MODEL_NOTE,
    }


@router.post("/compare")
async def compare_location(payload: dict, db: AsyncSession = Depends(get_db)):
    """Compare two real Sentinel-2 observations for a location and estimate change."""
    lat = float(payload["lat"]); lon = float(payload["lon"])
    before = payload["before"]; after = payload["after"]
    name = payload.get("name") or f"Location {lat:.4f},{lon:.4f}"
    country = payload.get("country",""); region = payload.get("region","")
    known = bool(payload.get("known", False))
    if before >= after:
        raise HTTPException(400, "'before' date must be earlier than 'after' date")

    try:
        pair = await compare_observations(lat, lon, before, after, max_cloud=int(payload.get("max_cloud", 70)))
    except Exception as e:
        raise HTTPException(502, f"Satellite data fetch failed: {e}")
    if not pair.get("before") or not pair.get("after"):
        raise HTTPException(404, "Could not find Sentinel-2 observations for one or both dates. Try a wider date range or higher cloud threshold.")

    zone = await _ensure_zone(db, lat, lon, name, country, region)

    ob = Observation(zone_id=zone.id, **pair["before"])
    oa = Observation(zone_id=zone.id, **pair["after"])
    db.add_all([ob, oa]); await db.flush()

    s_before = await score_site(lat, lon, cloud_cover=pair["before"]["cloud_cover"], known=known, image_url=pair["before"].get("thumbnail") or pair["before"].get("tile_url"), scene_stats=((pair["before"].get("assets") or {}).get("scene_stats")))
    s_after = await score_site(lat, lon, cloud_cover=pair["after"]["cloud_cover"], known=known, image_url=pair["after"].get("thumbnail") or pair["after"].get("tile_url"), scene_stats=((pair["after"].get("assets") or {}).get("scene_stats")))
    # Use the two real scene analyses directly (honest: heuristic pixel analysis per scene).
    # A production system would diff aligned band rasters pixel-by-pixel.
    s_after_adj = dict(s_after)

    ch = change_between(s_before["area_ha"], s_before["confidence"], s_after_adj["area_ha"], s_after_adj["confidence"], s_before.get("signals"), s_after.get("signals"))

    det = Detection(
        observation_id=oa.id, zone_id=zone.id, label="Potential Dumping Site",
        lat=lat, lon=lon, area_ha=s_after_adj["area_ha"], confidence=s_after_adj["confidence"],
        risk=s_after["risk"], model_version=MODEL_VERSION, signals=s_after["signals"],
        explanation=s_after["explanation"], status="requires_verification",
        first_seen=pair["before"]["capture_date"], last_seen=pair["after"]["capture_date"],
    )
    db.add(det); await db.flush()

    ce = ChangeEvent(zone_id=zone.id, detection_id=det.id, before_obs_id=ob.id, after_obs_id=oa.id,
                     location_name=zone.name, lat=lat, lon=lon,
                     prev_area_ha=s_before["area_ha"], curr_area_ha=s_after_adj["area_ha"],
                     change_pct=ch["change_pct"], confidence=ch["confidence"], summary=ch["summary"])
    db.add(ce); await db.flush()

    # alert on expansion
    if ch["change_pct"] >= 10:
        sev = severity_for(ch["change_pct"], ch["confidence"], s_after["risk"])
        await maybe_create_alert(
            db, title=f"Potential landfill expansion detected ({ch['change_pct']:+.1f}%)",
            location=zone.name, lat=lat, lon=lon,
            reason=ch["summary"], area_ha=s_after_adj["area_ha"], change_pct=ch["change_pct"],
            confidence=ch["confidence"], severity=sev, zone_id=zone.id, detection_id=det.id,
            evidence={"before_item": ob.item_id, "after_item": oa.item_id,
                      "before_date": ob.capture_date, "after_date": oa.capture_date,
                      "before_thumb": ob.thumbnail, "after_thumb": oa.thumbnail},
            dedupe_key=f"chg:{zone.id}:{ob.item_id}:{oa.item_id}",
        )

    await db.commit()
    return {
        "zone": {"id": zone.id, "name": zone.name, "lat": zone.lat, "lon": zone.lon},
        "before": {"observation": pair["before"], "analysis": s_before},
        "after": {"observation": pair["after"], "analysis": s_after_adj},
        "change": ch,
        "model_note": MODEL_NOTE,
        "detection_id": det.id,
    }


def _site_matches_country(site: dict, country: str) -> bool:
    c = (country or "").strip().lower()
    if not c or c in ("all", "*"):
        return True
    return (site.get("country") or "").strip().lower() == c


@router.post("/scan-known")
async def scan_known(payload: dict = {}, db: AsyncSession = Depends(get_db)):
    """Scan curated known/reference waste sites with real latest Sentinel-2 observations.
    This is a reference-site scan (not a complete inventory)."""
    p = payload or {}
    limit = max(1, min(int(p.get("limit", 10)), 30))
    country = (p.get("country") or "").strip()
    include_global = bool(p.get("include_global", False))
    max_cloud = max(10, min(int(p.get("max_cloud", 70)), 95))

    sites = [s for s in KNOWN_SITES if _site_matches_country(s, country)]
    if country.lower() == "india" and include_global:
        sites = sites + [s for s in KNOWN_SITES if (s.get("country") or "").lower() != "india"]
    # de-dupe by id while preserving order
    seen = set(); ordered = []
    for s in sites:
        if s["id"] in seen: continue
        seen.add(s["id"]); ordered.append(s)
    sites = ordered[:limit]

    results = []
    errors = []
    for s in sites:
        try:
            r = await analyze_location({
                "lat": s["lat"], "lon": s["lon"], "name": s["name"],
                "country": s["country"], "region": s["region"], "known": True, "max_cloud": max_cloud
            }, db)
            results.append(r)
        except HTTPException as e:
            errors.append({"site": s["name"], "error": e.detail, "lat": s["lat"], "lon": s["lon"]})
        except Exception as e:
            errors.append({"site": s["name"], "error": str(e), "lat": s["lat"], "lon": s["lon"]})
    return {
        "scanned": len(results),
        "requested": len(sites),
        "country": country or "all",
        "results": results,
        "errors": errors,
        "model_note": MODEL_NOTE,
        "note": "Reference-site scan only. Results are screening indicators and require field verification.",
    }


def _grid_points(min_lat, max_lat, min_lon, max_lon, step_km: float, max_points: int):
    # Rough conversion near India latitudes.
    import math
    lat_step = max(0.1, step_km / 111.0)
    mid_lat = (min_lat + max_lat) / 2
    lon_step = max(0.1, step_km / (111.0 * max(0.35, math.cos(math.radians(mid_lat)))))
    points = []
    lat = min_lat
    row = 0
    while lat <= max_lat and len(points) < 500:
        lon_offset = (lon_step / 2) if (row % 2) else 0.0
        lon = min_lon + lon_offset
        while lon <= max_lon and len(points) < 500:
            points.append({"lat": round(lat, 4), "lon": round(lon, 4), "name": f"Grid {lat:.2f},{lon:.2f}"})
            lon += lon_step
        lat += lat_step
        row += 1
    # deterministic subsample if too many
    if len(points) > max_points:
        # spread selection across list
        idxs = [round(i * (len(points)-1) / (max_points-1)) for i in range(max_points)] if max_points > 1 else [0]
        points = [points[i] for i in idxs]
    return points[:max_points]


@router.post("/scan-grid")
async def scan_grid(payload: dict = {}, db: AsyncSession = Depends(get_db)):
    """Sample-scan a coarse grid to surface candidate hotspots for investigation.
    Honest limitations: coarse sampling only, screening heuristic only, not legal proof."""
    p = payload or {}
    country = (p.get("country") or "India").strip()
    max_points = max(4, min(int(p.get("max_points", 12)), 24))
    step_km = max(25.0, min(float(p.get("step_km", 140.0)), 300.0))
    max_cloud = max(10, min(int(p.get("max_cloud", 70)), 95))
    min_confidence = max(0.0, min(float(p.get("min_confidence", 0.45)), 0.95))

    bounds = p.get("bounds") or {}
    if bounds:
        try:
            min_lat = float(bounds["min_lat"]); max_lat = float(bounds["max_lat"])
            min_lon = float(bounds["min_lon"]); max_lon = float(bounds["max_lon"])
        except Exception:
            raise HTTPException(400, "bounds must include min_lat,max_lat,min_lon,max_lon")
        if min_lat >= max_lat or min_lon >= max_lon:
            raise HTTPException(400, "Invalid bounds")
        # keep bounded to reasonable area
        if (max_lat-min_lat) > 15 or (max_lon-min_lon) > 15:
            raise HTTPException(400, "Bounds too large for a sample scan. Use a smaller area (district/city/region).")
        points = _grid_points(min_lat, max_lat, min_lon, max_lon, step_km, max_points)
        scan_label = "custom bounds"
    else:
        if country.lower() != "india":
            raise HTTPException(400, "Default grid scan currently supports India only. Provide bounds or use /api/analyze.")
        # India-focused coarse sample (bounding box) - not full coverage.
        points = _grid_points(8.0, 33.5, 68.5, 90.5, step_km, max_points)
        scan_label = "India coarse sample"

    results = []
    errors = []
    for pt in points:
        try:
            r = await analyze_location({
                "lat": pt["lat"], "lon": pt["lon"], "name": pt["name"],
                "country": country or "India", "region": "Grid sample", "known": False, "max_cloud": max_cloud
            }, db)
            det = r.get("detection", {})
            if float(det.get("confidence", 0)) >= min_confidence or det.get("risk") in ("High", "Critical"):
                results.append(r)
        except HTTPException as e:
            errors.append({"point": pt, "error": e.detail})
        except Exception as e:
            errors.append({"point": pt, "error": str(e)})

    # sort candidates by confidence desc
    results.sort(key=lambda x: float((x.get("detection") or {}).get("confidence", 0)), reverse=True)
    return {
        "country": country or "India",
        "scan_label": scan_label,
        "scanned_points": len(points),
        "candidate_count": len(results),
        "candidates": results,
        "errors": errors,
        "model_note": MODEL_NOTE,
        "note": "Coarse sample scan only (not full coverage). Candidates are potential sites needing human/satellite follow-up and field verification. No result is proof of illegal dumping.",
    }
