import { getTranslations } from "next-intl/server";
import { EvidenceBadge, type EvidenceState } from "@/components/style-lab/evidence-badge";
import { Link } from "@/i18n/navigation";
import { ContentReady } from "./content-ready";

const STATES: Exclude<EvidenceState, "pending">[] = [
  "verified",
  "corroborated",
  "single",
  "disputed",
  "notRecorded",
];

/** The info panel (/about): disclaimer, principles and evidence states, over the tunnel. */
export async function InfoContent() {
  const t = await getTranslations("About");
  const tev = await getTranslations("StyleLab.evidence");
  const tp = await getTranslations("Pending");
  const tf = await getTranslations("Footer");
  const tw = await getTranslations("World.hud");

  return (
    <section className="info-panel" aria-labelledby="about-title" tabIndex={-1} data-info-panel="">
      <div className="station-head">
        <h1 id="about-title" className="world-h1">
          {t("heading")}
        </h1>
        <Link href="/" className="station-close" data-return="">
          {tw("close")}
        </Link>
      </div>
      <p className="world-lead">{t("intro")}</p>
      <p className="info-disclaimer">{tf("disclaimer")}</p>
      <h2 className="station-title">{t("principlesHeading")}</h2>
      <ul className="info-list">
        <li>{t("p1")}</li>
        <li>{t("p2")}</li>
        <li>{t("p3")}</li>
      </ul>
      <h2 className="station-title">{t("statesHeading")}</h2>
      <div className="sl-badges">
        {STATES.map((s) => (
          <EvidenceBadge key={s} state={s} label={tev(s)} />
        ))}
        <EvidenceBadge state="pending" label={tp("badge")} />
      </div>
      <h2 className="station-title">{t("statusHeading")}</h2>
      <p>{t("statusBody")}</p>
      <ContentReady />
    </section>
  );
}
