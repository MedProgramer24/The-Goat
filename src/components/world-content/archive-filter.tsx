"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";

const noop = () => () => {};

/**
 * Season and competition filter for the match archive. The archive is complete, readable HTML
 * without it (season disclosures); with scripts it narrows the list in place. Nothing is
 * removed from the page: rows are hidden, so links, Back/Forward and find-in-page keep working.
 */
export function ArchiveFilter({
  seasons,
  competitions,
  strings,
}: {
  seasons: string[];
  competitions: string[];
  strings: { season: string; competition: string; all: string; shown: string };
}) {
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();
  // False in the server HTML, true once hydrated: the filter only appears when it can work.
  const ready = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
  const [season, setSeason] = useState("");
  const [competition, setCompetition] = useState("");
  const [shown, setShown] = useState<number | null>(null);

  useEffect(() => {
    const root = ref.current?.closest("[data-archive]");
    if (!root) return;
    let total = 0;
    for (const d of root.querySelectorAll<HTMLDetailsElement>("details[data-season]")) {
      const seasonMatch = !season || d.dataset.season === season;
      let visible = 0;
      for (const li of d.querySelectorAll<HTMLLIElement>("li[data-competition]")) {
        const show = seasonMatch && (!competition || li.dataset.competition === competition);
        li.hidden = !show;
        if (show) visible++;
      }
      d.hidden = visible === 0;
      // A chosen season, or a competition filter, opens what it found.
      if ((season || competition) && visible > 0) d.open = true;
      total += visible;
    }
    setShown(season || competition ? total : null);
  }, [season, competition]);

  return (
    <div ref={ref} className="archive-filter" hidden={!ready}>
      <label htmlFor={`${id}-season`}>{strings.season}</label>
      <select id={`${id}-season`} value={season} onChange={(e) => setSeason(e.target.value)}>
        <option value="">{strings.all}</option>
        {seasons.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>
      <label htmlFor={`${id}-competition`}>{strings.competition}</label>
      <select
        id={`${id}-competition`}
        value={competition}
        onChange={(e) => setCompetition(e.target.value)}
      >
        <option value="">{strings.all}</option>
        {competitions.map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
      </select>
      <p className="archive-shown" aria-live="polite">
        {shown !== null ? strings.shown.replace("{n}", String(shown)) : ""}
      </p>
    </div>
  );
}
