from fastapi import APIRouter

from app.api.v1 import (
    accommodation,
    activities,
    assistant,
    atlas,
    auth,
    bookings,
    bucket_list,
    companions,
    costs,
    documents,
    expenses,
    gear,
    geocode,
    imports,
    itinerary,
    journal,
    media,
    packing,
    places,
    public,
    search,
    timeline,
    tours,
    trips,
    users,
    weather,
    wildlife,
)

router = APIRouter(prefix="/v1")
router.include_router(auth.router, tags=["auth"])
router.include_router(public.router, prefix="/public", tags=["public"])
router.include_router(geocode.router, tags=["geocode"])
router.include_router(users.router, prefix="/users", tags=["users"])
router.include_router(places.router, prefix="/places", tags=["places"])
router.include_router(trips.router, prefix="/trips", tags=["trips"])
router.include_router(tours.router, prefix="/tours", tags=["tours"])
router.include_router(bookings.router, prefix="/bookings", tags=["bookings"])
router.include_router(documents.router, prefix="/documents", tags=["documents"])
router.include_router(activities.router, prefix="/activities", tags=["activities"])
router.include_router(journal.router, prefix="/journal", tags=["journal"])
router.include_router(expenses.router, prefix="/expenses", tags=["expenses"])
router.include_router(costs.router, prefix="/costs", tags=["costs"])
router.include_router(wildlife.router, prefix="/wildlife", tags=["wildlife"])
router.include_router(weather.router, prefix="/weather", tags=["weather"])
router.include_router(gear.router, prefix="/gear", tags=["gear"])
router.include_router(timeline.router, prefix="/timeline", tags=["timeline"])
router.include_router(atlas.router, prefix="/atlas", tags=["atlas"])
router.include_router(assistant.router, prefix="/assistant", tags=["assistant"])
router.include_router(itinerary.router, prefix="/itinerary", tags=["itinerary"])
router.include_router(packing.packing_router, prefix="/packing", tags=["packing"])
router.include_router(packing.todos_router, prefix="/todos", tags=["todos"])
router.include_router(media.router, prefix="/media", tags=["media"])
router.include_router(companions.router, prefix="/companions", tags=["companions"])
router.include_router(search.router, prefix="/search", tags=["search"])
router.include_router(imports.router, prefix="/import", tags=["import"])
router.include_router(accommodation.router, prefix="/accommodations", tags=["accommodations"])
router.include_router(bucket_list.router, prefix="/bucket-list", tags=["bucket-list"])
