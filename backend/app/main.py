from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .db import init_db, SessionLocal
from .routers import core, analysis, stats, community
from .config import settings
from .services.satellite import KNOWN_SITES
from .services.detection import MODEL_VERSION, MODEL_NOTE
import asyncio

app = FastAPI(title="EcoEye API", version="1.0.0", description="AI-powered satellite landfill detection & environmental intelligence platform")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_origin, "http://localhost:5173", "http://127.0.0.1:5173", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(core.router)
app.include_router(analysis.router)
app.include_router(stats.router)
app.include_router(community.router)


@app.get("/")
async def root():
    return {"name": "EcoEye", "status": "ok", "model_version": MODEL_VERSION, "model_note": MODEL_NOTE}


async def _seed_background():
    """On first run, scan a few real known sites so the dashboard has real data."""
    await asyncio.sleep(2)
    try:
        from .models.entities import Detection
        from sqlalchemy import select, func
        async with SessionLocal() as db:
            count = (await db.execute(select(func.count(Detection.id)))).scalar() or 0
            if count > 0:
                return
        # scan first 4 known sites
        from .routers.analysis import analyze_location
        for s in KNOWN_SITES[:4]:
            try:
                async with SessionLocal() as db:
                    payload = {"lat": s["lat"], "lon": s["lon"], "name": s["name"],
                               "country": s["country"], "region": s["region"], "known": True, "max_cloud": 80}
                    # call the logic directly
                    from .routers.analysis import _ensure_zone
                    from .services.satellite import latest_observation
                    from .services.detection import score_site
                    from .services.alerts import maybe_create_alert
                    from .models.entities import Observation, Detection as Det
                    obs_data = await latest_observation(s["lat"], s["lon"], days_back=540, max_cloud=80)
                    if not obs_data:
                        continue
                    zone = await _ensure_zone(db, s["lat"], s["lon"], s["name"], s["country"], s["region"])
                    # avoid duplicate
                    from sqlalchemy import select as _sel
                    existing = (await db.execute(_sel(Observation).where(Observation.item_id == obs_data["item_id"]))).scalar_one_or_none()
                    if existing:
                        continue
                    obs = Observation(zone_id=zone.id, **obs_data)
                    db.add(obs); await db.flush()
                    analysis_res = await score_site(s["lat"], s["lon"], cloud_cover=obs_data.get("cloud_cover",20), known=True, image_url=obs_data.get("thumbnail") or obs_data.get("tile_url"))
                    det = Det(observation_id=obs.id, zone_id=zone.id, label="Potential Dumping Site",
                              lat=s["lat"], lon=s["lon"], area_ha=analysis_res["area_ha"], confidence=analysis_res["confidence"],
                              risk=analysis_res["risk"], model_version=analysis_res["model_version"], signals=analysis_res["signals"],
                              explanation=analysis_res["explanation"], status="requires_verification",
                              first_seen=obs.capture_date, last_seen=obs.capture_date)
                    db.add(det); await db.flush()
                    if analysis_res["risk"] in ("High","Critical") or analysis_res["confidence"] >= 0.6:
                        sev = "Critical" if analysis_res["risk"] == "Critical" else "High"
                        await maybe_create_alert(db, title=f"{'High-risk' if sev=='High' else 'Critical'} potential dumping site detected",
                            location=zone.name, lat=s["lat"], lon=s["lon"], reason=analysis_res["explanation"],
                            area_ha=analysis_res["area_ha"], change_pct=None, confidence=analysis_res["confidence"],
                            severity=sev, zone_id=zone.id, detection_id=det.id,
                            evidence={"observation_id": obs.id, "item_id": obs.item_id, "thumbnail": obs.thumbnail, "capture_date": obs.capture_date},
                            dedupe_key=f"det:{zone.id}:{obs.capture_date}:{analysis_res['risk']}")
                    await db.commit()
            except Exception as e:
                print(f"[seed] {s['name']}: {e}")
    except Exception as e:
        print(f"[seed] skipped: {e}")


@app.on_event("startup")
async def on_startup():
    await init_db()
    asyncio.create_task(_seed_background())
