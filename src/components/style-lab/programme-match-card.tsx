import { getTranslations } from "next-intl/server";
import { EvidenceBadge } from "./evidence-badge";

/** Programme-mode match page layout, filled with placeholders only. */
export async function ProgrammeMatchCard() {
  const t = await getTranslations("StyleLab.programme");
  const tEv = await getTranslations("StyleLab.evidence");

  return (
    <article className="sl-programme" aria-labelledby="sl-pm-title">
      <p className="sl-meta">{t("meta")}</p>
      <h3 id="sl-pm-title" className="sl-h3" style={{ marginBlockStart: 12 }}>
        {t("title")}
      </h3>
      <div className="sl-scoreboard" role="group" aria-label={t("scoreLabel")}>
        <div className="sl-team" aria-hidden="true">
          {t("home")}
        </div>
        <div className="sl-score" aria-hidden="true">
          {t("score")}
        </div>
        <div className="sl-team sl-team-away" aria-hidden="true">
          {t("away")}
        </div>
      </div>

      <table className="sl-table sl-stack">
        <caption>{t("caption")}</caption>
        <thead>
          <tr>
            <th scope="col">{t("colMinute")}</th>
            <th scope="col">{t("colTeam")}</th>
            <th scope="col">{t("colScorer")}</th>
            <th scope="col">{t("colType")}</th>
            <th scope="col">{t("colEvidence")}</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className="sl-num" data-label={t("colMinute")}>
              {t("minutePlaceholder")}
            </td>
            <td data-label={t("colTeam")}>{t("home")}</td>
            <td data-label={t("colScorer")}>{t("scorerPlaceholder")}</td>
            <td data-label={t("colType")}>{t("typeOpenPlay")}</td>
            <td data-label={t("colEvidence")}>
              <EvidenceBadge state="verified" label={tEv("verified")} />
            </td>
          </tr>
          <tr>
            <td className="sl-num sl-nr" data-label={t("colMinute")}>
              {t("dash")}
            </td>
            <td data-label={t("colTeam")}>{t("away")}</td>
            <td data-label={t("colScorer")}>{t("scorerPlaceholder")}</td>
            <td className="sl-nr" data-label={t("colType")}>
              {t("notRecorded")}
            </td>
            <td data-label={t("colEvidence")}>
              <EvidenceBadge state="single" label={tEv("single")} />
            </td>
          </tr>
        </tbody>
      </table>

      <div className="sl-goalcard">
        <strong>{t("featured")}</strong>
        <dl>
          <dt>{t("technique")}</dt>
          <dd className="sl-nr">{t("notRecorded")}</dd>
          <dt>{t("bodyPart")}</dt>
          <dd className="sl-nr">{t("notRecorded")}</dd>
          <dt>{t("assist")}</dt>
          <dd className="sl-nr">{t("notRecorded")}</dd>
          <dt>{t("video")}</dt>
          <dd>{t("videoNone")}</dd>
        </dl>
      </div>

      <h4 className="sl-h3" style={{ marginBlockStart: 20 }}>
        {t("sources")}
      </h4>
      <ol className="sl-nr" style={{ margin: 0, paddingInlineStart: 20 }}>
        <li>{t("sourcePlaceholder")}</li>
        <li>{t("sourcePlaceholder")}</li>
      </ol>
    </article>
  );
}
