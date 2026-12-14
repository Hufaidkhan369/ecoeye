from typing import List, Optional, Dict, Any
import httpx
from datetime import datetime, timedelta
from ..config import settings

STAC = settings.stac_api
COLLECTION = settings.stac_collection

# A small curated set of REAL, well-documented landfill/waste sites (coords from public records/OSM/Wikipedia).
# These are used as "known monitoring locations" with real satellite observations fetched live for them.
# Status is always presented honestly (known/reported site; satellite analysis is live).
KNOWN_SITES = [
    {"id":"ghazipur-delhi","name":"Ghazipur Landfill","country":"India","region":"Delhi","lat":28.6245,"lon":77.3278,"type":"known_landfill"},
    {"id":"bhalswa-delhi","name":"Bhalswa Landfill","country":"India","region":"Delhi","lat":28.7394,"lon":77.1577,"type":"known_landfill"},
    {"id":"okhla-delhi","name":"Okhla Landfill","country":"India","region":"Delhi","lat":28.5110,"lon":77.2836,"type":"known_landfill"},
    {"id":"deonar-mumbai","name":"Deonar Dumping Ground","country":"India","region":"Mumbai","lat":19.0711,"lon":72.9253,"type":"known_landfill"},
    {"id":"kodungaiyur-chennai","name":"Kodungaiyur Dump Yard","country":"India","region":"Chennai","lat":13.1401,"lon":80.2550,"type":"known_landfill"},
    {"id":"perungudi-chennai","name":"Perungudi Dump Yard","country":"India","region":"Chennai","lat":12.9578,"lon":80.2407,"type":"known_landfill"},
    {"id":"bellahalli-bengaluru","name":"Bellahalli Landfill","country":"India","region":"Bengaluru","lat":13.1686,"lon":77.6464,"type":"known_landfill"},
    {"id":"dhapa-kolkata","name":"Dhapa Landfill","country":"India","region":"Kolkata","lat":22.5392,"lon":88.4232,"type":"known_landfill"},
    {"id":"jawahar-nagar-hyderabad","name":"Jawahar Nagar Dump Yard","country":"India","region":"Hyderabad","lat":17.5245,"lon":78.5858,"type":"known_landfill"},
    {"id":"pirana-ahmedabad","name":"Pirana Landfill","country":"India","region":"Ahmedabad","lat":22.9803,"lon":72.5621,"type":"known_landfill"},
    {"id":"bordo-poniente-mexico","name":"Bordo Poniente (closed)","country":"Mexico","region":"Mexico City","lat":19.4547,"lon":-98.9997,"type":"known_landfill"},
    {"id":"fresh-kills-usa","name":"Fresh Kills (reclaimed)","country":"USA","region":"New York","lat":40.5762,"lon":-74.1873,"type":"known_landfill"},
    {"id":"olushosun-lagos","name":"Olusosun Dumpsite","country":"Nigeria","region":"Lagos","lat":6.5938,"lon":3.3815,"type":"known_landfill"},
    {"id":"dandora-nairobi","name":"Dandora Dumpsite","country":"Kenya","region":"Nairobi","lat":-1.2487,"lon":36.8964,"type":"known_landfill"},
    {"id":"matuail-dhaka","name":"Matuail Landfill","country":"Bangladesh","region":"Dhaka","lat":23.7106,"lon":90.4586,"type":"known_landfill"},
    {"id":"smokey-mountain-manila","name":"Smokey Mountain (historic)","country":"Philippines","region":"Manila","lat":14.6320,"lon":120.9606,"type":"known_landfill"},
]


async def stac_search(lat: float, lon: float, start: str, end: str, limit: int = 6, max_cloud: int = 40) -> List[Dict[str, Any]]:
    """Search Sentinel-2 L2A on Earth Search STAC for a point/time range. Returns feature list."""
    body = {
        "collections": [COLLECTION],
        "intersects": {"type": "Point", "coordinates": [lon, lat]},
        "datetime": f"{start}/{end}",
        "limit": limit,
        "query": {"eo:cloud_cover": {"lt": max_cloud}},
        "sortby": [{"field": "properties.datetime", "direction": "desc"}],
    }
    async with httpx.AsyncClient(timeout=40) as client:
        r = await client.post(f"{STAC}/search", json=body)
        r.raise_for_status()
        data = r.json()
    return data.get("features", [])


