"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { UnifiedLayout } from "@/shared/components";
import { ProductManager } from "@/shared/components/products/ProductManager";
import { Button } from "@/shared/components/ui/button";
import { SlidersHorizontal } from "lucide-react";
import { QuickViewModal } from "@/features/products/components/ui/QuickViewModal";
import { Product } from "@/shared/types/api.types";
import type { ListingView } from "@/shared/utils/product-listing";

interface ProductsPageClientProps {
  heading: string;
  intro: string | null;
  initialView: ListingView | null;
  categoryLinks: { name: string; href: string }[];
}

export function ProductsPageClient({
  heading,
  intro,
  initialView,
  categoryLinks,
}: ProductsPageClientProps) {
  const [showFilters, setShowFilters] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(
    null
  );

  const handleQuickView = (product: Product) => {
    setQuickViewProduct(product);
  };

  return (
    <UnifiedLayout
      pageHeaderProps={{
        backButton: { label: "Back to Home", href: "/" },
        title: "Discover Products",
        titleAs: "p",
        fullWidth: true,
      }}
    >
      <div className="w-full px-3 sm:px-4 lg:px-6 py-4">
        <div className="mb-4">
          <h1 className="text-xl sm:text-2xl font-bold text-foreground">{heading}</h1>
          {intro && (
            <p className="mt-1 text-sm text-muted-foreground max-w-3xl">{intro}</p>
          )}
        </div>
        <Suspense>
        <ProductManager defaultPageSize={10} initialView={initialView}>
          <div className="lg:flex lg:gap-3 lg:items-start">
            {/* Filters Sidebar */}
            <div
              className={`lg:flex-shrink-0 ${
                showFilters ? "block" : "hidden lg:block"
              }`}
            >
              <ProductManager.Filters layout="sidebar" />
            </div>

            {/* Main Content */}
            <div className="flex-1 min-w-0">
              {/* Mobile Filter Toggle */}
              <div className="flex items-center justify-between mb-6 lg:hidden">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowFilters(!showFilters)}
                >
                  <SlidersHorizontal className="h-4 w-4 mr-2" />
                  {showFilters ? "Hide Filters" : "Show Filters"}
                </Button>
              </div>

              {/* Search, Sort, and Items Per Page */}
              <ProductManager.Header
                showSearch={false}
                showSort={true}
                showItemsPerPage={true}
                showCount={false}
              />

              {/* Product Grid with Pagination */}
              <ProductManager.Grid
                cardVariant="grid"
                columns={5}
                showPagination={true}
                onQuickView={handleQuickView}
              />
            </div>
          </div>
        </ProductManager>
        </Suspense>

        {categoryLinks.length > 0 && (
          <nav aria-label="Product categories" className="mt-10 border-t border-border pt-6">
            <h2 className="text-sm font-semibold text-foreground mb-3">Browse by category</h2>
            <ul className="flex flex-wrap gap-2">
              {categoryLinks.map((category) => (
                <li key={category.href}>
                  <Link
                    href={category.href}
                    className="inline-block rounded-full border border-border px-3 py-1 text-xs text-muted-foreground hover:text-foreground hover:border-foreground/40 transition-colors"
                  >
                    {category.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </div>

      {/* Quick View Modal */}
      {quickViewProduct && (
        <QuickViewModal
          productId={quickViewProduct.id}
          isOpen={!!quickViewProduct}
          onClose={() => setQuickViewProduct(null)}
        />
      )}
    </UnifiedLayout>
  );
}
