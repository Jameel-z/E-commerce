# Deployment Guide

## Stack
- Frontend: Next.js 16 (standalone build, Node 20) at https://961shop.com
- Backend: FastAPI (Python 3.11) at https://api.961shop.com
- Database: PostgreSQL 16 (the backend enables `pg_trgm` at startup and `vector` for semantic search when the extension is installed), cache and rate limiting: Redis 7
- Server: AWS Lightsail, Ubuntu, shared with another of the client's production apps (never touch its containers)
- Registry: GitHub Container Registry (GHCR)
- DNS/SSL: Cloudflare in front of the server's nginx reverse proxy

## Images
- `ghcr.io/jameel-z/ecommerce-backend:latest`
- `ghcr.io/jameel-z/ecommerce-frontend:latest`

The frontend's `NEXT_PUBLIC_*` values are build arguments baked in at image build time (see `docker-compose.yml`): `NEXT_PUBLIC_API_BASE_URL` (default `https://api.961shop.com`), `NEXT_PUBLIC_SITE_URL` (default `https://961shop.com`), `NEXT_PUBLIC_GOOGLE_CLIENT_ID` and `NEXT_PUBLIC_RECAPTCHA_SITE_KEY`.

## Server layout
- App: `~/E-commerce` (this repository, run with `docker compose`)
- Reverse proxy: `~/reverse-proxy/nginx.conf`, shared with the client's other app; the backend is published on port 8001 and the frontend on 3001 behind it
- Volumes: `postgres_data`, `redis_data`, `static_files` (uploaded banner, category and product images)

## Environment variables
The file `backend/.env` is never committed. It is created by hand on the server and read by the `db` and `backend` services. Names (values are secrets or per-environment, never put them in this repository):

```env
SECRET_KEY, ALGORITHM, ACCESS_TOKEN_EXPIRE_MINUTES
ALLOWED_ORIGINS          # the site and API origins
DB_USER, DB_PASSWORD, DB_HOST, DB_PORT, DB_NAME
POSTGRES_USER, POSTGRES_PASSWORD, POSTGRES_DB
ADMIN_EMAIL, ADMIN_PASSWORD, ORDER_NOTIFICATION_EMAIL
GOOGLE_CLIENT_ID, RECAPTCHA_SECRET_KEY, RECAPTCHA_ENABLED
RESEND_API_KEY, RESEND_FROM_EMAIL, FRONTEND_URL
ENABLE_API_DOCS, DOMAIN, ASSET_VERSION, REDIS_URL
```

`DOMAIN` decides static-file behaviour: any non-live host redirects missing `/static/products|categories/*` to the live API host. `docker-compose.yml` sets `DB_HOST=db` and `REDIS_URL` for the containers.

The frontend also reads `NEXT_PUBLIC_BUSINESS_NAME` and `NEXT_PUBLIC_WHATSAPP_BUSINESS_NUMBER`; `docker-compose.yml` and the frontend `Dockerfile` do not pass them as build arguments yet.

## Before any change on the server
- Confirm with the owner first. Read-only checks are fine.
- Do not build images on the server. Building there once froze it and took the site offline until a reboot; build off-server and push to GHCR, or build one image at a time and check the network interface afterwards.
- Database changes are idempotent SQL applied by hand (column additions are inline in `backend/main.py`; data fixes are dated files in `backend/scripts/sql/`, each with a backup table and undo statement). Never run SQL against production without the owner's go-ahead.

## First deploy (manual)
On the server, in `~/E-commerce`, with `backend/.env` in place:

```bash
docker compose pull
docker compose up -d
```

## Updating (no CI/CD)
There is no CI workflow in this repository; deployment is manual.

1. Build and push the images from a development machine (not the server):

```bash
docker build -t ghcr.io/jameel-z/ecommerce-backend:latest ./backend
docker push ghcr.io/jameel-z/ecommerce-backend:latest

docker build -t ghcr.io/jameel-z/ecommerce-frontend:latest \
  --build-arg NEXT_PUBLIC_API_BASE_URL=https://api.961shop.com \
  --build-arg NEXT_PUBLIC_SITE_URL=https://961shop.com \
  --build-arg NEXT_PUBLIC_GOOGLE_CLIENT_ID=<google client id> \
  --build-arg NEXT_PUBLIC_RECAPTCHA_SITE_KEY=<recaptcha site key> ./frontend
docker push ghcr.io/jameel-z/ecommerce-frontend:latest
```

2. On the server:

```bash
cd ~/E-commerce && docker compose pull && docker compose up -d
```

If an automated deploy is wanted later, it would be a GitHub Actions workflow that builds and pushes the images and then pulls them on the server; none exists today.
