from fastapi import APIRouter

from app.api.v1 import auth, places

router = APIRouter(prefix="/v1")
router.include_router(auth.router, tags=["auth"])
router.include_router(places.router, prefix="/places", tags=["places"])
