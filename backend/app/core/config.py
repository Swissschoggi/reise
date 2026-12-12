from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    database_url: str = "postgresql+asyncpg://reise:reise@localhost:5432/reise"
    redis_url: str = "redis://localhost:6379/0"

    minio_endpoint: str = "localhost:9000"
    minio_access_key: str = "reise"
    minio_secret_key: str = "reise123"
    minio_bucket: str = "reise-media"
    minio_region: str = "us-east-1"

    meilisearch_url: str = "http://localhost:7700"
    meilisearch_master_key: str = "reise-master-key"

    secret_key: str = "change-me-to-a-long-random-string"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 1440

    cors_origins: str = "http://localhost:5173"
    debug: bool = True
    weatherapi_key: str = ""
    aviationstack_key: str = ""
    immich_url: str = ""
    immich_key: str = ""
    tauche_api_key: str = ""
    openai_api_key: str = ""
    openai_base_url: str = "https://api.openai.com/v1"
    openai_model: str = "gpt-4o-mini"

    model_config = {"env_file": ".env", "extra": "allow"}


settings = Settings()
