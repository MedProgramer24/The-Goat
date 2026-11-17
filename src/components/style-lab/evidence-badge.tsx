export type EvidenceState =
  "verified" | "corroborated" | "single" | "disputed" | "notRecorded" | "pending";

/** Icon for each evidence state. Shape carries meaning; colour only reinforces it. */
function EvidenceIcon({ state }: { state: EvidenceState }) {
  const mark = "var(--badge-mark)";
  const muted = "var(--badge-muted)";
  switch (state) {
    case "verified":
      return <circle cx="7" cy="7" r="6" fill={mark} />;
    case "corroborated":
      return <circle cx="7" cy="7" r="5.25" fill="none" stroke={mark} strokeWidth="1.5" />;
    case "single":
      return (
        <>
          <circle cx="7" cy="7" r="5.25" fill="none" stroke={muted} strokeWidth="1.5" />
          <path d="M7 1.75a5.25 5.25 0 0 0 0 10.5z" fill={muted} />
        </>
      );
    case "disputed":
      return (
        <>
          <path d="M7 1.75a5.25 5.25 0 0 0 0 10.5z" fill={mark} />
          <path d="M7 1.75a5.25 5.25 0 0 1 0 10.5z" fill="none" stroke={muted} strokeWidth="1.5" />
          <line x1="7" y1="0.5" x2="7" y2="13.5" stroke={muted} strokeWidth="1.2" />
        </>
      );
    case "notRecorded":
      return <line x1="3" y1="7" x2="11" y2="7" stroke={muted} strokeWidth="1.5" />;
    case "pending":
      // Research not yet audited: dashed outline, never filled.
      return (
        <circle
          cx="7"
          cy="7"
          r="5.25"
          fill="none"
          stroke={muted}
          strokeWidth="1.5"
          strokeDasharray="2.2 2"
        />
      );
  }
}

export function EvidenceBadge({
  state,
  label,
  compact = false,
}: {
  state: EvidenceState;
  label: string;
  /** Icon only: the label stays readable by assistive technology and as a tooltip. */
  compact?: boolean;
}) {
  return (
    <span
      className="sl-badge"
      data-state={state}
      data-compact={compact ? "" : undefined}
      title={compact ? label : undefined}
    >
      <svg viewBox="0 0 14 14" aria-hidden="true" focusable="false">
        <EvidenceIcon state={state} />
      </svg>
      {compact ? <span className="sr-only">{label}</span> : label}
    </span>
  );
}
