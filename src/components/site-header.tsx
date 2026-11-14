import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

/** Site header: brand + main navigation. Locale-aware links; works without JavaScript. */
export async function SiteHeader() {
  const t = await getTranslations("Nav");
  const tl = await getTranslations("Layout");

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link href="/" className="site-brand">
          {tl("siteName")}
        </Link>
        <nav className="site-nav" aria-label={t("label")}>
          <ul>
            <li>
              <Link href="/#tunnel">{t("tunnel")}</Link>
            </li>
            <li>
              <Link href="/about">{t("about")}</Link>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}
