type ScarLogoProps = {
  variant?: "horizontal" | "stacked" | "icon";
  inverse?: boolean;
  tagline?: boolean;
  className?: string;
};

export function ScarLogo({
  variant = "horizontal",
  inverse = false,
  tagline = false,
  className = "",
}: ScarLogoProps) {
  const mark = inverse ? "#F5F5F5" : "#080B0D";
  return (
    <span className={`scar-logo ${variant}${inverse ? " inverse" : ""} ${className}`}>
      <svg className="scar-logo-mark" viewBox="0 0 1832 299" role="img" aria-label="SCAR Group logo">
        <g fill={mark}>
          <path d="M1284 26l59 51h317l15 6 8 7-9 20-3 3-19 7-301-1 117 152h67l-33-57-27-42 1-2h19l224 115 104 5-102-60-103-58 78-2 23-7 14-8 8-7 35-61 2-6-39-32-27-17-19-5L1284 26z" />
          <path d="M473 213l27 22 57 35h247l69-58H591l-29-21 27-91 19-12 26-12 235 1 84-51H623l-24 6-46 24-42 25-5 22L473 213z" />
          <path d="M8 272l55-3h259l16-3 23-9 65-37 2-3 18-57v-4l-33-29-12-7-18-4H156l-8-5-3-4 19-22 22-10h231l83-50H176l-17 3-20 8L85 75l-33 46v2l42 36 7 4 15 4h228l13 9-1 6-6 13-5 5-18 9H90L8 272z" />
          <path d="M862 270h96l83-88 79-80 93 96 68 73h106L1140 21l-20-13h-2l-15 12-95 100L862 270z" />
        </g>
        <path fill="#39FF14" d="M1225 263l-106-106-107 107 106-34 107 33z" />
      </svg>
      {variant !== "icon" && tagline && <span className="scar-logo-type"><small>TECHNOLOGY. CREATIVITY. INTELLIGENCE.</small></span>}
    </span>
  );
}
