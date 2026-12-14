import { cache } from "react";
import type { Metadata } from "next";
import type { Category, Product } from "@/shared/types/api.types";
import { API_BASE_URL, DEFAULT_OG_IMAGE, SITE_URL } from "@/shared/constants/config";
import {
  getBreadcrumbSchema,
  getItemListSchema,
  serializeJsonLd,
} from "@/shared/utils/schema";
import {
  buildListingView,
  categoryListingPath,
  parseListingQuery,
  resolveListingCategory,
  type ListingQuery,
} from "@/shared/utils/product-listing";
import { ProductsPageClient } from "./ProductsPageClient";

const REVALIDATE_SECONDS = 300;

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

interface Catalog {
  products: Product[];
  categoryTree: Category[];
}

async function fetchList<T>(path: string): Promise<T[] | null> {
  try {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      next: { revalidate: REVALIDATE_SECONDS },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const body: unknown = await res.json();
    return Array.isArray(body) ? (body as T[]) : null;
  } catch {
    return null;
  }
}

// Null when the API is unreachable: the page then falls back to loading the
// catalog in the browser, exactly as it did before server rendering.
const getCatalog = cache(async (): Promise<Catalog | null> => {
  const [products, categoryTree] = await Promise.all([
    fetchList<Product>("/products/?per_page=1000"),
    fetchList<Category>("/categories/tree?with_products=true"),
  ]);
  if (!products || !categoryTree) return null;
  return { products, categoryTree };
});

interface ListingContext {
  query: ListingQuery;
  category: { name: string; parentName: string | null } | null;
  /** Clean URL path this listing is a variant of. */
  canonicalPath: string;
  /** False for searches, extra filters and unknown categories. */
  indexable: boolean;
}

function getListingContext(query: ListingQuery, catalog: Catalog | null): ListingContext {
  const category = catalog
    ? resolveListingCategory(query.categories, catalog.categoryTree)
    : null;
  const hasCategoryFilter = query.categories.length > 0;
  const basePath = category ? categoryListingPath(category.name) : "/products";
  const isReordered = query.hasExplicitSort || query.hasExplicitPageSize;
  const canonicalPath =
    query.page > 1 && !isReordered
      ? `${basePath}${basePath.includes("?") ? "&" : "?"}page=${query.page}`
      : basePath;

  return {
    query,
    category,
    canonicalPath,
    indexable:
      catalog !== null &&
      !query.search &&
      !query.inStock &&
      !query.onSale &&
      (!hasCategoryFilter || category !== null),
  };
}

function describeListing(context: ListingContext, totalProducts: number) {
  const { query, category } = context;
  const terms =
    "Prices in US Dollars including VAT, free delivery across Lebanon in 1–4 business days, cash on delivery.";

  if (query.search) {
    return {
      heading: `Search results for "${query.search}"`,
      title: `Search: ${query.search} | 961shop`,
      description: `Products matching "${query.search}" at 961shop. ${terms}`,
      intro: null,
    };
  }
  if (category) {
    const count = totalProducts === 1 ? "1 product" : `${totalProducts} products`;
    return {
      heading: category.name,
      title: `${category.name} in Lebanon | 961shop`,
      description: `${category.name} at 961shop: ${count}. ${terms}`,
      intro: `${count} in ${category.name}. ${terms}`,
    };
  }
  return {
    heading: "All Products",
    title: "All Products: Laptops, Networking, CCTV & Accessories | 961shop",
    description: `Browse the full 961shop catalog of laptops, monitors, networking, CCTV cameras and accessories. ${terms}`,
    intro: terms,
  };
}

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const query = parseListingQuery(await searchParams);
  const catalog = await getCatalog();
  const context = getListingContext(query, catalog);
  const totalProducts = catalog
    ? buildListingView(catalog.products, catalog.categoryTree, query).totalProducts
    : 0;
  const { title, description } = describeListing(context, totalProducts);
  const indexable = context.indexable && totalProducts > 0;

  return {
    title,
    description,
    alternates: { canonical: context.canonicalPath },
    ...(indexable ? {} : { robots: { index: false, follow: true } }),
    openGraph: {
      title,
      description,
      url: context.canonicalPath,
      siteName: "961shop",
      type: "website",
      images: [DEFAULT_OG_IMAGE],
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function ProductsPage({ searchParams }: PageProps) {
  const query = parseListingQuery(await searchParams);
  const catalog = await getCatalog();
  const context = getListingContext(query, catalog);

  // Search results are ranked by the API per query, so they load in the
  // browser; every other listing is rendered here from the cached catalog.
  const view =
    catalog && !query.search
      ? buildListingView(catalog.products, catalog.categoryTree, query)
      : null;
  const { heading, intro } = describeListing(context, view?.totalProducts ?? 0);

  const categoryLinks = (catalog?.categoryTree ?? []).flatMap((parent) => [
    { name: parent.name, href: categoryListingPath(parent.name) },
    ...(parent.children ?? []).map((child) => ({
      name: child.name,
      href: categoryListingPath(child.name),
    })),
  ]);

  const breadcrumbs = [
    { name: "Home", url: SITE_URL },
    { name: "Products", url: `${SITE_URL}/products` },
    ...(context.category?.parentName
      ? [
          {
            name: context.category.parentName,
            url: `${SITE_URL}${categoryListingPath(context.category.parentName)}`,
          },
        ]
      : []),
    ...(context.category
      ? [
          {
            name: context.category.name,
            url: `${SITE_URL}${categoryListingPath(context.category.name)}`,
          },
        ]
      : []),
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(getBreadcrumbSchema(breadcrumbs)) }}
      />
      {context.indexable && view && view.products.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: serializeJsonLd(
              getItemListSchema(heading, `${SITE_URL}${context.canonicalPath}`, view.products)
            ),
          }}
        />
      )}
      <ProductsPageClient
        heading={heading}
        intro={intro}
        initialView={view}
        categoryLinks={categoryLinks}
      />
    </>
  );
}
