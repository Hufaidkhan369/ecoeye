from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, desc
from typing import Optional
from ..db import get_db
from ..models.entities import MonitoringZone, Observation, Detection, Alert, ChangeEvent, CommunityReport
from ..services.satellite import latest_observation, compare_observations, geocode, stac_search, feature_to_observation
from ..services.detection import score_site, change_between, MODEL_VERSION, MODEL_NOTE
from ..services.alerts import maybe_create_alert, severity_for
from datetime import datetime, timedelta
import asyncio, json, os

router = APIRouter(prefix="/api", tags=["api"])

def zone_to_dict(z: MonitoringZone):
    return {"id": z.id, "name": z.name, "lat": z.lat, "lon": z.lon, "radius_km": z.radius_km,
            "country": z.country, "region": z.region, "frequency_days": z.frequency_days,
            "alert_threshold_pct": z.alert_threshold_pct, "active": z.active,
            "created_at": z.created_at.isoformat() if z.created_at else None}

def obs_to_dict(o: Observation):
    return {"id": o.id, "zone_id": o.zone_id, "source": o.source, "collection": o.collection,
            "item_id": o.item_id, "capture_date": o.capture_date, "cloud_cover": o.cloud_cover,
            "resolution_m": o.resolution_m, "bbox": o.bbox, "center_lat": o.center_lat, "center_lon": o.center_lon,
            "assets": o.assets, "thumbnail": o.thumbnail, "tile_url": o.tile_url, "status": o.status}

def det_to_dict(d: Detection, zone_name=None):
    signals = d.signals or {}
    ai = signals.get("ai_dump_probability")
    pred = "Likely illegal dumping (screening)" if ((ai is not None and float(ai) >= 0.5) or (ai is None and (d.confidence or 0) >= 0.5)) else "Unlikely illegal dumping (screening)"
    return {"id": d.id, "observation_id": d.observation_id, "zone_id": d.zone_id, "zone_name": zone_name,
            "label": d.label, "lat": d.lat, "lon": d.lon, "area_ha": d.area_ha, "confidence": d.confidence,
            "ai_dump_probability": ai, "prediction": pred,
            "risk": d.risk, "model_version": d.model_version, "signals": signals, "explanation": d.explanation,
            "status": d.status, "first_seen": d.first_seen, "last_seen": d.last_seen,
            "created_at": d.created_at.isoformat() if d.created_at else None}

def alert_to_dict(a: Alert):
    return {"id": a.id, "zone_id": a.zone_id, "detection_id": a.detection_id, "severity": a.severity,
            "title": a.title, "location": a.location, "lat": a.lat, "lon": a.lon, "reason": a.reason,
            "area_ha": a.area_ha, "change_pct": a.change_pct, "confidence": a.confidence,
            "recommended_action": a.recommended_action, "evidence": a.evidence, "read": a.read,
            "investigated": a.investigated, "created_at": a.created_at.isoformat() if a.created_at else None}

@router.get("/health")
async def health():
    return {"ok": True, "service": "EcoEye", "model_version": MODEL_VERSION}

@router.get("/model")
async def model_info():
    path = os.path.join(os.path.dirname(__file__), "..", "services", "model_weights.json")
    info = {"model_version": MODEL_VERSION, "model_note": MODEL_NOTE}
    try:
        with open(os.path.abspath(path), "r", encoding="utf-8") as f:
            info = json.load(f)
    except Exception:
        pass
    info["runtime_note"] = MODEL_NOTE
    return {"model": info}

@router.get("/known-sites")
async def known_sites():
    # No hardcoded sites. Use /api/analyze or /api/scan-grid to discover candidates from real Sentinel-2 data.
    return {"sites": []}

@router.get("/geocode")
async def geocode_api(q: str = Query(..., min_length=2)):
    try:
        return {"results": await geocode(q)}
    except Exception as e:
        raise HTTPException(502, f"Geocoding failed: {e}")

@router.get("/zones")
async def list_zones(db: AsyncSession = Depends(get_db)):
    res = await db.execute(select(MonitoringZone).order_by(desc(MonitoringZone.created_at)))
    return {"zones": [zone_to_dict(z) for z in res.scalars().all()]}

@router.post("/zones")
async def create_zone(payload: dict, db: AsyncSession = Depends(get_db)):
    z = MonitoringZone(
        name=payload.get("name") or f"Zone {payload.get('lat'):.3f},{payload.get('lon'):.3f}",
        lat=float(payload["lat"]), lon=float(payload["lon"]),
        radius_km=float(payload.get("radius_km", 2.0)),
        country=payload.get("country",""), region=payload.get("region",""),
        frequency_days=int(payload.get("frequency_days", 7)),
        alert_threshold_pct=float(payload.get("alert_threshold_pct", 15.0)),
        active=True,
    )
    db.add(z)
    await db.commit(); await db.refresh(z)
    return {"zone": zone_to_dict(z)}

