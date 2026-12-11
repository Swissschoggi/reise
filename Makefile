COMPOSE=docker compose -f docker-compose.yml -f docker-compose.dev.yml

.PHONY: up down build logs migrate shell-app shell-db migrations test-backend

up:
	$(COMPOSE) up -d

down:
	$(COMPOSE) down

build:
	$(COMPOSE) build

logs:
	$(COMPOSE) logs -f

migrate:
	$(COMPOSE) exec reise alembic upgrade head

shell-app:
	$(COMPOSE) exec reise bash

shell-db:
	$(COMPOSE) exec db psql -U reise -d reise

migrations:
	$(COMPOSE) exec reise alembic revision --autogenerate -m "$(m)"

test-backend:
	$(COMPOSE) exec reise pytest