def feature_to_observation(feature: Dict[str, Any], lat: float, lon: float) -> Dict[str, Any]:
    props = feature.get("properties", {})
    assets = feature.get("assets", {})
    # pick useful assets
    def href(*keys):
        for k in keys:
            a = assets.get(k)
            if a and a.get("href"):
                return a["href"]
        return None
    thumb = href("thumbnail", "rendered_preview")
    visual = href("visual", "rendered_preview")
    return {
        "source": "Sentinel-2 L2A (Copernicus/ESA) via Earth Search STAC",
        "collection": COLLECTION,
        "item_id": feature.get("id"),
        "capture_date": (props.get("datetime") or "")[:10],
        "cloud_cover": float(props.get("eo:cloud_cover") or 0),
        "resolution_m": 10,
        "bbox": feature.get("bbox") or [],
        "center_lat": lat,
        "center_lon": lon,
        "assets": {
            "visual": visual,
            "thumbnail": thumb,
            "red": href("red", "B04"),
            "green": href("green", "B03"),
            "blue": href("blue", "B02"),
            "nir": href("nir", "B08"),
            "swir16": href("swir16", "B11"),
            "scl": href("scl"),
            "tilejson": href("tilejson"),
        },
        "thumbnail": thumb or visual,
        "tile_url": visual or thumb,
        "status": "actual",
    }


async def latest_observation(lat: float, lon: float, days_back: int = 365, max_cloud: int = 40) -> Optional[Dict[str, Any]]:
    end = datetime.utcnow().date()
    start = end - timedelta(days=days_back)
    start_s = start.isoformat() + "T00:00:00Z"
    end_s = end.isoformat() + "T23:59:59Z"
    feats = await stac_search(lat, lon, start_s, end_s, limit=1, max_cloud=max_cloud)
    if not feats:
        feats = await stac_search(lat, lon, start_s, end_s, limit=1, max_cloud=90)
    if not feats:
        return None
    return feature_to_observation(feats[0], lat, lon)


async def compare_observations(lat: float, lon: float, before: str, after: str, max_cloud: int = 50) -> Dict[str, Any]:
    """Fetch closest observation to before and after dates."""
    async def nearest(date_str):
        d = datetime.fromisoformat(date_str).date()
        s = (d - timedelta(days=45)).isoformat() + "T00:00:00Z"
        e = (d + timedelta(days=45)).isoformat() + "T23:59:59Z"
        feats = await stac_search(lat, lon, s, e, limit=8, max_cloud=max_cloud)
        if not feats:
            feats = await stac_search(lat, lon, s, e, limit=8, max_cloud=95)
        if not feats:
            return None
        # pick closest by date
        def dist(f):
            fd = (f.get("properties", {}).get("datetime") or "")[:10]
            try:
                return abs((datetime.fromisoformat(fd).date() - d).days)
            except Exception:
                return 9999
        best = min(feats, key=dist)
        return feature_to_observation(best, lat, lon)
    b = await nearest(before)
    a = await nearest(after)
    return {"before": b, "after": a}


async def geocode(query: str) -> List[Dict[str, Any]]:
    url = "https://nominatim.openstreetmap.org/search"
    params = {"q": query, "format": "json", "limit": 5}
    headers = {"User-Agent": "EcoEye/1.0 (environmental-monitoring-demo)"}
    async with httpx.AsyncClient(timeout=20, headers=headers) as client:
        r = await client.get(url, params=params)
        r.raise_for_status()
        items = r.json()
    return [{"name": i.get("display_name"), "lat": float(i["lat"]), "lon": float(i["lon"]), "type": i.get("type")} for i in items]
