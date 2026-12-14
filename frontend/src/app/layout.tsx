import type React from "react";
import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Poppins } from "next/font/google";
import {
  getOrganizationSchema,
  getWebSiteSchema,
  serializeJsonLd,
} from "@/shared/utils/schema";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/shared/constants/config";
import { AuthProvider, CartProvider, WishlistProvider } from "@/shared/components";
import { CartSidebarProvider, WishlistSidebarProvider } from "@/features/cart/components";
import { MainContentWrapper } from "@/shared/components/layout/MainContentWrapper";
import { ThemeProvider } from "@/shared/components/providers/ThemeProvider";
import { ToastProvider } from "@/shared/components/providers/ToastProvider";
import { Toaster } from "@/shared/components/ui/Toaster";
import { GoogleOAuthProvider } from "@react-oauth/google";
import "./globals.css";
import { CartSidebarRenderer, WishlistSidebarRenderer } from "@/shared/components/layout";
import { WhatsAppButton } from "@/shared/components/ui/WhatsAppButton";

// Only the category labels use Poppins, at one weight. Body text uses the
// system font stack, so no other web font is downloaded.
const poppins = Poppins({
  subsets: ["latin"],
  weight: ["600"],
  display: "swap",
  variable: "--font-poppins",
});

const GA_MEASUREMENT_ID = "G-XCFZGJ6HGX";
const GOOGLE_ADS_ID = "AW-18196374318";
const GTAG_IDS = [GA_MEASUREMENT_ID, GOOGLE_ADS_ID];

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ffffff",
};

const DEFAULT_TITLE = "961shop.com | Laptops, Computers, Networking & CCTV in Lebanon";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: DEFAULT_TITLE,
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  openGraph: {
    title: DEFAULT_TITLE,
    description: SITE_DESCRIPTION,
    siteName: SITE_NAME,
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: DEFAULT_TITLE,
    description: SITE_DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
  },
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/icon.jpg", type: "image/jpeg" },
    ],
    apple: "/icon.jpg",
  },
  verification: {
    google: "b9odbP8KYnXuwfl_IRExZzP0fCZP_5eY09qNAMtgoD8",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${poppins.variable} antialiased light`}
    >
      <body className="font-sans overflow-x-hidden">
        <Script
          src={`https://www.googletagmanager.com/gtag/js?id=${GTAG_IDS[0]}`}
          strategy="afterInteractive"
        />
        <Script
          id="gtag-config"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{ __html: `
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            ${GTAG_IDS.map((id) => `gtag('config', '${id}');`).join("\n            ")}
          `}}
        />
        <Script
          id="meta-pixel"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{ __html: `
            !function(f,b,e,v,n,t,s)
            {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
            n.callMethod.apply(n,arguments):n.queue.push(arguments)};
            if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
            n.queue=[];t=b.createElement(e);t.async=!0;
            t.src=v;s=b.getElementsByTagName(e)[0];
            s.parentNode.insertBefore(t,s)}(window, document,'script',
            'https://connect.facebook.net/en_US/fbevents.js');
            fbq('init', '1017206711056933');
            fbq('track', 'PageView');
          `}}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(getOrganizationSchema()) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(getWebSiteSchema()) }}
        />
        <ThemeProvider>
          <GoogleOAuthProvider clientId={process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || ""}>
          <ToastProvider>
            <AuthProvider>
              <WishlistSidebarProvider>
                <CartSidebarProvider>
                  <CartProvider>
                    <WishlistProvider>
                      <MainContentWrapper>{children}</MainContentWrapper>
                      <CartSidebarRenderer />
                      <WishlistSidebarRenderer />
                      <WhatsAppButton />
                    </WishlistProvider>
                  </CartProvider>
                </CartSidebarProvider>
              </WishlistSidebarProvider>
            </AuthProvider>
            <Toaster />
          </ToastProvider>
          </GoogleOAuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
