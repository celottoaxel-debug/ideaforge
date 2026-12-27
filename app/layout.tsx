import Motion from "@/components/Motion";
import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { Analytics } from "@vercel/analytics/react";
import { getLocale } from "@/lib/i18n";
import Tracker from "@/components/Tracker";
import AdventCalendar from "@/components/AdventCalendar";
import { I18nProvider } from "@/components/I18n";
import { trReady, pack, tm } from "@/lib/tr";
import { clientStrings } from "@/lib/i18n-strings";
import "./globals.css";

export const viewport: Viewport = { themeColor: "#f2f3ef", colorScheme: "light" };

const site = process.env.NEXT_PUBLIC_SITE_URL || "https://ideaforges.io";

const metadata: Metadata = {
  metadataBase: new URL(site),
  title: {
    default: "IdeaForge : idées de business chiffrées",
    template: "%s · IdeaForge",
  },
  description:
    "Des idées de business et de SaaS chiffrées : budget, revenus sur 2 ans, concurrents, risques et plan de lancement. Valide ton idée avec l'IA.",
  keywords: ["idées de business", "idée d'entreprise", "idée business rentable", "micro-SaaS", "business IA", "idées SaaS", "business ideas", "ideas de negocio"],
  applicationName: "IdeaForge",
  appleWebApp: { capable: true, title: "IdeaForge", statusBarStyle: "default" },
  authors: [{ name: "Axel Celotto" }],
  creator: "IdeaForge",
  openGraph: {
    type: "website",
    siteName: "IdeaForge",
    locale: "fr_FR",
    title: "IdeaForge : idées de business chiffrées",
    description: "Des idées de business analysées : budget, revenus sur 2 ans, concurrents, plan de lancement.",
    url: site,
  },
  twitter: { card: "summary_large_image", title: "IdeaForge : idées de business chiffrées", description: "Des idées de business analysées et chiffrées : budget, revenus, concurrents." },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } },
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION || undefined,
    other: process.env.BING_SITE_VERIFICATION ? { "msvalidate.01": process.env.BING_SITE_VERIFICATION } : undefined,
  },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = getLocale();
  await trReady(locale);
  const map = pack(locale, clientStrings());
  return (
    <html lang={locale} className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body><I18nProvider map={map}>{children}<Motion /><Tracker /><AdventCalendar /></I18nProvider><Analytics /></body>
    </html>
  );
}

export const generateMetadata = () => tm(metadata);
