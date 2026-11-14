import { getTranslations } from "next-intl/server";

/** Fan-project disclaimer, required on every page (M1 acceptance criterion 13). */
export async function SiteFooter() {
  const t = await getTranslations("Footer");

  return (
    <footer className="border-t border-border px-4 py-6">
      <p className="mx-auto max-w-3xl text-sm text-muted">{t("disclaimer")}</p>
    </footer>
  );
}
