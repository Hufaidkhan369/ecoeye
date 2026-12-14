from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
from ..db import get_db
from ..models.entities import CommunityReport

router = APIRouter(prefix="/api", tags=["community"])


@router.get("/reports")
async def list_reports(db: AsyncSession = Depends(get_db)):
    res = await db.execute(select(CommunityReport).order_by(desc(CommunityReport.created_at)).limit(200))
    out = []
    for r in res.scalars().all():
        out.append({"id": r.id, "lat": r.lat, "lon": r.lon, "description": r.description,
                    "photo_url": r.photo_url, "reporter": r.reporter, "status": r.status,
                    "admin_note": r.admin_note, "created_at": r.created_at.isoformat() if r.created_at else None})
    return {"reports": out}


@router.post("/reports")
async def create_report(payload: dict, db: AsyncSession = Depends(get_db)):
    r = CommunityReport(lat=float(payload["lat"]), lon=float(payload["lon"]),
                        description=payload.get("description",""),
                        photo_url=payload.get("photo_url",""),
                        reporter=payload.get("reporter","anonymous"))
    db.add(r); await db.commit(); await db.refresh(r)
    return {"report": {"id": r.id, "status": r.status}}


@router.patch("/reports/{report_id}")
async def update_report(report_id: int, payload: dict, db: AsyncSession = Depends(get_db)):
    r = await db.get(CommunityReport, report_id)
    if not r: raise HTTPException(404, "Not found")
    for k in ["status","admin_note"]:
        if k in payload: setattr(r, k, payload[k])
    await db.commit(); await db.refresh(r)
    return {"ok": True}
