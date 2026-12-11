import httpx

from app.core.config import settings

AVIATIONSTACK_BASE = "http://api.aviationstack.com/v1"


async def lookup_flight(flight_number: str) -> dict | None:
    if not settings.aviationstack_key:
        return None
    try:
        async with httpx.AsyncClient(timeout=15) as client:
            resp = await client.get(
                f"{AVIATIONSTACK_BASE}/flights",
                params={
                    "access_key": settings.aviationstack_key,
                    "flight_iata": flight_number,
                    "limit": 1,
                },
            )
            if resp.status_code != 200:
                return None
            data = resp.json()
            flights = data.get("data", [])
            if not flights:
                return None
            f = flights[0]
            dep = f.get("departure", {})
            arr = f.get("arrival", {})
            airline = f.get("airline", {})
            flight = f.get("flight", {})

            dep_airport = dep.get("airport") or dep.get("iata") or ""
            arr_airport = arr.get("airport") or arr.get("iata") or ""
            dep_city = dep.get("iata", "")
            arr_city = arr.get("iata", "")
            dep_time = dep.get("scheduled", "")
            arr_time = arr.get("scheduled", "")

            return {
                "flight_number": flight.get("iata", flight_number),
                "airline": airline.get("name", ""),
                "departure_airport": dep_airport,
                "arrival_airport": arr_airport,
                "departure_iata": dep_city,
                "arrival_iata": arr_city,
                "departure_time": dep_time,
                "arrival_time": arr_time,
                "status": f.get("status", ""),
                "name": f"{dep_city} \u2192 {arr_city}" if dep_city and arr_city else f"{flight_number}",
            }
    except Exception:
        return None
