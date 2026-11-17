import { getFormatter, getTranslations } from "next-intl/server";
import { EvidenceBadge, type EvidenceState } from "@/components/style-lab/evidence-badge";
import { groupsOf, sources, type Fact, type Status } from "@/content/career";

/**
 * Displays for the career record (docs/research/01): every figure shows its value,
 * its evidence status and numbered links to its sources; disagreements list every
 * value with its own sources. Rendered on the server as real, readable HTML.
 */

const STATE: Record<Status, EvidenceState> = {
  "cross-checked": "corroborated",
  single: "single",
  ongoing: "pending",
};

/** Source numbering for one panel: the order in which facts first cite them. */
export type Refs = { prefix: string; map: Map<string, number> };

export function refsFor(prefix: string, facts: Fact[]): Refs {
  const map = new Map<string, number>();
  for (const f of facts) for (const id of f.sources) if (!map.has(id)) map.set(id, map.size + 1);
  return { prefix, map };
}

const ISO = /^\d{4}-\d{2}-\d{2}$/;

/** "2002-08-14" → "14 Aug 2002"; anything else (a season, "2007–08 final") as written. */
export async function formatWhen(value: string) {
  if (!ISO.test(value)) return value;
  const format = await getFormatter();
  return format.dateTime(new Date(`${value}T12:00:00Z`), {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** The status label, naming the source when there is only one (owner rule, 2026-11-16). */
export async function statusLabel(fact: Fact) {
  const t = await getTranslations("World.evidence");
  if (fact.status === "cross-checked") return t("crossChecked");
  if (fact.status === "ongoing") return t("ongoing");
  const group = [...groupsOf(fact.sources)][0];
  const list = fact.sources.map((id) => sources[id]);
  const names = [...new Set(list.map((s) => s.publisher))].join(" + ");
  const who =
    group === "unknown-secondary"
      ? `${names} (${t("unknownLineage")})`
      : list.some((s) => s.official)
        ? `${names} (${t("official")})`
        : names;
  return t("singleFrom", { who });
}

function RefLinks({ ids, refs }: { ids: string[]; refs: Refs }) {
  return (
    <sup className="fact-refs">
      {[...ids]
        .sort((x, y) => (refs.map.get(x) ?? 0) - (refs.map.get(y) ?? 0))
        .map((id) => {
          const n = refs.map.get(id);
          return n ? (
            <a key={id} href={`#${refs.prefix}-src-${n}`} aria-label={`Source ${n}`}>
              {n}
            </a>
          ) : null;
        })}
    </sup>
  );
}

/** One figure: value, status badge, source references, note and "as of" date. */
export async function FactView({
  fact,
  refs,
  date = false,
  compact = false,
}: {
  fact: Fact;
  /** Numbered source links; omitted inside another link (the sources are listed elsewhere). */
  refs?: Refs;
  /** Format the value as a date. */
  date?: boolean;
  /** Icon-only badge (the label stays available to assistive technology and as a tooltip). */
  compact?: boolean;
}) {
  const t = await getTranslations("World.evidence");
  const label = await statusLabel(fact);
  const value = date ? await formatWhen(fact.value) : fact.value;
  const asOf = fact.asOf ? t("asOf", { date: await formatWhen(fact.asOf) }) : null;
  return (
    <span className="fact" data-fact="" data-status={fact.status}>
      <span className="fact-value">{value}</span>
      <EvidenceBadge
        state={fact.claims ? "disputed" : STATE[fact.status]}
        label={label}
        compact={compact}
      />
      {refs && <RefLinks ids={fact.sources} refs={refs} />}
      {asOf && <span className="fact-asof">{asOf}</span>}
      {fact.claims && (
        <span className="fact-claims" aria-label={t("claims")}>
          {fact.claims.map((c) => (
            <span key={c.value} className="fact-claim">
              {c.value}
              {refs && <RefLinks ids={c.sources} refs={refs} />}
            </span>
          ))}
        </span>
      )}
      {fact.note && !compact && <span className="fact-note">{fact.note}</span>}
    </span>
  );
}

/** The numbered source list for a panel. */
export async function SourceList({ refs }: { refs: Refs }) {
  const t = await getTranslations("World.evidence");
  const items = await Promise.all(
    [...refs.map.entries()].map(async ([id, n]) => {
      const s = sources[id];
      const tags = [
        s.official ? t("official") : null,
        s.contemporary ? t("contemporary") : null,
        s.group === "unknown-secondary" ? t("unknownLineage") : null,
      ].filter(Boolean);
      return (
        <li key={id} id={`${refs.prefix}-src-${n}`} value={n}>
          <span className="source-publisher">{s.publisher}</span>{" "}
          <a href={s.url} rel="noopener" target="_blank">
            {s.title}
          </a>
          <span className="source-meta">
            {" · "}
            {t("published", { date: await formatWhen(s.date) })}
            {tags.length > 0 && ` · ${tags.join(", ")}`}
            {s.sha256 && ` · ${t("captured")}`}
            {s.note && ` · ${s.note}`}
          </span>
        </li>
      );
    }),
  );
  return (
    <details className="fact-sources">
      <summary>{t("sourcesCount", { n: refs.map.size })}</summary>
      <ol>{items}</ol>
    </details>
  );
}
