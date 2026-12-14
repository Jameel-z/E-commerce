"use client";

import Link from "next/link";
import { Banknote, Truck, Undo2 } from "lucide-react";

export function FeaturesSection() {
  return (
    <section className="py-16 bg-muted/30">
      <div className="max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid md:grid-cols-3 gap-8">
          <div className="text-center">
            <div className="bg-secondary/10 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
              <Truck className="h-8 w-8 text-secondary" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Free Delivery</h3>
            <p className="text-muted-foreground">
              To all regions of Lebanon, within 1–4 business days.{" "}
              <Link href="/shipping-policy" className="underline underline-offset-2 hover:text-foreground">
                Shipping policy
              </Link>
            </p>
          </div>
          <div className="text-center">
            <div className="bg-secondary/10 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
              <Banknote className="h-8 w-8 text-secondary" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Cash on Delivery</h3>
            <p className="text-muted-foreground">
              Pay in cash, in US Dollars, when you receive your order. Prices
              include VAT.
            </p>
          </div>
          <div className="text-center">
            <div className="bg-secondary/10 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
              <Undo2 className="h-8 w-8 text-secondary" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Defective Item Returns</h3>
            <p className="text-muted-foreground">
              Report a defective, damaged, or wrong item within 48 hours for a
              replacement or full refund.{" "}
              <Link href="/return-policy" className="underline underline-offset-2 hover:text-foreground">
                Return policy
              </Link>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
