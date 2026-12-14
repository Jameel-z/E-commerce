export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://961shop.com"
).replace(/\/+$/, "");

export const SITE_NAME = "961shop";

// Served by app/opengraph-image.tsx. Pages that set their own openGraph block
// do not inherit the root image, so they reference it explicitly.
export const DEFAULT_OG_IMAGE = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  alt: "961shop.com: laptops, computers, networking, CCTV and accessories in Lebanon",
};

export const SITE_DESCRIPTION =
  "Online store for laptops, computers, monitors, networking, CCTV cameras and accessories in Lebanon. Free delivery across Lebanon in 1–4 business days, cash on delivery, prices in USD including VAT.";

export const CONTACT = {
  // The business is not registered as a company yet, so the person who runs
  // it is named. Must match the business name details in Merchant Center.
  operator: "Hussein Hamdan",
  phone: {
    display: "+961 76 840474",
    tel: "+96176840474",
  },
  email: "support@961shop.com",
  // Must match the business address in Merchant Center exactly.
  address: {
    line1: "Zbib Building, Ground Floor, Main Road, Nmairiyeh",
    line2: "Nabatieh Governorate, Lebanon",
  },
};

export const SOCIAL_LINKS = {
  instagram: "https://www.instagram.com/961shop_lb",
  facebook: "https://www.facebook.com/profile.php?id=61557674957923",
};
