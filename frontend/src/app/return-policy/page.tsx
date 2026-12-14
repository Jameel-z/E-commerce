import { Metadata } from "next";
import { UnifiedLayout } from "@/shared/components";
import Link from "next/link";
import { CONTACT, DEFAULT_OG_IMAGE } from "@/shared/constants/config";

const META_DESCRIPTION =
  "961shop accepts returns only for defective, damaged, or incorrect items reported within 48 hours of delivery, with free collection and a replacement or full refund. Product warranties are serviced by the distributor in Lebanon through 961shop.";

export const metadata: Metadata = {
  title: "Return & Warranty Policy | 961shop",
  description: META_DESCRIPTION,
  openGraph: {
    title: "Return & Warranty Policy | 961shop",
    description: META_DESCRIPTION,
    url: "https://961shop.com/return-policy",
    siteName: "961shop",
    images: [DEFAULT_OG_IMAGE],
    type: "website",
  },
  alternates: {
    canonical: "https://961shop.com/return-policy",
  },
};

const LAST_UPDATED = "December 14, 2026";
const SITE_NAME = "961shop";
const SITE_URL = "https://961shop.com";
const CONTACT_EMAIL = "support@961shop.com";
const CONTACT_PHONE = "+961 76 840474";
const WHATSAPP = "+961 76 840474";

