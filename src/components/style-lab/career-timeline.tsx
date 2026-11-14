export type TimelineChapter = {
  id: string;
  label: string;
  years: string;
  current?: boolean;
  returning?: boolean;
};

/**
 * Decorative floor strip. It mirrors the HTML timeline but is never the
 * control itself: hidden from assistive technology.
 */
export function FloorStrip({
  chapters,
  returnLabel,
}: {
  chapters: TimelineChapter[];
  returnLabel: string;
}) {
  const step = 900 / Math.max(chapters.length - 1, 1);
  const xs = chapters.map((_, i) => 50 + i * step);
  const returnIndex = chapters.findIndex((c) => c.returning);

  return (
    <div className="sl-floor" aria-hidden="true">
      <svg viewBox="0 0 1000 120" preserveAspectRatio="none" focusable="false">
        <line x1="20" y1="70" x2="980" y2="70" stroke="var(--brass)" strokeWidth="2" />
        {chapters.map((c, i) => (
          <g key={c.id}>
            <circle
              cx={xs[i]}
              cy="70"
              r={c.current ? 8 : 6}
              fill={c.current ? "var(--sodium)" : "var(--brass-light)"}
            />
            <text
              x={xs[i]}
              y="100"
              textAnchor="middle"
              fill={c.current ? "var(--sodium)" : "var(--brass-light)"}
              fontFamily="var(--font-data)"
              fontSize="13"
            >
              {c.label}
            </text>
          </g>
        ))}
        {returnIndex > 0 && (
          <>
            <path
              d={`M${xs[returnIndex]} 70 C ${xs[returnIndex] - 120} 18, ${xs[1] + 120} 18, ${xs[1]} 62`}
              fill="none"
              stroke="var(--sodium)"
              strokeWidth="1.5"
              strokeDasharray="5 5"
            />
            <text
              x={(xs[returnIndex] + xs[1]) / 2}
              y="24"
              textAnchor="middle"
              fill="var(--chalk)"
              fontFamily="var(--font-data)"
              fontSize="12"
            >
              {returnLabel}
            </text>
          </>
        )}
        <line
          x1={xs[xs.length - 1]}
          y1="70"
          x2="980"
          y2="70"
          stroke="var(--chalk)"
          strokeWidth="2"
          strokeDasharray="6 6"
        />
      </svg>
    </div>
  );
}

/**
 * The real timeline control: ordinary links, working without JavaScript.
 * Synchronising with a 3D floor is a future progressive enhancement.
 */
export function TimelineNav({
  label,
  chapters,
  hrefIsPath = false,
}: {
  label: string;
  chapters: TimelineChapter[];
  /** When true, `id` is already a full path; otherwise it is an in-page fragment id. */
  hrefIsPath?: boolean;
}) {
  return (
    <nav className="sl-timeline" aria-label={label}>
      <ol>
        {chapters.map((c) => (
          <li key={c.id}>
            <a href={hrefIsPath ? c.id : `#${c.id}`} aria-current={c.current ? "step" : undefined}>
              {c.label}
              <small>{c.years}</small>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
