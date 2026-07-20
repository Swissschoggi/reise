.PHONY: up down build logs migrate shell-app shell-db

up:
	docker compose up -d

down:
	docker compose down

build:
	docker compose build

logs:
	docker compose logs -f

migrate:
	docker compose exec reise alembic upgrade head

shell-app:
	docker compose exec reise bash

shell-db:
	docker compose exec db psql -U reise -d reise

migrations:
	docker compose exec reise alembic revision --autogenerate -m "$(m)"

test-backend:
	docker compose exec reise pytest
