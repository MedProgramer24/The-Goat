import type { Metadata } from "next";
import { locale as rootLocale } from "next/root-params";
import { TunnelContent } from "@/components/world-content/tunnel-content";
import { alternatesFor } from "@/i18n/alternates";
import { defaultLocale, isSupportedLocale } from "@/i18n/locales";

export async function generateMetadata(): Promise<Metadata> {
  const requested = await rootLocale();
  const locale = isSupportedLocale(requested) ? requested : defaultLocale;
  return { alternates: alternatesFor(locale, "/") };
}

/** /en: the tunnel. The persistent 3D world lives in the (world) layout. */
export default function TunnelPage() {
  return <TunnelContent />;
}
