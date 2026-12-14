import type { MetadataRoute } from "next";
import { SITE_URL } from "@/shared/constants/config";

// Account, cart and checkout pages are personal and single-use. Search-result
// and filter URLs repeat the catalog, so only clean listing URLs are crawled.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin",
          "/checkout",
          "/orders",
          "/profile",
          "/wishlist",
          "/login",
          "/register",
          "/verify-email",
          "/*?*search=",
          "/*?*inStock=",
          "/*?*onSale=",
          "/*?*sort=",
          "/*?*perPage=",
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
