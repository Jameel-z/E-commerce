import { CONTACT } from "./config";

export interface FaqItem {
  question: string;
  answer: string;
}

// Every answer restates a fact from the shipping, return and terms pages.
// Change those pages and this list together: Merchant Center compares them.
export const STORE_FAQ: FaqItem[] = [
  {
    question: "Where does 961shop deliver?",
    answer:
      "961shop delivers to all regions of Lebanon, in every governorate. We do not ship outside Lebanon.",
  },
  {
    question: "How much does delivery cost?",
    answer:
      "Delivery is free on all orders, with no minimum order amount. The price shown at checkout is the total you pay.",
  },
  {
    question: "How long does delivery take?",
    answer:
      "Orders are prepared within 0–1 business days and delivered within 1–3 business days after that, so most orders arrive within 1–4 business days of being placed.",
  },
  {
    question: "How do I pay?",
    answer:
      "The only payment method is cash on delivery. You pay the full order total in cash, in US Dollars, when the order is handed to you. No online or card payment is taken.",
  },
  {
    question: "Are prices in US Dollars, and do they include VAT?",
    answer:
      "Yes. All prices are listed in US Dollars and include VAT. Delivery is free, so the price on the product page is the total you pay.",
  },
  {
    question: "Can I return a product?",
    answer:
      "Returns are accepted only for items that arrive defective, damaged, or different from what you ordered. Contact us within 48 hours of delivery; we collect the item free of charge and send a replacement or give a full refund. Returns or exchanges for change of mind are not accepted.",
  },
  {
    question: "Do products come with a warranty?",
    answer:
      "Some products include a warranty. The period is different for each product and is stated in the product description. Warranties are serviced by the product's distributor in Lebanon, and you make the claim through 961shop.",
  },
  {
    question: "Who operates 961shop and how can I contact it?",
    answer: `961shop is an online store owned and operated by ${CONTACT.operator}, at ${CONTACT.address.line1}, ${CONTACT.address.line2}. You can reach us by phone or WhatsApp at ${CONTACT.phone.display}, or by email at ${CONTACT.email}.`,
  },
];
