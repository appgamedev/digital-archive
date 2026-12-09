import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { themeScript } from "@/components/theme-toggle";
import { getSuggestionIndex, isDemoMode } from "@/lib/data";
import { getSession, isEditorRole } from "@/lib/auth";
import { SITE_URL } from "@/lib/supabase/config";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "ፍቕሪ — Eritrean Love Music Archive", template: "%s · ፍቕሪ Archive" },
  description: "Preserving the voices, melodies, and stories of Eritrean love. A searchable archive of Tigrinya romantic music, lyrics, translations and history.",
  applicationName: "ፍቕሪ Archive",
  keywords: ["Eritrea", "Tigrinya", "Eritrean music", "love songs", "lyrics", "translation", "archive", "ፍቕሪ"],
  openGraph: {
    type: "website",
    siteName: "ፍቕሪ — Eritrean Love Music Archive",
    title: "ፍቕሪ — Eritrean Love Music Archive",
    description: "Preserving the voices, melodies, and stories of Eritrean love.",
  },
  twitter: { card: "summary_large_image" },
  alternates: { canonical: "/" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FBF7EF" },
    { media: "(prefers-color-scheme: dark)", color: "#121110" },
  ],
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [index, session] = await Promise.all([getSuggestionIndex(), getSession().catch(() => null)]);
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* Ethiopic coverage: Noto Serif/Sans Ethiopic include the full Ge'ez block used by Tigrinya. */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400&family=Inter:wght@400;500;600&family=Noto+Sans+Ethiopic:wght@400;500&family=Noto+Serif+Ethiopic:wght@400;500;600&display=swap"
        />
      </head>
      <body className="min-h-screen">
        <SiteHeader index={index} signedIn={Boolean(session)} isEditor={isEditorRole(session?.profile?.role)} />
        <main id="main">{children}</main>
        <SiteFooter demo={isDemoMode} />
      </body>
    </html>
  );
}
