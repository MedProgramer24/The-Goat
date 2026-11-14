type Plate = { line1: string; years: string };

type Props = {
  id: string;
  title: string;
  desc: string;
  numerals: string[];
  clubName: string;
  plates: Plate[];
  /** Low-saturation club light tint, as #RRGGBB. */
  tint: string;
};

/**
 * Static 2D elevation of an original dressing-room door (M3 concept).
 * One plate = single-era door; two plates = a returning club's door.
 */
export function DoorElevation({ id, title, desc, numerals, clubName, plates, tint }: Props) {
  const titleId = `${id}-title`;
  const descId = `${id}-desc`;
  const numeralText = numerals.join(" · ");
  const plateTop = plates.length === 1 ? 262 : 250;
  // Fit the stencil inside the 220-unit door face: ~0.62em per condensed capital.
  const nameSize = Math.min(34, Math.floor(220 / (clubName.length * 0.62)));

  return (
    <svg viewBox="0 0 320 520" role="img" aria-labelledby={`${titleId} ${descId}`}>
      <title id={titleId}>{title}</title>
      <desc id={descId}>{desc}</desc>
      <defs>
        <linearGradient id={`${id}-spill`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={tint} stopOpacity="0.55" />
          <stop offset="1" stopColor={tint} stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}-steel`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2A2E33" />
          <stop offset="1" stopColor="#1E2125" />
        </linearGradient>
        <pattern id={`${id}-wire`} width="10" height="10" patternUnits="userSpaceOnUse">
          <path d="M0 0L10 10M10 0L0 10" stroke={tint} strokeOpacity="0.35" strokeWidth="0.8" />
        </pattern>
      </defs>
      <rect x="0" y="0" width="320" height="520" fill="#131517" />
      <rect x="30" y="20" width="260" height="460" fill="#3A3F45" />
      <rect x="40" y="28" width="240" height="452" fill={`url(#${id}-steel)`} />
      <text
        x="160"
        y="96"
        textAnchor="middle"
        fill="#9BA1A9"
        fontFamily="var(--font-display)"
        fontWeight="800"
        fontSize={numerals.length > 1 ? 48 : 64}
      >
        {numeralText}
      </text>
      <rect
        x="110"
        y="118"
        width="100"
        height="70"
        fill={tint}
        fillOpacity="0.25"
        stroke="#5C636B"
        strokeWidth="3"
      />
      <rect x="110" y="118" width="100" height="70" fill={`url(#${id}-wire)`} />
      <text
        x="160"
        y="236"
        textAnchor="middle"
        fill="#F2EFE8"
        fontFamily="var(--font-display)"
        fontWeight="800"
        fontSize={nameSize}
        letterSpacing="2"
      >
        {clubName}
      </text>
      {plates.map((plate, i) => {
        const y = plateTop + i * 54;
        return (
          <g key={i}>
            <rect x="92" y={y} width="136" height="44" rx="3" fill="var(--brass)" />
            <rect
              x="95"
              y={y + 3}
              width="130"
              height="38"
              rx="2"
              fill="none"
              stroke="var(--brass-light)"
            />
            <text
              x="160"
              y={y + 19}
              textAnchor="middle"
              fill="#F6E7C4"
              fontFamily="var(--font-data)"
              fontSize="10"
            >
              {plate.line1}
            </text>
            <text
              x="160"
              y={y + 35}
              textAnchor="middle"
              fill="#F6E7C4"
              fontFamily="var(--font-data)"
              fontSize="12"
              fontWeight="600"
            >
              {plate.years}
            </text>
          </g>
        );
      })}
      <rect x="230" y="372" width="36" height="12" rx="2" fill="#5C636B" />
      <rect x="48" y="400" width="224" height="70" fill="#3A3F45" opacity="0.8" />
      <rect x="0" y="480" width="320" height="40" fill={`url(#${id}-spill)`} />
    </svg>
  );
}
