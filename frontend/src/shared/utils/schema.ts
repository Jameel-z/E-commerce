import type { ProductDetail } from "@/shared/types/api.types";
import {
  CONTACT,
  SITE_DESCRIPTION,
  SITE_URL,
  SOCIAL_LINKS,
} from "@/shared/constants/config";
import type { FaqItem } from "@/shared/constants/faq";

const SITE_NAME = "961shop.com";
const CURRENCY = "USD";
const ORGANIZATION_ID = `${SITE_URL}/#organization`;
const WEBSITE_ID = `${SITE_URL}/#website`;

// "<" is escaped so a value containing "</script>" cannot end the JSON-LD
// block and inject markup.
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

// Must match the return policy in Merchant Center: Lebanon, defective products
// only (no change-of-mind returns, no exchanges), free collection.
const RETURN_POLICY = {
  "@type": "MerchantReturnPolicy",
  applicableCountry: "LB",
  returnPolicyCategory: "https://schema.org/MerchantReturnNotPermitted",
  itemDefectReturnFees: "https://schema.org/FreeReturn",
  merchantReturnLink: `${SITE_URL}/return-policy`,
};

export function getOrganizationSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "OnlineStore",
    "@id": ORGANIZATION_ID,
    name: SITE_NAME,
    alternateName: "961shop",
    url: SITE_URL,
    description: SITE_DESCRIPTION,
    email: CONTACT.email,
    telephone: CONTACT.phone.tel,
    areaServed: { "@type": "Country", name: "Lebanon" },
    sameAs: [SOCIAL_LINKS.instagram, SOCIAL_LINKS.facebook],
    logo: {
      "@type": "ImageObject",
      url: `${SITE_URL}/icon.jpg`,
    },
    // Must match the business address in Merchant Center exactly.
    address: {
      "@type": "PostalAddress",
      streetAddress: "Zbib Building, Ground Floor, Main Road",
      addressLocality: "Nmairiyeh",
      addressRegion: "Nabatieh Governorate",
      postalCode: "0000",
      addressCountry: "LB",
    },
    contactPoint: {
      "@type": "ContactPoint",
      telephone: CONTACT.phone.tel,
      contactType: "customer service",
      email: CONTACT.email,
      areaServed: "LB",
    },
    founder: { "@type": "Person", name: CONTACT.operator },
    hasMerchantReturnPolicy: RETURN_POLICY,
  };
}

export function getWebSiteSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    name: SITE_NAME,
    alternateName: "961shop",
    url: SITE_URL,
    inLanguage: "en",
    publisher: { "@id": ORGANIZATION_ID },
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${SITE_URL}/products?search={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

function stripHtml(html: string | null | undefined): string {
  return (html || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 5000);
}

export function getProductSchema(product: ProductDetail) {
  const price = parseFloat(product.price);
  const images: string[] = [];
  if (product.primary_image_url) images.push(product.primary_image_url);
  product.images?.forEach((img) => images.push(img.url));

  const availability =
    product.stock_quantity > 0
      ? "https://schema.org/InStock"
      : "https://schema.org/OutOfStock";

  // Same rule as the Merchant Center feed: an unset condition means new.
  const condition = (product.condition || "").toLowerCase();
  const itemCondition = condition.includes("refurb")
    ? "https://schema.org/RefurbishedCondition"
    : condition.includes("used")
      ? "https://schema.org/UsedCondition"
      : "https://schema.org/NewCondition";

  const schema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    url: `${SITE_URL}/products/${product.id}`,
    offers: {
      "@type": "Offer",
      url: `${SITE_URL}/products/${product.id}`,
      priceCurrency: CURRENCY,
      price: price.toFixed(2),
      availability,
      itemCondition,
      seller: {
        "@type": "OnlineStore",
        "@id": ORGANIZATION_ID,
        name: SITE_NAME,
      },
      shippingDetails: {
        "@type": "OfferShippingDetails",
        shippingRate: {
          "@type": "MonetaryAmount",
          value: "0",
          currency: CURRENCY,
        },
        shippingDestination: {
          "@type": "DefinedRegion",
          addressCountry: "LB",
        },
        deliveryTime: {
          "@type": "ShippingDeliveryTime",
          handlingTime: {
            "@type": "QuantitativeValue",
            minValue: 0,
            maxValue: 1,
            unitCode: "DAY",
          },
          transitTime: {
            "@type": "QuantitativeValue",
            minValue: 1,
            maxValue: 3,
            unitCode: "DAY",
          },
        },
      },
      hasMerchantReturnPolicy: RETURN_POLICY,
    },
  };

  // Same rules as the Merchant Center feed: never fall back to the store name
  // as the brand (we don't make these products), and send plain text.
  if (product.brand?.trim()) {
    schema.brand = { "@type": "Brand", name: product.brand.trim() };
  }
  const description = stripHtml(product.description);
  if (description) schema.description = description;
  if (images.length > 0) schema.image = images;
  if (product.sku) {
    schema.sku = product.sku;
    schema.mpn = product.sku;
  }
  if (product.category?.name) {
    schema.category = product.category.name;
  }

  return schema;
}

export function getBreadcrumbSchema(items: { name: string; url: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

export function getFaqSchema(items: FaqItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };
}

export function getItemListSchema(
  name: string,
  url: string,
  products: { id: number; name: string }[]
) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    url,
    numberOfItems: products.length,
    itemListElement: products.map((product, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: product.name,
      url: `${SITE_URL}/products/${product.id}`,
    })),
  };
}
