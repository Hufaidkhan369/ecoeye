from typing import List, Optional, Dict, Any
import httpx
from datetime import datetime, timedelta
from ..config import settings

STAC = settings.stac_api
COLLECTION = settings.stac_collection

# Curated set of REAL, publicly documented landfill/waste dump sites (coords from public records/OSM/Wikipedia).
# Used as "known monitoring/reference locations" with real satellite observations fetched live for them.
# These are reference sites, not a complete inventory and not proof of current illegal dumping.
KNOWN_SITES = [
    # Delhi NCR
    {"id":"ghazipur-delhi","name":"Ghazipur Landfill","country":"India","region":"Delhi","lat":28.6245,"lon":77.3278,"type":"known_landfill"},
    {"id":"bhalswa-delhi","name":"Bhalswa Landfill","country":"India","region":"Delhi","lat":28.7394,"lon":77.1577,"type":"known_landfill"},
    {"id":"okhla-delhi","name":"Okhla Landfill","country":"India","region":"Delhi","lat":28.5110,"lon":77.2836,"type":"known_landfill"},
    # Mumbai / Pune
    {"id":"deonar-mumbai","name":"Deonar Dumping Ground","country":"India","region":"Mumbai","lat":19.0711,"lon":72.9253,"type":"known_landfill"},
    {"id":"kalyan-mumbai","name":"Kalyan Dumpsite (Adharwadi)","country":"India","region":"Mumbai","lat":19.2547,"lon":73.1325,"type":"known_landfill"},
    {"id":"uruli-devachi-pune","name":"Uruli Devachi Waste Depot","country":"India","region":"Pune","lat":18.4665,"lon":73.9565,"type":"known_landfill"},
    # Chennai
    {"id":"kodungaiyur-chennai","name":"Kodungaiyur Dump Yard","country":"India","region":"Chennai","lat":13.1401,"lon":80.2550,"type":"known_landfill"},
    {"id":"perungudi-chennai","name":"Perungudi Dump Yard","country":"India","region":"Chennai","lat":12.9578,"lon":80.2407,"type":"known_landfill"},
    # Bengaluru
    {"id":"bellahalli-bengaluru","name":"Bellahalli (Mittaganahalli) Landfill","country":"India","region":"Bengaluru","lat":13.1686,"lon":77.6464,"type":"known_landfill"},
    {"id":"mandur-bengaluru","name":"Mandur Landfill (closed)","country":"India","region":"Bengaluru","lat":13.0814,"lon":77.7381,"type":"known_landfill"},
    # Kolkata
    {"id":"dhapa-kolkata","name":"Dhapa Landfill","country":"India","region":"Kolkata","lat":22.5392,"lon":88.4232,"type":"known_landfill"},
    # Hyderabad
    {"id":"jawahar-nagar-hyderabad","name":"Jawahar Nagar Dump Yard","country":"India","region":"Hyderabad","lat":17.5245,"lon":78.5858,"type":"known_landfill"},
    # Ahmedabad / Surat
    {"id":"pirana-ahmedabad","name":"Pirana Landfill","country":"India","region":"Ahmedabad","lat":22.9803,"lon":72.5621,"type":"known_landfill"},
    {"id":"khajod-surat","name":"Khajod Dumpsite","country":"India","region":"Surat","lat":21.1180,"lon":72.7765,"type":"known_landfill"},
    # Other major Indian cities
    {"id":"bandhwari-gurugram","name":"Bandhwari Landfill","country":"India","region":"Gurugram-Faridabad","lat":28.3988,"lon":77.1699,"type":"known_landfill"},
    {"id":"bhandewadi-nagpur","name":"Bhandewadi Dump Yard","country":"India","region":"Nagpur","lat":21.1402,"lon":79.1385,"type":"known_landfill"},
    {"id":"brahmapuram-kochi","name":"Brahmapuram Waste Plant/Dump","country":"India","region":"Kochi","lat":9.9996,"lon":76.3781,"type":"known_landfill"},
    {"id":"trenching-ground-lucknow","name":"Shivri Trenching Ground","country":"India","region":"Lucknow","lat":26.7758,"lon":80.9432,"type":"known_landfill"},
    {"id":"panki-kanpur","name":"Panki Dumpsite","country":"India","region":"Kanpur","lat":26.4500,"lon":80.2100,"type":"known_landfill"},
    {"id":"jamalpur-ludhiana","name":"Jamalpur Dumpsite","country":"India","region":"Ludhiana","lat":30.8938,"lon":75.9086,"type":"known_landfill"},
    {"id":"vellalore-coimbatore","name":"Vellalore Dump Yard","country":"India","region":"Coimbatore","lat":10.9638,"lon":77.0138,"type":"known_landfill"},
    {"id":"sai-nagar-patna","name":"Ramachak Bairiya Dumpsite","country":"India","region":"Patna","lat":25.5650,"lon":85.1950,"type":"known_landfill"},
    {"id":"bhubaneswar-bhuasuni","name":"Bhuasuni Dumpsite","country":"India","region":"Bhubaneswar","lat":20.2220,"lon":85.7920,"type":"known_landfill"},
    {"id":"guwahati-boragaon","name":"Boragaon Dumpsite","country":"India","region":"Guwahati","lat":26.1125,"lon":91.6860,"type":"known_landfill"},
    {"id":"chandigarh-dadumajra","name":"Dadumajra Dumpsite","country":"India","region":"Chandigarh","lat":30.7307,"lon":76.7222,"type":"known_landfill"},
    # A few international reference sites (kept for comparison/demo)
    {"id":"olushosun-lagos","name":"Olusosun Dumpsite","country":"Nigeria","region":"Lagos","lat":6.5938,"lon":3.3815,"type":"known_landfill"},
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
    scene_stats = {
        "cloud_cover_pct": float(props.get("eo:cloud_cover") or 0),
        "cloud_shadow_pct": float(props.get("s2:cloud_shadow_percentage") or 0),
        "high_proba_clouds_pct": float(props.get("s2:high_proba_clouds_percentage") or 0),
        "medium_proba_clouds_pct": float(props.get("s2:medium_proba_clouds_percentage") or 0),
        "thin_cirrus_pct": float(props.get("s2:thin_cirrus_percentage") or 0),
        "snow_ice_pct": float(props.get("s2:snow_ice_percentage") or 0),
        "vegetation_pct": float(props.get("s2:vegetation_percentage") or 0),
        "not_vegetated_pct": float(props.get("s2:not_vegetated_percentage") or 0),
        "water_pct": float(props.get("s2:water_percentage") or 0),
        "unclassified_pct": float(props.get("s2:unclassified_percentage") or 0),
        "dark_features_pct": float(props.get("s2:dark_features_percentage") or 0),
        "nodata_pct": float(props.get("s2:nodata_pixel_percentage") or 0),
        "saturated_defective_pct": float(props.get("s2:saturated_defective_pixel_percentage") or 0),
        "degraded_msi_pct": float(props.get("s2:degraded_msi_data_percentage") or 0),
        "sun_elevation": float(props.get("view:sun_elevation") or 0),
        "sun_azimuth": float(props.get("view:sun_azimuth") or 0),
        "view_incidence_angle": float(props.get("view:incidence_angle") or 0),
        "mean_solar_zenith": float(props.get("s2:mean_solar_zenith") or 0),
        "platform": props.get("platform"),
        "processing_baseline": props.get("s2:processing_baseline"),
    }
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
            "nir08": href("nir08", "B8A"),
            "swir16": href("swir16", "B11"),
            "swir22": href("swir22", "B12"),
            "scl": href("scl"),
            "aot": href("aot"),
            "wvp": href("wvp"),
            "tilejson": href("tilejson"),
            "scene_stats": scene_stats,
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
