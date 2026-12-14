import type { Metadata } from "next";
import {
  UnifiedLayout,
  HeroSection,
  FeaturesSection,
  FeaturedProductsSection,
  CategoryProductRowsSection,
  ShopByCategoriesSection,
} from "@/shared/components";
import { FaqSection } from "@/shared/components/sections/FaqSection";
import type { Banner } from "@/lib/api";
import type { Category, Product } from "@/shared/types";
import { API_BASE_URL } from "@/shared/constants/config";
import { STORE_FAQ } from "@/shared/constants/faq";
import { getFaqSchema, serializeJsonLd } from "@/shared/utils/schema";

// Rebuilt in the background at most every five minutes, so the page is served
// from cache (and cacheable by the CDN) instead of rendered on every request.
export const revalidate = 300;

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  openGraph: { url: "/" },
};

async function fetchJson<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      next: { revalidate },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

async function fetchCategories(): Promise<Category[]> {
  const featured = await fetchJson<Category[]>("/categories/featured?with_products=true");
  if (featured && featured.length >= 2) return featured;
  return (await fetchJson<Category[]>("/categories/?with_products=true")) ?? [];
}

export default async function HomePage() {
  const [banners, featuredProducts, categories] = await Promise.all([
    fetchJson<Banner[]>("/banners/"),
    fetchJson<Product[]>("/products/featured"),
    fetchCategories(),
  ]);

  return (
    <UnifiedLayout>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(getFaqSchema(STORE_FAQ)) }}
      />
      <HeroSection banners={banners ?? []} />
      <section className="bg-muted/30 pt-5 px-4 text-center">
        <h1 className="text-lg sm:text-xl font-bold text-foreground">
          Laptops, Computers, Networking &amp; CCTV in Lebanon
        </h1>
        <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
          Free delivery across Lebanon in 1–4 business days. Cash on delivery.
          Prices in US Dollars, VAT included.
        </p>
      </section>
      <ShopByCategoriesSection initialCategories={categories} />
      <FeaturedProductsSection products={featuredProducts ?? []} loading={false} error={null} />
      <CategoryProductRowsSection />
      <FeaturesSection />
      <FaqSection items={STORE_FAQ} />
    </UnifiedLayout>
  );
}
