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

    analysis = await score_site(lat, lon, cloud_cover=obs_data.get("cloud_cover", 20), known=known, image_url=obs_data.get("thumbnail") or obs_data.get("tile_url"))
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
    return {
        "zone": {"id": zone.id, "name": zone.name, "lat": zone.lat, "lon": zone.lon, "country": zone.country, "region": zone.region},
        "observation": {
            "id": obs.id, "source": obs.source, "collection": obs.collection, "item_id": obs.item_id,
            "capture_date": obs.capture_date, "cloud_cover": obs.cloud_cover, "resolution_m": obs.resolution_m,
            "bbox": obs.bbox, "thumbnail": obs.thumbnail, "tile_url": obs.tile_url, "assets": obs.assets, "status": obs.status,
        },
        "detection": {
            "id": det.id, "label": det.label, "lat": det.lat, "lon": det.lon, "area_ha": det.area_ha,
            "confidence": det.confidence, "risk": det.risk, "model_version": det.model_version,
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

    s_before = await score_site(lat, lon, cloud_cover=pair["before"]["cloud_cover"], known=known, image_url=pair["before"].get("thumbnail") or pair["before"].get("tile_url"))
    s_after = await score_site(lat, lon, cloud_cover=pair["after"]["cloud_cover"], known=known, image_url=pair["after"].get("thumbnail") or pair["after"].get("tile_url"))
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


@router.post("/scan-known")
async def scan_known(payload: dict = {}, db: AsyncSession = Depends(get_db)):
    """Scan a subset of known landfill sites (real locations) with real latest Sentinel-2 observations.
    limit defaults to 6 to keep it fast/responsible."""
    limit = int((payload or {}).get("limit", 6))
    sites = KNOWN_SITES[:limit]
    results = []
    errors = []
    for s in sites:
        try:
            r = await analyze_location({
                "lat": s["lat"], "lon": s["lon"], "name": s["name"],
                "country": s["country"], "region": s["region"], "known": True, "max_cloud": 70
            }, db)
            results.append(r)
        except HTTPException as e:
            errors.append({"site": s["name"], "error": e.detail})
        except Exception as e:
            errors.append({"site": s["name"], "error": str(e)})
    return {"scanned": len(results), "results": results, "errors": errors, "model_note": MODEL_NOTE}