export default function ReturnPolicyPage() {
  return (
    <UnifiedLayout
      pageHeaderProps={{
        backButton: { label: "Back to Home", href: "/" },
        title: "Return & Warranty Policy",
        titleAs: "p",
      }}
    >
      <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* Header */}
        <div className="mb-8 border-b border-border pb-6">
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-2">
            Return, Refund & Warranty Policy
          </h1>
          <p className="text-sm text-muted-foreground">Last updated: {LAST_UPDATED}</p>
          <p className="mt-3 text-muted-foreground text-sm leading-relaxed">
            This page explains which items {SITE_NAME} takes back, how to report a
            problem, how refunds are paid, and how product warranties work.
          </p>
        </div>

        <div className="prose prose-sm max-w-none space-y-8 text-foreground">

          <Section id="eligibility" title="1. What We Accept">
            <p>
              We accept returns <strong>only</strong> for items that arrive defective, damaged,
              or different from what you ordered:
            </p>
            <ul>
              <li>The item is defective or does not work as described.</li>
              <li>The item was damaged during delivery.</li>
              <li>You received the wrong item.</li>
            </ul>
            <p>
              We do <strong>not</strong> accept returns or exchanges for change of mind or for
              items that work as described.
            </p>
          </Section>

          <Section id="how-to-return" title="2. How to Report a Problem">
            <ol className="list-decimal pl-5 space-y-1.5">
              <li>
                Contact us within <strong>48 hours</strong> of delivery via WhatsApp at{" "}
                <a href={`https://wa.me/${WHATSAPP.replace(/[\s+]/g, "")}`} className="text-primary underline underline-offset-2">
                  {WHATSAPP}
                </a>{" "}
                or email{" "}
                <a href={`mailto:${CONTACT_EMAIL}`} className="text-primary underline underline-offset-2">
                  {CONTACT_EMAIL}
                </a>
                .
              </li>
              <li>Include your order number and photos of the problem.</li>
              <li>We will confirm and arrange collection of the item.</li>
            </ol>
          </Section>

          <Section id="refunds" title="3. Replacement or Refund">
            <ul>
              <li>We collect the item from you <strong>free of charge</strong>.</li>
              <li>
                Once we receive and check it, we send you a replacement or give you a{" "}
                <strong>full refund</strong>.
              </li>
              <li>
                Refunds are paid in <strong>cash, in US Dollars</strong>, the same way
                you paid, within <strong>5–7 business days</strong> of us receiving the
                item.
              </li>
            </ul>
          </Section>

          <Section id="warranty" title="4. Warranty">
            <p>
              Some products include a warranty. The warranty period is different for each
              product (for example, 3 months or 1 year) and is stated in that product&apos;s
              description.
            </p>
            <ul>
              <li>
                Warranties are provided and serviced by the product&apos;s{" "}
                <strong>distributor in Lebanon</strong>, not by {SITE_NAME} or by the brand
                directly.
              </li>
              <li>
                The warranty period starts on the <strong>date of delivery</strong>.
              </li>
              <li>
                <strong>Within 48 hours of delivery:</strong> a defective item is handled under
                this Return Policy (sections 1–3 above), with free collection and a replacement
                or full refund.
              </li>
              <li>
                <strong>After 48 hours, during the warranty period:</strong> contact{" "}
                <strong>us</strong>, not the distributor, via WhatsApp at{" "}
                <a href={`https://wa.me/${WHATSAPP.replace(/[\s+]/g, "")}`} className="text-primary underline underline-offset-2">
                  {WHATSAPP}
                </a>{" "}
                or email{" "}
                <a href={`mailto:${CONTACT_EMAIL}`} className="text-primary underline underline-offset-2">
                  {CONTACT_EMAIL}
                </a>
                , with your order number and a description or photos of the problem. We
                arrange the claim with the distributor and keep you updated.
              </li>
              <li>
                For warranty claims, you <strong>drop off</strong> the item at the location we
                confirm with you. Free collection applies only to returns within 48 hours.
              </li>
              <li>
                Repair or replacement under warranty follows the distributor&apos;s warranty
                terms.
              </li>
            </ul>
            <p>The warranty does <strong>not</strong> cover:</p>
            <ul>
              <li>Physical damage, such as drops, cracks, or bent parts.</li>
              <li>Liquid damage.</li>
              <li>Items that have been repaired by anyone other than the distributor.</li>
            </ul>
          </Section>

          <Section id="contact" title="5. Contact Us">
            <p>For any return, refund, or warranty questions, reach us through:</p>
            <div className="mt-3 p-4 bg-muted rounded-lg text-sm space-y-1">
              <p><strong>WhatsApp:</strong>{" "}
                <a href={`https://wa.me/${WHATSAPP.replace(/[\s+]/g, "")}`} className="text-primary underline underline-offset-2">
                  {WHATSAPP}
                </a>
              </p>
              <p><strong>Email:</strong>{" "}
                <a href={`mailto:${CONTACT_EMAIL}`} className="text-primary underline underline-offset-2">
                  {CONTACT_EMAIL}
                </a>
              </p>
              <p><strong>Phone:</strong> {CONTACT_PHONE}</p>
              <p>
                <strong>Address:</strong> {CONTACT.address.line1},{" "}
                {CONTACT.address.line2}
              </p>
              <p><strong>Website:</strong>{" "}
                <a href={SITE_URL} className="text-primary underline underline-offset-2">
                  {SITE_URL}
                </a>
              </p>
            </div>
          </Section>

        </div>

        {/* Footer Nav */}
        <div className="mt-10 pt-6 border-t border-border flex flex-wrap gap-4 text-sm text-muted-foreground">
          <Link href="/terms" className="hover:text-foreground transition-colors underline underline-offset-2">
            Terms and Conditions
          </Link>
          <Link href="/privacy" className="hover:text-foreground transition-colors underline underline-offset-2">
            Privacy Policy
          </Link>
          <Link href="/" className="hover:text-foreground transition-colors">
            Back to Home
          </Link>
        </div>
      </div>
    </UnifiedLayout>
  );
}

function Section({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-20">
      <h2 className="text-lg font-semibold text-foreground mb-3 border-l-4 border-primary pl-3">
        {title}
      </h2>
      <div className="text-muted-foreground text-sm leading-relaxed space-y-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1.5 [&_ol]:pl-5 [&_ol]:space-y-1.5 [&_li]:leading-relaxed">
        {children}
      </div>
    </section>
  );
}
