"use client";

import { Button } from "@/shared/components/ui/button";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ReactNode } from "react";

export interface PageHeaderProps {
  title?: string;
  /** Use "p" on pages whose content already has its own h1. */
  titleAs?: "h1" | "p";
  backButton?: {
    label: string;
    href: string;
  };
  actions?: ReactNode;
  className?: string;
  /** Align with full-width page content instead of a centered max-w-7xl container */
  fullWidth?: boolean;
}

export function PageHeader({
  title,
  titleAs: TitleTag = "h1",
  backButton,
  actions,
  className = "",
  fullWidth = false,
}: PageHeaderProps) {
  return (
    <div className={`border-b bg-card/30 ${className}`}>
      <div
        className={`py-2 ${
          fullWidth
            ? "w-full px-3 sm:px-4 lg:px-6"
            : "max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
        }`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {backButton && (
              <Button variant="ghost" size="sm" asChild className="h-7 text-xs px-2">
                <Link href={backButton.href}>
                  <ArrowLeft className="h-3.5 w-3.5 mr-1.5" />
                  {backButton.label}
                </Link>
              </Button>
            )}
            {title && (
              <TitleTag className="text-base font-semibold text-foreground">{title}</TitleTag>
            )}
          </div>
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </div>
      </div>
    </div>
  );
}
