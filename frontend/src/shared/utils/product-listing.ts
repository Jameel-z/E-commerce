import type { Category, Product } from "../types/api.types";
import type { SortOption } from "../types/product.types";
import {
  filterProducts,
  getTotalPages,
  paginateProducts,
  sortProducts,
} from "./product.utils";

// Server-side mirror of the URL handling in useProductFilters, so the first
// HTML of /products shows the same products the browser shows after loading.

export interface ListingQuery {
  search: string;
  categories: string[];
  inStock: boolean;
  onSale: boolean;
  sort: SortOption;
  hasExplicitSort: boolean;
  page: number;
  pageSize: number;
  hasExplicitPageSize: boolean;
}

export interface ListingView {
  products: Product[];
  totalPages: number;
  totalProducts: number;
}

export const DEFAULT_LISTING_PAGE_SIZE = 10;
const MAX_LISTING_PAGE_SIZE = 50;

type ParamValue = string | string[] | undefined;

function first(value: ParamValue): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

function positiveInt(value: string, fallback: number): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

export function parseListingQuery(
  params: Record<string, ParamValue>
): ListingQuery {
  const search = first(params.search).trim();
  const sort = first(params.sort);
  const perPage = first(params.perPage);
  return {
    search,
    categories: first(params.category)
      .split(",")
      .map((name) => name.trim())
      .filter(Boolean),
    inStock: first(params.inStock) === "true",
    onSale: first(params.onSale) === "true",
    sort: (sort || (search ? "relevance" : "newest")) as SortOption,
    hasExplicitSort: sort !== "",
    page: positiveInt(first(params.page), 1),
    pageSize: Math.min(
      positiveInt(perPage, DEFAULT_LISTING_PAGE_SIZE),
      MAX_LISTING_PAGE_SIZE
    ),
    hasExplicitPageSize: perPage !== "",
  };
}

export function buildListingView(
  products: Product[],
  categoryTree: Category[],
  query: ListingQuery
): ListingView {
  const filtered = filterProducts(
    products,
    {
      search: "",
      category: query.categories,
      minPrice: 0,
      maxPrice: 10000,
      inStock: query.inStock,
      onSale: query.onSale,
    },
    categoryTree
  );
  const sorted = sortProducts(filtered, query.sort);
  return {
    products: paginateProducts(sorted, query.page, query.pageSize),
    totalPages: getTotalPages(sorted.length, query.pageSize),
    totalProducts: sorted.length,
  };
}

/**
 * The single category a selection stands for: one category on its own, or a
 * parent selected together with its children (the header menu links that
 * way). Null when the selection is empty, mixed, or names an unknown category.
 */
export function resolveListingCategory(
  categories: string[],
  categoryTree: Category[]
): { name: string; parentName: string | null } | null {
  if (categories.length === 0) return null;
  const selected = new Set(categories);

  for (const parent of categoryTree) {
    const childNames = (parent.children ?? []).map((child) => child.name);
    if (selected.has(parent.name)) {
      const family = new Set([parent.name, ...childNames]);
      return categories.every((name) => family.has(name))
        ? { name: parent.name, parentName: null }
        : null;
    }
    if (categories.length === 1 && childNames.includes(categories[0])) {
      return { name: categories[0], parentName: parent.name };
    }
  }
  return null;
}

export function categoryListingPath(name: string): string {
  return `/products?category=${encodeURIComponent(name)}`;
}
