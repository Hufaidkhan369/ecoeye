import asyncio, pytest
from httpx import AsyncClient, ASGITransport
from app.main import app
from app.db import init_db

@pytest.fixture(scope="module", autouse=True)
def setup_db():
    asyncio.get_event_loop().run_until_complete(init_db())

@pytest.mark.anyio
async def test_root():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        r = await ac.get("/")
    assert r.status_code == 200
    # When the frontend is built, FastAPI serves the SPA shell at /.
    # Without a build it returns a small JSON status payload.
    if r.headers.get("content-type", "").startswith("text/html"):
        assert "EcoEye" in r.text
    else:
        assert r.json()["name"] == "EcoEye"

@pytest.mark.anyio
async def test_health():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        r = await ac.get("/api/health")
    assert r.status_code == 200

@pytest.mark.anyio
async def test_known_sites():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        r = await ac.get("/api/known-sites")
    assert r.status_code == 200
    assert len(r.json()["sites"]) >= 10

@pytest.mark.anyio
async def test_stats():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        r = await ac.get("/api/stats")
    assert r.status_code == 200
    assert "totals" in r.json()

@pytest.mark.anyio
async def test_zone_and_report():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        r = await ac.post("/api/zones", json={"lat":28.6,"lon":77.3,"name":"Test Zone","country":"India"})
        assert r.status_code == 200
        zid = r.json()["zone"]["id"]
        r2 = await ac.patch(f"/api/zones/{zid}", json={"active": False})
        assert r2.status_code == 200
        r3 = await ac.post("/api/reports", json={"lat":19.07,"lon":72.92,"description":"test"})
        assert r3.status_code == 200
