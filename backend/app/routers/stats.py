from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, desc
from ..db import get_db
from ..models.entities import MonitoringZone, Observation, Detection, Alert, CommunityReport
from ..services.detection import MODEL_VERSION

router = APIRouter(prefix="/api", tags=["stats"])


@router.get("/stats")
async def stats(db: AsyncSession = Depends(get_db)):
    async def count(q):
        r = await db.execute(q); return r.scalar() or 0
    total_zones = await count(select(func.count(MonitoringZone.id)))
    active_zones = await count(select(func.count(MonitoringZone.id)).where(MonitoringZone.active == True))  # noqa
    total_obs = await count(select(func.count(Observation.id)))
    total_det = await count(select(func.count(Detection.id)))
    high_risk = await count(select(func.count(Detection.id)).where(Detection.risk.in_(["High","Critical"])))
    requires_verification = await count(select(func.count(Detection.id)).where(Detection.status == "requires_verification"))
    unread_alerts = await count(select(func.count(Alert.id)).where(Alert.read == False))  # noqa
    critical_alerts = await count(select(func.count(Alert.id)).where(Alert.severity == "Critical"))
    total_area = (await db.execute(select(func.coalesce(func.sum(Detection.area_ha), 0.0)))).scalar() or 0.0
    reports = await count(select(func.count(CommunityReport.id)))

    # by risk
    by_risk = {}
    for rsk in ["Low","Medium","High","Critical"]:
        by_risk[rsk] = await count(select(func.count(Detection.id)).where(Detection.risk == rsk))

    # recent detections
    res = await db.execute(select(Detection).order_by(desc(Detection.created_at)).limit(10))
    recent = [{"id": d.id, "label": d.label, "lat": d.lat, "lon": d.lon, "area_ha": d.area_ha,
               "confidence": d.confidence, "risk": d.risk, "status": d.status,
               "last_seen": d.last_seen, "model_version": d.model_version} for d in res.scalars().all()]

    # detections over time (by last_seen date)
    res2 = await db.execute(select(Detection.last_seen, func.count(Detection.id), func.coalesce(func.sum(Detection.area_ha),0.0))
                            .where(Detection.last_seen.isnot(None))
                            .group_by(Detection.last_seen).order_by(Detection.last_seen))
    timeline = [{"date": row[0], "detections": row[1], "area_ha": round(row[2],2)} for row in res2.all()]

    # by country (from zones)
    res3 = await db.execute(select(MonitoringZone.country, func.count(Detection.id))
                            .join(Detection, Detection.zone_id == MonitoringZone.id)
                            .where(MonitoringZone.country != "")
                            .group_by(MonitoringZone.country).order_by(desc(func.count(Detection.id))))
    by_country = [{"country": r[0], "detections": r[1]} for r in res3.all()]

    return {
        "model_version": MODEL_VERSION,
        "totals": {
            "monitored_zones": total_zones,
            "active_zones": active_zones,
            "satellite_observations": total_obs,
            "detections": total_det,
            "high_priority": high_risk,
            "requires_verification": requires_verification,
            "unread_alerts": unread_alerts,
            "critical_alerts": critical_alerts,
            "total_estimated_area_ha": round(float(total_area), 2),
            "community_reports": reports,
        },
        "by_risk": by_risk,
        "recent_detections": recent,
        "timeline": timeline,
        "by_country": by_country,
    }
