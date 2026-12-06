# Community Event — Docker & Home Lab

Stack:
- React + Vite frontend
- Laravel 13 REST API + PHP-FPM
- Nginx for frontend, API reverse proxy, and Laravel public files
- MySQL 8.4
- Optional Cloudflare Tunnel

## 1. Requirements

Install Docker Engine and the Docker Compose v2 plugin on the Home Lab machine.
The commands below assume Linux and are run from this project root.

## 2. Prepare environment

```bash
cp .env.example .env
make init
```

Edit `.env` before starting:
- Set `APP_URL` to the real public HTTPS domain.
- Replace `DB_PASSWORD` and `DB_ROOT_PASSWORD` with strong, different passwords.
- Keep `APP_DEBUG=false` for deployment.
- `VITE_API_BASE_URL` should remain `/api/v1` because the browser and API share the same domain.

Do not commit `.env`. It contains secrets.

## 3. Validate and build

```bash
make config
make build
```

The frontend build uses the checked-in `frontend/package-lock.json` through `npm ci`.
The Laravel image installs production Composer dependencies from `backend/composer.lock`.

## 4. Start locally

```bash
make up
```

Open:

```text
http://localhost:8080
```

The port is bound to `127.0.0.1` on purpose. Cloudflare Tunnel reaches the frontend over the internal Docker network. If you intentionally want direct LAN access without Cloudflare, change the `ports` mapping in `infrastructure/compose.yaml` from `127.0.0.1:8080:80` to `8080:80`.

## 5. Initialize database

Wait until MySQL is healthy, then run:

```bash
make migrate
make seed
```

`make seed` is optional. It runs the project's current Laravel seeders.

The database is stored in the named Docker volume `database-data`; uploaded files are stored in `backend-storage`.

**Do not run `make fresh` on a database containing data.** It drops and recreates all tables.

## 6. Publish with Cloudflare Tunnel

1. Add the domain to Cloudflare and make sure its DNS is managed by Cloudflare.
2. In Cloudflare Zero Trust, create a Tunnel and copy its tunnel token.
3. Put the token in `.env`:

```env
CLOUDFLARE_TUNNEL_TOKEN=your_real_tunnel_token
```

4. Configure a Public Hostname in the tunnel:
   - Hostname: your chosen domain, e.g. `events.example.com`
   - Service type: HTTP
   - URL: `http://frontend:80`
5. Start the public profile:

```bash
make public
```

Cloudflare Tunnel connects to the frontend Nginx container. Nginx forwards `/api/...` and `/storage/...` internally to the Laravel Nginx container.

## 7. Useful commands

```bash
make ps
make logs
make migrate
make seed
make restart
make down
```

To inspect a specific service:

```bash
docker compose --env-file .env \
  -f infrastructure/compose.yaml \
  -f infrastructure/compose.production.yaml logs -f backend
```

## 8. Updating the application

After pulling new source code:

```bash
make build
make up
make migrate
```

Back up MySQL and uploaded files before upgrades. The persistent volumes are not removed by `make down`.

## 9. Important implementation notes

- Frontend API calls use the same-origin path `/api/v1`, avoiding hard-coded localhost URLs in the production build.
- The frontend Nginx container serves the React SPA and proxies API and uploaded-file requests.
- The Laravel Nginx container is built from `backend/public`; it does not mount the host's backend source tree.
- Laravel PHP-FPM and Nginx share only the persistent storage volume for uploaded files.
- The old absolute `backend/public/storage` symlink has been removed. Nginx serves `/storage/` directly from the shared `backend-storage` volume.
- The backend container receives only the environment variables it needs. The Cloudflare token and MySQL root password are not passed into PHP-FPM.
- Cloudflare Tunnel is optional and starts only with the `public` profile.
