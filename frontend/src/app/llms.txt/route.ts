import { CONTACT, SITE_DESCRIPTION, SITE_URL } from "@/shared/constants/config";
import { STORE_FAQ } from "@/shared/constants/faq";
import { categoryListingPath } from "@/shared/utils/product-listing";
import {
  fetchAllProducts,
  fetchCategoryTree,
  summarizeCategories,
  type CategorySummary,
} from "@/shared/utils/catalog";

// /llms.txt: the store described for AI assistants in the Markdown layout of
// llmstxt.org. Every sentence restates a fact published elsewhere on the site.
const MAX_AGE_SECONDS = 3600;

function oneLine(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function linkLabel(value: string): string {
  return oneLine(value).replace(/[[\]]/g, "");
}

async function getCategories(): Promise<CategorySummary[]> {
  try {
    const [products, tree] = await Promise.all([
      fetchAllProducts(MAX_AGE_SECONDS),
      fetchCategoryTree(MAX_AGE_SECONDS),
    ]);
    return summarizeCategories(tree, products);
  } catch (error) {
    console.error(
      JSON.stringify({
        event: "llms_txt_catalog_unavailable",
        reason: error instanceof Error ? error.message : "unknown",
      })
    );
    return [];
  }
}

export async function GET() {
  const categories = await getCategories();

  const lines: string[] = [
    "# 961shop.com",
    "",
    `> ${SITE_DESCRIPTION}`,
    "",
    `961shop is an online store operated by ${CONTACT.operator} in Lebanon. It is a retailer, not a manufacturer. Orders are placed on the website and delivered to the customer's address in Lebanon only.`,
    "",
    "## Key facts",
    "",
    "- Delivery area: all regions of Lebanon. No shipping outside Lebanon.",
    "- Delivery cost: free on all orders, no minimum order amount.",
    "- Delivery time: 0–1 business days to prepare the order, then 1–3 business days in transit (1–4 business days in total).",
    "- Payment: cash on delivery only, in US Dollars. No online or card payment.",
    "- Prices: listed in US Dollars and include VAT.",
    "- Returns: only for items that arrive defective, damaged, or different from the order, reported within 48 hours of delivery. Free collection, then a replacement or full refund. No returns for change of mind.",
    "- Warranty: some products include one. The period is stated in the product description and it is serviced by the product's distributor in Lebanon through 961shop.",
    "- Product pages show the current price and stock; treat them as the source of truth.",
    "",
    "## Pages",
    "",
    `- [All products](${SITE_URL}/products): the full catalog with category filters.`,
    `- [Shipping policy](${SITE_URL}/shipping-policy): delivery area, time and cost.`,
    `- [Return policy](${SITE_URL}/return-policy): defective-item returns, refunds and warranty.`,
    `- [Terms and conditions](${SITE_URL}/terms): ordering, pricing and payment terms.`,
    `- [Privacy policy](${SITE_URL}/privacy): what data is collected and why.`,
    `- [About](${SITE_URL}/about): who runs the store and how it sells.`,
    `- [Contact](${SITE_URL}/contact): phone, WhatsApp, email and address.`,
  ];

  if (categories.length > 0) {
    lines.push("", "## Product categories", "");
    for (const category of categories) {
      const indent = category.parentName ? "  " : "";
      const count = category.productCount === 1 ? "1 product" : `${category.productCount} products`;
      lines.push(
        `${indent}- [${linkLabel(category.name)}](${SITE_URL}${categoryListingPath(category.name)}): ${count}`
      );
    }
  }

  lines.push("", "## Questions and answers", "");
  for (const item of STORE_FAQ) {
    lines.push(`### ${oneLine(item.question)}`, "", oneLine(item.answer), "");
  }

  lines.push(
    "## Contact",
    "",
    `- Address: ${CONTACT.address.line1}, ${CONTACT.address.line2}`,
    `- Phone and WhatsApp: ${CONTACT.phone.display}`,
    `- Email: ${CONTACT.email}`,
    "",
    "## More",
    "",
    `- [Sitemap](${SITE_URL}/sitemap.xml)`,
    ""
  );

  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": `public, max-age=${MAX_AGE_SECONDS}`,
    },
  });
}
