import httpx

from app.core.config import settings

WEATHERAPI_BASE = "https://api.weatherapi.com/v1"


async def fetch_weather(lat: float, lng: float, date: str) -> dict | None:
    if not settings.weatherapi_key:
        return None
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            resp = await client.get(
                f"{WEATHERAPI_BASE}/history.json",
                params={
                    "key": settings.weatherapi_key,
                    "q": f"{lat},{lng}",
                    "dt": date,
                },
            )
            if resp.status_code != 200:
                return None
            data = resp.json()
            forecast = data.get("forecast", {}).get("forecastday", [])
            if not forecast:
                return None
            day = forecast[0].get("day", {})
            return {
                "temp_high": day.get("maxtemp_c"),
                "temp_low": day.get("mintemp_c"),
                "condition": day.get("condition", {}).get("text", ""),
                "data": {
                    "avgtemp_c": day.get("avgtemp_c"),
                    "maxwind_kph": day.get("maxwind_kph"),
                    "totalprecip_mm": day.get("totalprecip_mm"),
                    "avghumidity": day.get("avghumidity"),
                    "condition_icon": day.get("condition", {}).get("icon", ""),
                },
            }
    except Exception:
        return None


async def fetch_current_weather(lat: float, lng: float) -> dict | None:
    if not settings.weatherapi_key:
        return None
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            resp = await client.get(
                f"{WEATHERAPI_BASE}/current.json",
                params={"key": settings.weatherapi_key, "q": f"{lat},{lng}"},
            )
            if resp.status_code != 200:
                return None
            data = resp.json()
            current = data.get("current", {})
            location = data.get("location", {})
            return {
                "temp_high": current.get("temp_c"),
                "temp_low": current.get("temp_c"),
                "condition": current.get("condition", {}).get("text", ""),
                "data": {
                    "humidity": current.get("humidity"),
                    "wind_kph": current.get("wind_kph"),
                    "feelslike_c": current.get("feelslike_c"),
                    "condition_icon": current.get("condition", {}).get("icon", ""),
                    "location_name": location.get("name"),
                    "location_region": location.get("region"),
                    "location_country": location.get("country"),
                },
            }
    except Exception:
        return None
