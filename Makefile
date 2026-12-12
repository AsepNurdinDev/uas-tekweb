COMPOSE = docker compose --env-file .env \
	-f infrastructure/compose.yaml \
	-f infrastructure/compose.production.yaml

.PHONY: help init build up up-local public deploy down restart ps logs migrate fresh seed shell key cache clear test config check-env

help:
	@echo "EventNih — Home Lab deployment commands"
	@echo "  make init       Create .env and generate secure APP_KEY/DB passwords"
	@echo "  make config     Validate Docker Compose configuration"
	@echo "  make build      Build production Docker images"
	@echo "  make up         Start app locally (127.0.0.1:8080)"
	@echo "  make public     Start app and Cloudflare Tunnel"
	@echo "  make deploy     Build, start public services, migrate and optimize"
	@echo "  make migrate    Run pending Laravel migrations (safe for existing data)"
	@echo "  make ps         Show container status"
	@echo "  make logs       Follow container logs"
	@echo "  make down       Stop containers without deleting volumes"
	@echo "  make shell      Open a shell in the Laravel container"

init:
	@command -v openssl >/dev/null 2>&1 || { echo "openssl is required on the Home Lab host."; exit 1; }
	@if [ ! -f .env ]; then cp .env.example .env; echo "Created .env from .env.example"; fi
	@if grep -q '^APP_KEY=$$' .env; then \
	  key=$$(openssl rand -base64 32 | tr -d '\n'); \
	  sed -i "s|^APP_KEY=.*|APP_KEY=base64:$$key|" .env; \
	  echo "Generated Laravel APP_KEY"; \
	fi
	@if grep -q '^DB_PASSWORD=CHANGE_THIS_DB_PASSWORD$$' .env; then \
	  password=$$(openssl rand -hex 32); \
	  sed -i "s|^DB_PASSWORD=CHANGE_THIS_DB_PASSWORD$$|DB_PASSWORD=$$password|" .env; \
	  echo "Generated MySQL application password"; \
	fi
	@if grep -q '^DB_ROOT_PASSWORD=CHANGE_THIS_DB_ROOT_PASSWORD$$' .env; then \
	  password=$$(openssl rand -hex 32); \
	  sed -i "s|^DB_ROOT_PASSWORD=CHANGE_THIS_DB_ROOT_PASSWORD$$|DB_ROOT_PASSWORD=$$password|" .env; \
	  echo "Generated MySQL root password"; \
	fi
	@echo "Review .env and add your Cloudflare Tunnel token and optional service keys."

check-env:
	@test -f .env || { echo ".env is missing. Run 'make init'."; exit 1; }
	@grep -q '^APP_KEY=base64:' .env || { echo "APP_KEY is missing. Run 'make init'."; exit 1; }
	@if grep -q '^DB_PASSWORD=CHANGE_THIS' .env; then echo "Replace DB_PASSWORD in .env."; exit 1; fi
	@if grep -q '^DB_ROOT_PASSWORD=CHANGE_THIS' .env; then echo "Replace DB_ROOT_PASSWORD in .env."; exit 1; fi
	@if grep -q '^APP_DEBUG=true' .env; then echo "APP_DEBUG must be false in production."; exit 1; fi

config: init check-env
	$(COMPOSE) config --quiet
	@echo "Docker Compose configuration is valid."

build: init check-env
	$(COMPOSE) build

up: init check-env
	$(COMPOSE) up -d --build

up-local: up

public: init check-env
	@grep -Eq '^CLOUDFLARE_TUNNEL_TOKEN=.{10,}' .env || { echo "Set CLOUDFLARE_TUNNEL_TOKEN in .env first."; exit 1; }
	$(COMPOSE) --profile public up -d --build

deploy: public migrate cache
	@echo "Deployment started. Check with 'make ps' and 'make logs'."

down:
	$(COMPOSE) down

restart:
	$(COMPOSE) restart

ps:
	$(COMPOSE) ps

logs:
	$(COMPOSE) logs -f

migrate:
	@$(COMPOSE) ps --status running --services | grep -qx backend || { echo "Backend is not running. Run 'make up' or 'make public' first."; exit 1; }
	$(COMPOSE) exec backend php artisan migrate --force

fresh:
	@echo "WARNING: this deletes and recreates every database table and destroys existing data."
	@read -r -p "Type YES to continue: " answer; [ "$$answer" = "YES" ]
	$(COMPOSE) exec backend php artisan migrate:fresh --force

seed:
	$(COMPOSE) exec backend php artisan db:seed --force

shell:
	$(COMPOSE) exec backend sh

key:
	$(COMPOSE) exec backend php artisan key:generate --show

cache:
	$(COMPOSE) exec backend php artisan optimize

clear:
	$(COMPOSE) exec backend php artisan optimize:clear

test:
	$(COMPOSE) exec backend php artisan test
