# reise

Travel aggregator.

## Run locally

```bash
cp .env.example .env
docker compose up -d --build
```

The app (API + built frontend) is served at http://localhost:8000. Create an
account on first visit. Database migrations run automatically on startup.

## Deploy with Coolify

1. Create a new resource in Coolify and choose **Docker Compose** pointing at
   this repository (root `docker-compose.yml`).
2. Set the environment variables below in Coolify (only `SECRET_KEY` is
   required for a basic deployment).
3. Deploy. Coolify builds the root `Dockerfile` and proxies traffic to the
   container port `8000`.

| Variable | Purpose |
| --- | --- |
| `SECRET_KEY` | JWT signing key; use a long random value |
| `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` | Bundled database credentials |
| `DATABASE_URL` | Optional; point at an external Postgres instead of the bundled `db` |
| `APP_PORT` | Host port to publish (default `8000`) |
| `PORT` | Port the app listens on inside the container (default `8000`) |
| `CORS_ORIGINS` | Comma-separated origins, only needed for a separate frontend |
| `WEATHERAPI_KEY`, `AVIATIONSTACK_KEY`, `IMMICH_URL`, `IMMICH_KEY`, `TAUCHE_API_KEY` | Optional integrations |

Database data and uploaded media persist in the `pgdata` and `uploads` volumes.
