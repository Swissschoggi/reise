from fastapi import APIRouter

from app.api.v1 import auth, places, trips, activities, journal, expenses, wildlife, weather, gear, users

router = APIRouter(prefix="/v1")
router.include_router(auth.router, tags=["auth"])
router.include_router(users.router, prefix="/users", tags=["users"])
router.include_router(places.router, prefix="/places", tags=["places"])
router.include_router(trips.router, prefix="/trips", tags=["trips"])
router.include_router(activities.router, prefix="/activities", tags=["activities"])
router.include_router(journal.router, prefix="/journal", tags=["journal"])
router.include_router(expenses.router, prefix="/expenses", tags=["expenses"])
router.include_router(wildlife.router, prefix="/wildlife", tags=["wildlife"])
router.include_router(weather.router, prefix="/weather", tags=["weather"])
router.include_router(gear.router, prefix="/gear", tags=["gear"])
