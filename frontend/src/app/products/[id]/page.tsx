import { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ProductDetail } from "@/lib/api";
import { API_BASE_URL, SITE_URL } from "@/shared/constants/config";
import {
  getProductSchema,
  getBreadcrumbSchema,
  serializeJsonLd,
} from "@/shared/utils/schema";
import { categoryListingPath } from "@/shared/utils/product-listing";
import { ProductDetailClient } from "./ProductDetailClient";

// Re-fetch product data at most once a minute, so admin price/stock changes
// show up quickly while crawlers still get a fully rendered page.
const REVALIDATE_SECONDS = 60;

// Loaded on the server so the product name, price, stock and structured data
// are in the HTML that Google's crawler receives. cache() shares one request
// between generateMetadata and the page.
const getProduct = cache(async (id: string): Promise<ProductDetail | null> => {
  if (!/^\d+$/.test(id)) return null;
  const res = await fetch(`${API_BASE_URL}/products/${id}`, {
    next: { revalidate: REVALIDATE_SECONDS },
  });
  if (res.status === 404) return null;
  if (!res.ok) {
    throw new Error(`Failed to load product ${id}: ${res.status}`);
  }
  return res.json();
});

function plainText(html: string | null | undefined, maxLength: number): string {
  const text = (html || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > maxLength ? `${text.slice(0, maxLength - 1).trimEnd()}…` : text;
}

type PageProps = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const product = await getProduct(id);
  if (!product) {
    return { title: "Product not found | 961shop", robots: { index: false } };
  }

  const url = `${SITE_URL}/products/${product.id}`;
  const description = plainText(product.description, 160) || product.name;
  const images = product.primary_image_url
    ? [{ url: product.primary_image_url, alt: product.name }]
    : undefined;

  return {
    title: `${product.name} | 961shop`,
    description,
    alternates: { canonical: url },
    openGraph: {
      title: product.name,
      description,
      url,
      siteName: "961shop",
      type: "website",
      images,
    },
    twitter: {
      card: "summary_large_image",
      title: product.name,
      description,
      images,
    },
    // Read by Meta and Pinterest; must match the visible price and stock.
    other: {
      "product:price:amount": Number(product.price).toFixed(2),
      "product:price:currency": "USD",
      "product:availability": product.stock_quantity > 0 ? "in stock" : "out of stock",
      ...(product.brand?.trim() ? { "product:brand": product.brand.trim() } : {}),
    },
  };
}

export default async function ProductDetailPage({ params }: PageProps) {
  const { id } = await params;
  const product = await getProduct(id);
  if (!product) notFound();

  const breadcrumbItems = [
    { name: "Home", url: SITE_URL },
    { name: "Products", url: `${SITE_URL}/products` },
    ...(product.category
      ? [{ name: product.category.name, url: `${SITE_URL}${categoryListingPath(product.category.name)}` }]
      : []),
    { name: product.name, url: `${SITE_URL}/products/${product.id}` },
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(getProductSchema(product)) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(getBreadcrumbSchema(breadcrumbItems)) }}
      />
      <ProductDetailClient product={product} />
    </>
  );
}
