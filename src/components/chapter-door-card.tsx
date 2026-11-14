import { getTranslations } from "next-intl/server";
import { DoorElevation } from "@/components/style-lab/door-elevation";
import type { PlaceholderClub } from "@/content/placeholder";
import { Link } from "@/i18n/navigation";

/** A club's dressing-room door in the tunnel. The heading link makes the whole card clickable. */
export async function ChapterDoorCard({ club }: { club: PlaceholderClub }) {
  const t = await getTranslations("Home");
  const tp = await getTranslations("Pending");
  const chapterLabel =
    club.chapters.length > 1
      ? t("chapters", { list: club.chapters.join(" · ") })
      : t("chapter", { n: club.chapters[0] });

  return (
    <li className="door-card" id={`door-${club.slug}`}>
      <DoorElevation
        id={`door-${club.slug}`}
        title={t("doorTitle", { club: club.name })}
        desc={t("doorDesc")}
        numerals={club.chapters.map(String)}
        clubName={club.name.toUpperCase()}
        plates={club.chapters.map(() => ({ line1: tp("plateLine"), years: tp("plateYears") }))}
        tint={club.tint}
      />
      <p className="door-card-meta">{chapterLabel}</p>
      <h3 className="door-card-title">
        <Link href={`/clubs/${club.slug}`} aria-label={t("openDoor", { club: club.name })}>
          {club.name}
        </Link>
      </h3>
      <p className="door-card-meta">{tp("years")}</p>
    </li>
  );
}