@router.patch("/zones/{zone_id}")
async def update_zone(zone_id: int, payload: dict, db: AsyncSession = Depends(get_db)):
    z = await db.get(MonitoringZone, zone_id)
    if not z: raise HTTPException(404, "Zone not found")
    for k in ["name","radius_km","frequency_days","alert_threshold_pct","active","country","region"]:
        if k in payload: setattr(z, k, payload[k])
    await db.commit(); await db.refresh(z)
    return {"zone": zone_to_dict(z)}

@router.delete("/zones/{zone_id}")
async def delete_zone(zone_id: int, db: AsyncSession = Depends(get_db)):
    z = await db.get(MonitoringZone, zone_id)
    if not z: raise HTTPException(404, "Zone not found")
    await db.delete(z); await db.commit()
    return {"ok": True}

@router.get("/observations")
async def list_observations(zone_id: Optional[int] = None, limit: int = 50, db: AsyncSession = Depends(get_db)):
    q = select(Observation).order_by(desc(Observation.capture_date)).limit(limit)
    if zone_id: q = q.where(Observation.zone_id == zone_id)
    res = await db.execute(q)
    return {"observations": [obs_to_dict(o) for o in res.scalars().all()]}

@router.get("/detections")
async def list_detections(risk: Optional[str] = None, status: Optional[str] = None,
                          country: Optional[str] = None, limit: int = 200, db: AsyncSession = Depends(get_db)):
    q = select(Detection, MonitoringZone.name).outerjoin(MonitoringZone, Detection.zone_id == MonitoringZone.id).order_by(desc(Detection.confidence)).limit(limit)
    if risk: q = q.where(Detection.risk == risk)
    if status: q = q.where(Detection.status == status)
    res = await db.execute(q)
    rows = res.all()
    out = []
    for d, zname in rows:
        item = det_to_dict(d, zname)
        # attach country/region from zone if present
        if d.zone_id:
            z = await db.get(MonitoringZone, d.zone_id)
            item["country"] = z.country if z else ""
            item["region"] = z.region if z else ""
        else:
            item["country"] = ""; item["region"] = ""
        if country and item["country"].lower() != country.lower():
            continue
        out.append(item)
    return {"detections": out}

@router.get("/detections/{det_id}")
async def get_detection(det_id: int, db: AsyncSession = Depends(get_db)):
    d = await db.get(Detection, det_id)
    if not d: raise HTTPException(404, "Detection not found")
    z = await db.get(MonitoringZone, d.zone_id) if d.zone_id else None
    obs = await db.get(Observation, d.observation_id) if d.observation_id else None
    # history: other detections for same zone
    hist = []
    if d.zone_id:
        r = await db.execute(select(Detection).where(Detection.zone_id == d.zone_id).order_by(Detection.created_at))
        hist = [det_to_dict(x, z.name if z else None) for x in r.scalars().all()]
    alerts = []
    r2 = await db.execute(select(Alert).where(Alert.detection_id == det_id).order_by(desc(Alert.created_at)))
    alerts = [alert_to_dict(a) for a in r2.scalars().all()]
    # nearby context via nominatim reverse is expensive; provide OSM context link
    return {
        "detection": det_to_dict(d, z.name if z else None),
        "zone": zone_to_dict(z) if z else None,
        "observation": obs_to_dict(obs) if obs else None,
        "history": hist,
        "alerts": alerts,
        "model_note": MODEL_NOTE,
    }

@router.patch("/detections/{det_id}")
async def update_detection(det_id: int, payload: dict, db: AsyncSession = Depends(get_db)):
    d = await db.get(Detection, det_id)
    if not d: raise HTTPException(404, "Detection not found")
    if "status" in payload: d.status = payload["status"]
    await db.commit(); await db.refresh(d)
    return {"detection": det_to_dict(d)}

@router.get("/alerts")
async def list_alerts(severity: Optional[str]=None, unread: Optional[bool]=None, limit: int=100, db: AsyncSession = Depends(get_db)):
    q = select(Alert).order_by(desc(Alert.created_at)).limit(limit)
    if severity: q = q.where(Alert.severity == severity)
    if unread is True: q = q.where(Alert.read == False)  # noqa
    res = await db.execute(q)
    return {"alerts": [alert_to_dict(a) for a in res.scalars().all()]}

@router.patch("/alerts/{alert_id}")
async def update_alert(alert_id: int, payload: dict, db: AsyncSession = Depends(get_db)):
    a = await db.get(Alert, alert_id)
    if not a: raise HTTPException(404, "Alert not found")
    for k in ["read","investigated"]:
        if k in payload: setattr(a, k, bool(payload[k]))
    await db.commit(); await db.refresh(a)
    return {"alert": alert_to_dict(a)}

@router.post("/alerts/mark-all-read")
async def mark_all_read(db: AsyncSession = Depends(get_db)):
    res = await db.execute(select(Alert).where(Alert.read == False))  # noqa
    for a in res.scalars().all(): a.read = True
    await db.commit()
    return {"ok": True}
