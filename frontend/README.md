# E-Commerce Frontend

Next.js storefront and admin dashboard for 961shop.com. It talks only to the FastAPI backend in `../backend`; it never reaches the database.

## Features

- **Authentication**: JWT login and registration, Google sign-in, role-based access (admin routes)
- **Catalogue**: products and categories with filtering, keyword and semantic search
- **Cart**: guest cart in the browser, merged into the user cart on login
- **Orders**: checkout (cash on delivery), order tracking, wishlist
- **Admin dashboard** (`/admin`): products, categories, banners and orders
- **SEO**: server-rendered product pages, `sitemap.ts`, `robots.ts`, Merchant Center `feed.xml`, `llms.txt`, Open Graph image

## Getting Started

### Prerequisites

- Node.js 20 (the version the Docker image uses)
- The FastAPI backend reachable from your machine (see `../backend/README.md`), or the live API

### Installation

1. Install dependencies:

```bash
npm ci
```

2. Create `.env.local` (git-ignored; there is no example file) with at least:

```
NEXT_PUBLIC_API_BASE_URL=<backend URL, for example http://localhost:8000>
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Optional: `NEXT_PUBLIC_GOOGLE_CLIENT_ID`, `NEXT_PUBLIC_RECAPTCHA_SITE_KEY`, `NEXT_PUBLIC_BUSINESS_NAME`, `NEXT_PUBLIC_WHATSAPP_BUSINESS_NUMBER`. Site constants and contact details live in `src/shared/constants/config.ts`.

3. Start the development server:

```bash
npm run dev
```

4. Open [http://localhost:3000](http://localhost:3000).

Other commands: `npm run build`, `npm start`. Next 16 removed `next lint`, so lint with `npx eslint .` and type-check with `npx tsc --noEmit`. There are no tests. Read `AGENTS.md`: this Next.js version has breaking changes, so check `node_modules/next/dist/docs/` before changing Next APIs.

## API Integration

All requests go through one axios client, `src/lib/api.ts`, against the backend's `/users`, `/products`, `/categories`, `/carts`, `/orders` and `/banners` routes. The base URL comes from `NEXT_PUBLIC_API_BASE_URL`, which is baked in at build time (a Docker build argument in production).

## Project Structure

- `src/app/` - App Router pages (home, products, checkout, orders, wishlist, admin, policies, auth pages) and the metadata routes
- `src/features/{admin,auth,cart,orders,products}` - feature code
- `src/shared/{components,constants,hooks,types,utils}` - shared UI, constants, hooks and JSON-LD builders
- `src/lib/api.ts` - API client
- `public/` - static assets

## Technologies Used

- Next.js 16 (App Router, `output: "standalone"`) and React 19
- TypeScript
- Tailwind CSS 4
- Radix UI components, TipTap (product descriptions), react-hook-form + zod
- Lucide React icons
