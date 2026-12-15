# FastAPI E-commerce Backend

REST API for 961shop.com: products, categories, banners, carts, orders and users, with an admin role for the dashboard.

## Features

- **Authentication and authorization**: JWT (python-jose) with bcrypt passwords, Google sign-in, email verification, admin-only routes via `require_admin`
- **Catalogue**: products, categories (tree, featured, per-row pins) and homepage banners; admin CRUD; image upload and processing (`services/image_services.py`); rich-text descriptions sanitized with nh3
- **Search**: keyword search with `pg_trgm`; semantic search with fastembed (local MiniLM) and pgvector when the `vector` extension is installed
- **Carts**: persistent user carts and guest carts, merged on login, with stock validation
- **Orders**: creation, history, admin status updates, cash on delivery, email notifications through Resend
- **Protection**: reCAPTCHA v3 on public forms, Redis-backed rate limiting, security-header middleware

## Tech Stack

- FastAPI, Pydantic 2, SQLAlchemy 2 (sync, psycopg2)
- PostgreSQL 16, Redis 7 (cache and rate limiting)
- python-jose + bcrypt, Resend, fastembed
- Python 3.11 (Docker image); dependencies are pinned in `requirements.txt`

## Requirements

- Python 3.11
- PostgreSQL 16 and Redis 7 (the repository's `docker-compose.yml` provides both)

## Local setup

1. Create and activate a virtual environment:

```bash
python -m venv venv
source venv/bin/activate   # Windows: .\venv\Scripts\activate
```

2. Install dependencies:

```bash
pip install -r requirements.txt
```

3. Create `backend/.env` (git-ignored, never commit it). The variable names are listed in `core/config.py` and in `../DEPLOYMENT.md`; the required ones are `SECRET_KEY`, `ALGORITHM`, `ACCESS_TOKEN_EXPIRE_MINUTES`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT` and `DB_NAME`. Set `ENABLE_API_DOCS=true` to expose the interactive docs locally.

4. Start the API (needs a reachable PostgreSQL and Redis):

```bash
uvicorn main:app --reload
```

On startup the app creates the database and tables, enables the `pg_trgm` and `vector` extensions, runs idempotent `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` and index statements, and seeds the admin account from `ADMIN_EMAIL` / `ADMIN_PASSWORD`. New columns follow the same pattern in `main.py`.

With `ENABLE_API_DOCS=true` the interactive docs are at `/docs` (Swagger UI) and `/redoc`. They are off in production.

The whole stack can also be started with `docker compose up -d` from the repository root.

## API Endpoints

The routers are mounted without a global prefix. Admin-only routes use `require_admin`. The generated OpenAPI document (`/openapi.json`, when docs are enabled) is the full reference; the main groups are:

- **Users** (`/users`): `POST /token` (login), `POST /` (register), `GET /verify-email`, `GET` and `PATCH /me`, `POST /google-auth`, `GET /{user_id}`
- **Products** (`/products`): list with filtering and search, `/featured`, `/feed/meta`, product details, and admin create, update, delete and the featured flag (`PATCH /{product_id}/featured`)
- **Categories** (`/categories`): list, `/category-rows`, `/featured`, `/tree`, and admin create, update, delete, `/reorder`, row pins and the featured / category-row flags
- **Banners** (`/banners`): public list, `/all` for admins, and admin create, update, delete
- **Cart** (`/carts`): `GET /my-cart`, `POST /add-item`, `PATCH /update-item`, `DELETE /remove-item/{product_id}`, `DELETE /clear`, `GET /count`, `GET /payment-methods`, `POST /merge`
- **Orders** (`/orders`): `POST /create`, `GET /my-orders`, `GET /{order_id}`, `PATCH /{order_id}/status` (admin), `DELETE /{order_id}`, `GET /` (admin list)

## Project Structure

```
backend/
├── main.py            # App entry, startup migrations, seeding
├── database.py        # Engine and session
├── core/              # config, security, middleware, rate_limit, recaptcha, sanitize, email, cache, storage, seed
├── models/            # SQLAlchemy models (user, product, category, banner, cart, order, ...)
├── schemas/           # Pydantic schemas
├── crud/              # Data access per resource
├── routers/           # users, products, categories, banners, carts, orders
├── services/          # embedding_service.py, image_services.py
├── scripts/           # backfill_embeddings.py; sql/ = dated one-off data fixes run by hand
└── static/            # Uploaded images (banners, categories, products); a Docker volume in production
```

## Database changes

Write idempotent SQL: column additions go inline in `main.py`; data fixes are dated files in `scripts/sql/`, each wrapped in a transaction with a backup table and an undo statement. SQL is applied by hand by the owner and never run against production by tooling.

To fill product embeddings after enabling pgvector, run from `backend/`: `python -m scripts.backfill_embeddings [--force]`.
