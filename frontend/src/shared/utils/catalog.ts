import { API_BASE_URL } from "@/shared/constants/config";
import type { Category } from "@/shared/types/api.types";

export interface CatalogProduct {
  id: number;
  name: string;
  category_name: string | null;
  created_at: string;
  updated_at?: string | null;
}

const PAGE_SIZE = 1000;
const MAX_PAGES = 20;

async function fetchJson(path: string, revalidate: number): Promise<unknown> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    next: { revalidate },
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Error(`catalog_status_${res.status}`);
  return res.json();
}

/** Every product, following the API's pagination. Throws if the API fails. */
export async function fetchAllProducts(revalidate: number): Promise<CatalogProduct[]> {
  const all: CatalogProduct[] = [];
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const body = await fetchJson(`/products/?per_page=${PAGE_SIZE}&page=${page}`, revalidate);
    if (!Array.isArray(body)) throw new Error("catalog_bad_payload");
    all.push(...(body as CatalogProduct[]));
    if (body.length < PAGE_SIZE) break;
  }
  return all;
}

export async function fetchCategoryTree(revalidate: number): Promise<Category[]> {
  const body = await fetchJson("/categories/tree", revalidate);
  if (!Array.isArray(body)) throw new Error("catalog_bad_payload");
  return body as Category[];
}

export interface CategorySummary {
  name: string;
  parentName: string | null;
  productCount: number;
  lastModified: string | null;
}

/**
 * Categories that currently have products, with a parent counting its
 * children's products, as the listing page does.
 */
export function summarizeCategories(
  tree: Category[],
  products: CatalogProduct[]
): CategorySummary[] {
  const stats = new Map<string, { count: number; latest: string | null }>();
  for (const product of products) {
    const name = product.category_name || "Uncategorized";
    const changed = product.updated_at ?? product.created_at;
    const entry = stats.get(name) ?? { count: 0, latest: null };
    entry.count += 1;
    if (changed && (!entry.latest || changed > entry.latest)) entry.latest = changed;
    stats.set(name, entry);
  }

  const summaries: CategorySummary[] = [];
  for (const parent of tree) {
    const children = parent.children ?? [];
    let count = stats.get(parent.name)?.count ?? 0;
    let latest = stats.get(parent.name)?.latest ?? null;
    const childSummaries: CategorySummary[] = [];
    for (const child of children) {
      const childStats = stats.get(child.name);
      if (!childStats) continue;
      count += childStats.count;
      if (childStats.latest && (!latest || childStats.latest > latest)) latest = childStats.latest;
      childSummaries.push({
        name: child.name,
        parentName: parent.name,
        productCount: childStats.count,
        lastModified: childStats.latest,
      });
    }
    if (count > 0) {
      summaries.push({ name: parent.name, parentName: null, productCount: count, lastModified: latest });
      summaries.push(...childSummaries);
    }
  }
  return summaries;
}
