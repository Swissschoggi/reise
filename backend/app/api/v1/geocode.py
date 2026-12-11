from fastapi import APIRouter, Query

from app.utils.geocode import reverse_geocode, search_geocode

router = APIRouter()


@router.get("/geocode/reverse")
async def reverse(lat: float = Query(), lng: float = Query()) -> dict:
    result = await reverse_geocode(lat, lng)
    if result:
        return result
    return {"country": None, "region": None}


@router.get("/geocode/search")
async def search(q: str = Query()) -> list[dict]:
    return await search_geocode(q)
