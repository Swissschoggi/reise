import httpx


async def reverse_geocode(lat: float, lng: float) -> dict | None:
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            resp = await client.get(
                "https://nominatim.openstreetmap.org/reverse",
                params={"lat": lat, "lon": lng, "format": "json", "zoom": 10},
                headers={"User-Agent": "Reise/1.0"},
            )
            if resp.status_code != 200:
                return None
            data = resp.json()
            if "address" not in data:
                return None
            addr = data["address"]
            return {
                "country": addr.get("country"),
                "region": (
                    addr.get("state")
                    or addr.get("region")
                    or addr.get("county")
                    or addr.get("city")
                    or addr.get("town")
                    or addr.get("village")
                ),
            }
    except Exception:
        return None


async def search_geocode(query: str) -> list[dict]:
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            resp = await client.get(
                "https://nominatim.openstreetmap.org/search",
                params={"q": query, "format": "json", "limit": 5, "addressdetails": 1},
                headers={"User-Agent": "Reise/1.0"},
            )
            if resp.status_code != 200:
                return []
            data = resp.json()
            results = []
            for item in data:
                addr = item.get("address", {})
                results.append({
                    "display_name": item.get("display_name", ""),
                    "lat": float(item["lat"]),
                    "lng": float(item["lon"]),
                    "country": addr.get("country"),
                    "region": (
                        addr.get("state")
                        or addr.get("region")
                        or addr.get("county")
                        or addr.get("city")
                        or addr.get("town")
                        or addr.get("village")
                    ),
                })
            return results
    except Exception:
        return []
