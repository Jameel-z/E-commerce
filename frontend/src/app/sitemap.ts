import type { MetadataRoute } from "next";
import { SITE_URL } from "@/shared/constants/config";
import { categoryListingPath } from "@/shared/utils/product-listing";
import {
  fetchAllProducts,
  fetchCategoryTree,
  summarizeCategories,
} from "@/shared/utils/catalog";

// Rendered on request from catalog data cached for an hour. A failed catalog
// fetch is an error response, never a sitemap with the products missing:
// search engines keep their last good copy and retry.
export const dynamic = "force-dynamic";
const CATALOG_MAX_AGE_SECONDS = 3600;

const STATIC_PAGES: { path: string; priority: number }[] = [
  { path: "", priority: 1.0 },
  { path: "/products", priority: 0.9 },
  { path: "/about", priority: 0.6 },
  { path: "/contact", priority: 0.6 },
  { path: "/shipping-policy", priority: 0.5 },
  { path: "/return-policy", priority: 0.5 },
  { path: "/terms", priority: 0.4 },
  { path: "/privacy", priority: 0.4 },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, categoryTree] = await Promise.all([
    fetchAllProducts(CATALOG_MAX_AGE_SECONDS),
    fetchCategoryTree(CATALOG_MAX_AGE_SECONDS),
  ]);

  const staticPages: MetadataRoute.Sitemap = STATIC_PAGES.map(({ path, priority }) => ({
    url: `${SITE_URL}${path}`,
    priority,
  }));

  const categoryPages: MetadataRoute.Sitemap = summarizeCategories(categoryTree, products).map(
    (category) => ({
      url: `${SITE_URL}${categoryListingPath(category.name)}`,
      lastModified: category.lastModified ? new Date(category.lastModified) : undefined,
      priority: 0.7,
    })
  );

  const productPages: MetadataRoute.Sitemap = products.map((product) => ({
    url: `${SITE_URL}/products/${product.id}`,
    lastModified: new Date(product.updated_at ?? product.created_at),
    priority: 0.8,
  }));

  return [...staticPages, ...categoryPages, ...productPages];
}
