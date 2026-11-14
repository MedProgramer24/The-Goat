import type { Metadata } from "next";
import { locale as rootLocale } from "next/root-params";
import { notFound } from "next/navigation";
import { NextIntlClientProvider } from "next-intl";
import { getTranslations } from "next-intl/server";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getDirection, isSupportedLocale, locales } from "@/i18n/locales";
import { siteUrl } from "@/lib/site-url";
import "../globals.css";
import "@/styles/tunnel.css";

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Metadata");
  return {
    // Resolves the relative canonical/hreflang URLs each page declares.
    metadataBase: siteUrl,
    title: t("title"),
    description: t("description"),
    // Private development: nothing may be indexed until the public-launch gate.
    robots: { index: false, follow: false },
  };
}

export default async function LocaleLayout({ children }: LayoutProps<"/[locale]">) {
  const locale = await rootLocale();
  if (!isSupportedLocale(locale)) notFound();

  const t = await getTranslations("Layout");

  return (
    <html lang={locale} dir={getDirection(locale)} className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:rounded focus:bg-foreground focus:px-4 focus:py-2 focus:text-background"
        >
          {t("skipToContent")}
        </a>
        {/* Provides the locale to client components such as next-intl's Link. */}
        <NextIntlClientProvider>
          <SiteHeader />
          <main id="main" className="flex flex-1 flex-col">
            {children}
          </main>
          <SiteFooter />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
