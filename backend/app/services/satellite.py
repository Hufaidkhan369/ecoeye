from typing import List, Optional, Dict, Any
import httpx
from datetime import datetime, timedelta
from ..config import settings

STAC = settings.stac_api
COLLECTION = settings.stac_collection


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
