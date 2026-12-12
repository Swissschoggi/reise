# reise

Travel aggregator.

## Run locally

```bash
cp .env.example .env
make up
```

`make up` uses `docker-compose.dev.yml`, which publishes the app on
`APP_PORT` (default `8000`). The app (API + built frontend) is served at
http://localhost:8000. Create an account on first visit. Database migrations
run automatically on startup.

## Deploy with Coolify

1. Create a new resource in Coolify and choose **Docker Compose** pointing at
   this repository (root `docker-compose.yml`).
2. Set the environment variables below in Coolify (only `SECRET_KEY` is
   required for a basic deployment).
3. In **Domains**, add the domain for the `reise` service and include the
   internal port, e.g. `https://reise.example.com:8000`. The port suffix tells
   Coolify's proxy which container port to reach; visitors still use normal
   HTTPS.
4. Deploy. Coolify builds the root `Dockerfile` and routes traffic over its
   Docker network.

The base compose intentionally does **not** publish host ports. A `ports:`
mapping bypasses Coolify's proxy and can make it forward to itself. Keep local
host publishing in `docker-compose.dev.yml` only.

| Variable | Purpose |
| --- | --- |
| `SECRET_KEY` | JWT signing key; use a long random value |
| `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` | Bundled database credentials |
| `DATABASE_URL` | Optional; point at an external Postgres instead of the bundled `db` |
| `PORT` | Port the app listens on inside the container (default `8000`); use the same value in the Coolify domain suffix |
| `APP_PORT` | Local only: host port published by `docker-compose.dev.yml` |
| `CORS_ORIGINS` | Comma-separated origins, only needed for a separate frontend |
| `WEATHERAPI_KEY`, `AVIATIONSTACK_KEY`, `IMMICH_URL`, `IMMICH_KEY`, `TAUCHE_API_KEY` | Optional integrations |
| `OPENAI_API_KEY` / `OPENAI_BASE_URL` / `OPENAI_MODEL` | Optional AI assistant (OpenAI-compatible endpoint; base URL defaults to OpenAI, model to `gpt-4o-mini`) |

Database data and uploaded media persist in the `pgdata` and `uploads` volumes.
