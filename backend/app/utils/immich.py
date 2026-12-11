import httpx
from math import cos, radians, sin, asin, sqrt

from app.core.config import settings


async def search_assets_by_location(
    lat: float, lng: float, radius_km: float = 10, limit: int = 50
) -> list[dict]:
    if not settings.immich_url or not settings.immich_key:
        return []

    headers = {"x-api-key": settings.immich_key}
    base = settings.immich_url.rstrip("/")

    # Fetch geotagged assets via search/metadata (we filter by distance client-side
    # since some Immich versions don't support server-side location filtering).
    payload = {
        "withGeodata": True,
        "withExif": True,
        "type": "IMAGE",
        "take": 1000,
    }

    try:
        async with httpx.AsyncClient(timeout=30) as client:
            resp = await client.post(
                f"{base}/api/search/metadata",
                json=payload,
                headers=headers,
            )
            if resp.status_code == 200:
                data = resp.json()
                all_assets = data.get("assets", {}).get("items", [])
            else:
                all_assets = []
    except Exception:
        return []

    filtered = []
    for a in all_assets:
        exif = a.get("exifInfo") or {}
        exif_lat = exif.get("latitude")
        exif_lng = exif.get("longitude")
        if exif_lat is not None and exif_lng is not None:
            d = _haversine(lat, lng, float(exif_lat), float(exif_lng))
            if d <= radius_km:
                filtered.append(a)
                if len(filtered) >= limit:
                    break

    return filtered


async def download_asset(asset_id: str) -> bytes | None:
    if not settings.immich_url or not settings.immich_key:
        return None

    headers = {"x-api-key": settings.immich_key}
    base = settings.immich_url.rstrip("/")

    try:
        async with httpx.AsyncClient(timeout=60) as client:
            resp = await client.get(
                f"{base}/api/assets/{asset_id}/original",
                headers=headers,
            )
            if resp.status_code == 200:
                return resp.content
    except Exception:
        return None
    return None


def _haversine(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    R = 6371
    dlat = radians(lat2 - lat1)
    dlng = radians(lng2 - lng1)
    a = sin(dlat / 2) ** 2 + cos(radians(lat1)) * cos(radians(lat2)) * sin(dlng / 2) ** 2
    return R * 2 * asin(sqrt(a))
