import Link from "next/link";
import type { FaqItem } from "@/shared/constants/faq";

// Server-rendered with native <details>, so every answer is in the HTML that
// crawlers and answer engines read and no client JavaScript is needed.
export function FaqSection({ items }: { items: FaqItem[] }) {
  return (
    <section aria-labelledby="faq-heading" className="py-10 bg-background">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 id="faq-heading" className="text-xl font-bold text-foreground text-center mb-6">
          Delivery, Payment and Returns
        </h2>
        <div className="divide-y divide-border border-y border-border">
          {items.map((item) => (
            <details key={item.question} className="group py-3">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-foreground [&::-webkit-details-marker]:hidden">
                <h3 className="text-sm font-semibold">{item.question}</h3>
                <span aria-hidden="true" className="text-lg leading-none transition-transform group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.answer}</p>
            </details>
          ))}
        </div>
        <p className="mt-4 text-center text-xs text-muted-foreground">
          Full details:{" "}
          <Link href="/shipping-policy" className="underline underline-offset-2 hover:text-foreground">
            Shipping Policy
          </Link>
          ,{" "}
          <Link href="/return-policy" className="underline underline-offset-2 hover:text-foreground">
            Return Policy
          </Link>
          ,{" "}
          <Link href="/terms" className="underline underline-offset-2 hover:text-foreground">
            Terms and Conditions
          </Link>
          .
        </p>
      </div>
    </section>
  );
}
