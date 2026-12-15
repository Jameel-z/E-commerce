# E-commerce (961shop.com)

Online store for laptops, computers, networking, CCTV and accessories in Lebanon (English, LTR, USD prices incl. VAT, cash on delivery, WhatsApp contact). It is a client's production shop; the GitHub remote belongs to the client's developer. Storefront + admin dashboard (products, categories, banners, orders) on a FastAPI + PostgreSQL backend.

## Stack
- Frontend `frontend/`: Next.js 16 (App Router, `output: "standalone"`), React 19, Tailwind 4, Radix UI, TipTap 3 (product descriptions), react-hook-form + zod, axios, `@react-oauth/google`, reCAPTCHA v3. Node 20 in Docker.
- Backend `backend/`: FastAPI 0.116, SQLAlchemy 2 (sync, psycopg2), Pydantic 2, JWT (python-jose) + bcrypt, Redis cache + rate limiting, Resend email, fastembed (local MiniLM embeddings) + pgvector for semantic search, pg_trgm for keyword search. Python 3.11 in Docker. Dependencies pinned in `requirements.txt`.
- PostgreSQL 16, Redis 7, all via `docker-compose.yml`.

## Layout
- `backend/main.py`: app entry; on startup it creates the DB/tables, enables `vector` and `pg_trgm`, and runs inline `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` / index statements, then seeds the admin from env. New columns follow the same idempotent pattern there.
- `backend/{routers,crud,models,schemas,services,core}`: routers per resource (users, products, categories, carts, orders, banners); `core/` = config, security, middleware (security headers, static fallback), `rate_limit.py`, `recaptcha.py`, `sanitize.py` (nh3), `email.py`, `cache.py`, `seed.py`; `services/` = embeddings and image processing. Uploaded images live in `backend/static/{banners,categories,products}` (Docker volume `static_files`).
- `backend/scripts/backfill_embeddings.py` (run from `backend/`: `python -m scripts.backfill_embeddings [--force]`), `backend/scripts/sql/YYYY-MM-DD_*.sql` = one-off data fixes run by hand, each wrapped in a transaction with a backup table and undo statement.
- `frontend/src/app/*` pages (home, products, checkout, orders, wishlist, admin, policies, `sitemap.ts`, `robots.ts`, `feed.xml` Merchant Center product feed, `llms.txt`, `opengraph-image.tsx`), `src/features/{admin,auth,cart,orders,products}`, `src/shared/{components,constants,hooks,types,utils}`, `src/lib/api.ts` (single axios API client). Site constants, contact details and SITE_URL are in `src/shared/constants/config.ts`; JSON-LD builders in `src/shared/utils/schema.ts`.

## Commands
- Frontend (`cd frontend`): `npm ci`, `npm run dev` (:3000), `npm run build`, `npm start`. Next 16 removed `next lint`, so `npm run lint` may fail; use `npx eslint .` (flat config `eslint.config.mjs`) and `npx tsc --noEmit`. No tests exist.
- Backend (`cd backend`): create `venv`, `pip install -r requirements.txt`, `uvicorn main:app --reload` (needs `backend/.env` and a reachable Postgres/Redis). No tests exist.
- Whole stack: `docker compose up -d` (backend published on 8001, frontend on 3001, behind the client's nginx).
- `frontend/AGENTS.md` says this Next.js has breaking changes: read the matching guide in `frontend/node_modules/next/dist/docs/` before changing Next APIs.

## Deploy and backend
- Production: Docker images `ghcr.io/jameel-z/ecommerce-{backend,frontend}:latest` pulled by `docker compose` on an AWS Lightsail Ubuntu server (shared with another of the client's production apps; never touch its containers), nginx reverse proxy, Cloudflare in front. Frontend `NEXT_PUBLIC_*` values are build args baked at image build time. API at api.961shop.com, site at 961shop.com. There is no CI workflow in the repo.
- Building images on that server once froze it and took the site offline: build one image at a time or build off-server, and confirm with the owner before any server or Cloudflare change.
- Backend env names (`backend/.env`, gitignored, never commit): `SECRET_KEY`, `ALGORITHM`, `ACCESS_TOKEN_EXPIRE_MINUTES`, `ALLOWED_ORIGINS`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT`, `DB_NAME`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ORDER_NOTIFICATION_EMAIL`, `GOOGLE_CLIENT_ID`, `RECAPTCHA_SECRET_KEY`, `RECAPTCHA_ENABLED`, `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `FRONTEND_URL`, `ENABLE_API_DOCS`, `DOMAIN`, `ASSET_VERSION`, `REDIS_URL`.
- Frontend build args / env: `NEXT_PUBLIC_API_BASE_URL`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_GOOGLE_CLIENT_ID`, `NEXT_PUBLIC_RECAPTCHA_SITE_KEY`, `NEXT_PUBLIC_BUSINESS_NAME`, `NEXT_PUBLIC_WHATSAPP_BUSINESS_NUMBER`.
- Database changes: write idempotent SQL (inline in `main.py` for column additions, or a dated file in `backend/scripts/sql/` for data fixes with backup and undo). The owner applies SQL by hand; never run it against production yourself.
- `DOMAIN` decides static-file behavior: any non-live host redirects missing `/static/products|categories/*` to the live API host, so local dev shows live images.

## Conventions
- All data access is server-side through the FastAPI API; the frontend never talks to the DB. Admin routes use `require_admin`; guest carts exist and merge into the user cart on login (`routers/carts.py`).
- Rich-text product HTML is sanitized with nh3 on the backend; plain-text descriptions are derived with `html_to_text`. Uploaded images get a new random filename on every change and are served with `immutable` caching, so never overwrite a file in place.
- Product/category list endpoints are cached in Redis; after mutating products call `_invalidate_product_cache()` (in `routers/products.py`), and category "has stocked products" keys under `categories:*:stocked`.
- Sensitive and per-user pages (`/admin`, `/checkout`, `/orders`, `/profile`, `/wishlist`, auth pages) get `X-Robots-Tag: noindex` via `next.config.ts`; the CSP intentionally has no `script-src` (inline gtag, Meta Pixel, reCAPTCHA, Google Sign-In).
- All UI text is hard-coded English (no i18n library). Product pages render on the server so crawlers see name, price and stock.

## Gotchas
- Google Merchant Center and Google Ads for this shop were suspended for Misrepresentation and the appeals are closed. Keep storefront claims strictly factual and consistent: no fake discounts or strikethrough prices, warranty wording must match `/return-policy` (distributor warranty in Lebanon, not "official" manufacturer wording), the store name must not be used as a product brand in structured data, and operator name/address/phone in `src/shared/constants/config.ts` must match the Merchant Center business details. Never suggest creating a new Merchant Center or Ads account for the same business.
- Product/stock locations are shown as Beirut and Nabatieh only; no showroom mentions. Return policy: defective items plus a 1-day general window (keep policy pages, product schema and checkout consent aligned).
- Stale docs: `DEPLOYMENT.md` (old domain hamdancomputers.com, old server IP, a "Phase 3" GitHub Actions deploy workflow that does not exist), `frontend/README.md` (Node 18, `.env.local.example` that is not in the repo, localhost-only API), and the CLI-style steps in `backend/README.md`. The `docker-compose.yml` and code (961shop.com) are current. The `Link: rel=preconnect` header in `next.config.ts` and `LIVE_STATIC_HOST` in `core/middleware.py` hard-code api.961shop.com.
