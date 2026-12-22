import type { Metadata } from "next";
import ReactDOM from "react-dom";
import * as Sentry from "@sentry/nextjs";
import { Cairo, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import ToastProvider from "@/components/ui/ToastProvider";
import ReactQueryProvider from "@/context/ReactQueryProvider";

const cairo = Cairo({
  subsets: ["arabic", "latin"],
  weight: ["300", "400", "500", "600", "700", "800", "900"],
  display: "swap",
  variable: "--font-sans",
  // Preload the primary UI font so the browser fetches it in parallel with the CSS
  // (instead of discovering it only after the stylesheet is parsed) and let Next.js
  // emit a metric-adjusted fallback face to avoid a layout shift when the font swaps in.
  preload: true,
  adjustFontFallback: true,
});

const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "600"],
  display: "swap",
  variable: "--font-mono",
  preload: false,
  adjustFontFallback: false, // Prevent fetching fallback metrics from Google Fonts (fixes WSL ETIMEDOUT)
});

export function generateMetadata(): Metadata {
  return {
    title: {
      default: "منصة تاج التعليمية | نخبة المعلمين",
      template: "%s | منصة تاج التعليمية",
    },
    description: "المنصة الأولى للتعليم عن بعد. نخبة من المعلمين المعتمدين في جميع المواد. اختر معلمك وانطلق نحو التفوق.",
    metadataBase: new URL("https://www.taj-edu.online"),
    openGraph: {
      title: "منصة تاج التعليمية",
      description: "المنصة الأولى للتعليم عن بعد. نخبة من المعلمين المعتمدين في جميع المواد. اختر معلمك وانطلق نحو التفوق.",
      url: "https://www.taj-edu.online",
      siteName: "منصة تاج التعليمية",
      images: [
        {
          url: "/opengraph-image.png",
          width: 1200,
          height: 630,
          alt: "منصة تاج التعليمية",
        },
      ],
      locale: "ar_SA",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: "منصة تاج التعليمية",
      description: "منصتك الأولى للدروس الخصوصية",
      images: ["/opengraph-image.png"],
    },
    icons: {
      icon: [
        { url: "/favicon.ico", sizes: "48x48", type: "image/x-icon" },
        { url: "/icon.svg", sizes: "any", type: "image/svg+xml" },
        { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
        { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
      ],
      shortcut: ["/favicon.ico"],
      apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
    },
    other: {
      ...Sentry.getTraceData(),
    },
  };
}

import { ViewTransitions } from "@/components/providers/ViewTransitions";
import { DeferredSupportChat } from "@/components/support/DeferredSupportChat";

const API_ORIGIN = (() => {
  try {
    const raw = process.env.NEXT_PUBLIC_API_URL;
    if (!raw) return null;
    const parsed = new URL(raw);
    return parsed.protocol === "https:" || parsed.protocol === "http:"
      ? parsed.origin
      : null;
  } catch {
    return null;
  }
})();

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  if (API_ORIGIN) {
    ReactDOM.preconnect(API_ORIGIN, { crossOrigin: "anonymous" });
    ReactDOM.prefetchDNS(API_ORIGIN);
  }

  return (
    <html lang="ar" dir="rtl" className={`${cairo.variable} ${mono.variable}`} suppressHydrationWarning>
      <body className={cairo.className} suppressHydrationWarning>
        <ReactQueryProvider>
          <AuthProvider>
            <ViewTransitions>
              <ToastProvider />
              {children}
              {/* 🤖 مساعد تاج الذكي للدعم الفني الفوري */}
              <DeferredSupportChat />
            </ViewTransitions>
          </AuthProvider>
        </ReactQueryProvider>
      </body>
    </html>
  );
}