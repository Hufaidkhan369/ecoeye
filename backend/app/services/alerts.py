from typing import Dict, Any
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from ..models.entities import Alert

SEVERITY_ORDER = {"Low": 1, "Medium": 2, "High": 3, "Critical": 4}

RECOMMEND = {
    "Critical": "Prioritise immediate field verification and notify municipal/environmental authority.",
    "High": "Schedule field inspection within 7 days and collect ground evidence.",
    "Medium": "Add to monitoring watchlist and review next satellite pass.",
    "Low": "Monitor routinely; no urgent action.",
}


def severity_for(change_pct: float, confidence: float, risk: str) -> str:
    if change_pct >= 25 or risk == "Critical":
        return "Critical"
    if change_pct >= 10 or risk == "High":
        return "High"
    if change_pct >= 3 or risk == "Medium":
        return "Medium"
    return "Low"


async def maybe_create_alert(db: AsyncSession, *, title: str, location: str, lat: float, lon: float,
                             reason: str, area_ha: float, change_pct: float | None, confidence: float,
                             severity: str, zone_id=None, detection_id=None, evidence: Dict[str, Any] = None,
                             dedupe_key: str = "") -> Alert | None:
    if dedupe_key:
        q = await db.execute(select(Alert).where(Alert.dedupe_key == dedupe_key))
        exists = q.scalar_one_or_none()
        if exists:
            return None
    alert = Alert(
        zone_id=zone_id, detection_id=detection_id, severity=severity, title=title,
        location=location, lat=lat, lon=lon, reason=reason, area_ha=area_ha,
        change_pct=change_pct, confidence=confidence,
        recommended_action=RECOMMEND.get(severity, RECOMMEND["Medium"]),
        evidence=evidence or {}, dedupe_key=dedupe_key,
    )
    db.add(alert)
    await db.flush()
    return alert
