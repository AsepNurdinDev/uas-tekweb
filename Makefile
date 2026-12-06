COMPOSE = docker compose --env-file .env \
	-f infrastructure/compose.yaml \
	-f infrastructure/compose.production.yaml

.PHONY: help init build up up-local public down restart ps logs \
	migrate fresh seed shell key cache clear test config check-env

help:
	@echo "Commands:"
	@echo "  make init       Create .env and generate APP_KEY"
	@echo "  make config     Validate Docker Compose configuration"
	@echo "  make build      Build all Docker images"
	@echo "  make up         Start app for local/LAN use"
	@echo "  make public     Start app and Cloudflare Tunnel"
	@echo "  make down       Stop and remove containers (keeps volumes)"
	@echo "  make ps         Show container status"
	@echo "  make logs       Follow container logs"
	@echo "  make migrate    Run pending Laravel migrations"
	@echo "  make seed       Run Laravel seeders"
	@echo "  make fresh      WARNING: drop and recreate database tables"
	@echo "  make shell      Open a shell in the Laravel container"

init:
	@if [ ! -f .env ]; then cp .env.example .env; echo "Created .env from .env.example"; fi
	@if grep -q '^APP_KEY=$$' .env; then \
		php -r '$$p=".env"; $$s=file_get_contents($$p); $$k="base64:".base64_encode(random_bytes(32)); $$s=preg_replace("/^APP_KEY=$$/m", "APP_KEY=".$$k, $$s); file_put_contents($$p, $$s);'; \
		echo "Generated APP_KEY in .env"; \
	fi
	@echo "Review .env and replace the sample DB passwords and APP_URL before deployment."

build:
	$(COMPOSE) build

check-env:
	@if grep -Eq '^DB_PASSWORD=CHANGE_THIS|^DB_ROOT_PASSWORD=CHANGE_THIS' .env; then \
		echo "Set DB_PASSWORD and DB_ROOT_PASSWORD in .env before starting."; exit 1; \
	fi

up: init check-env
	$(COMPOSE) up -d --build

up-local: up

public: init check-env
	@if ! grep -q '^CLOUDFLARE_TUNNEL_TOKEN=.' .env; then \
		echo "Set CLOUDFLARE_TUNNEL_TOKEN in .env before running make public."; exit 1; \
	fi
	$(COMPOSE) --profile public up -d --build

down:
	$(COMPOSE) down

restart:
	$(COMPOSE) restart

ps:
	$(COMPOSE) ps

logs:
	$(COMPOSE) logs -f

migrate:
	@$(COMPOSE) ps --status running --services | grep -qx backend || { echo "Backend container is not running. Run 'make up' and inspect 'make logs' first."; exit 1; }
	$(COMPOSE) exec backend php artisan migrate --force

fresh:
	@echo "WARNING: this deletes and recreates all database tables."
	@read -r -p "Type YES to continue: " answer; [ "$$answer" = "YES" ]
	$(COMPOSE) exec backend php artisan migrate:fresh --force

seed:
	@$(COMPOSE) ps --status running --services | grep -qx backend || { echo "Backend container is not running. Run 'make up' and inspect 'make logs' first."; exit 1; }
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

config:
	$(COMPOSE) config
