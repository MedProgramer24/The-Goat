import type { Metadata } from "next";
import { locale as rootLocale } from "next/root-params";
import { getTranslations } from "next-intl/server";
import { alternatesFor } from "@/i18n/alternates";
import { defaultLocale, isSupportedLocale } from "@/i18n/locales";

export async function generateMetadata(): Promise<Metadata> {
  const requested = await rootLocale();
  const locale = isSupportedLocale(requested) ? requested : defaultLocale;
  return { alternates: alternatesFor(locale, "/") };
}

export default async function HomePage() {
  const t = await getTranslations("Home");

  return (
    <section className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center gap-4 px-4 py-16">
      <h1 className="text-5xl font-bold tracking-tight">{t("heading")}</h1>
      <p className="text-lg text-muted">{t("status")}</p>
    </section>
  );
}
