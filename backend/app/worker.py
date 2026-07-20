import asyncio

from arq import create_pool
from arq.connections import RedisSettings

from app.core.config import settings


async def startup(ctx):
    pass


async def shutdown(ctx):
    pass


async def process_photo(ctx, object_key: str):
    """Generate thumbnails, extract metadata."""
    pass


async def process_gpx(ctx, object_key: str):
    """Parse GPX, extract track points, stats."""
    pass


async def process_video(ctx, object_key: str):
    """Generate thumbnail, extract metadata."""
    pass


async def index_place(ctx, place_id: str):
    """Index a place in Meilisearch."""
    pass


class WorkerSettings:
    functions = [process_photo, process_gpx, process_video, index_place]
    on_startup = startup
    on_shutdown = shutdown
    redis_settings = RedisSettings.from_dsn(settings.redis_url)


if __name__ == "__main__":
    from arq.worker import create_worker

    asyncio.run(create_worker(WorkerSettings).run())
