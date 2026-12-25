import { frameOf, place, reliefs, type MarketId } from "./gl/relief";

/** The portrait without WebGL: the same outline, cut from parallel rails. */
export function FlatPortrait({
  market,
  pitch = 13,
  className = "",
}: {
  market: MarketId;
  /** Distance between rails, in thousandths of the height. */
  pitch?: number;
  className?: string;
}) {
  const relief = reliefs[market],
    frame = frameOf(relief);
  const at = (lon: number, lat: number) =>
    place(frame, lon, lat).map((v) => Math.round((v + 0.5) * 1000));
  let outline = "";
  for (let i = 0; i < relief.outline.length; i += 2)
    outline += `${i ? "L" : "M"}${at(relief.outline[i], relief.outline[i + 1]).join(" ")}`;
  const [x, y] = at(...relief.city);
  return (
    <svg
      className={`flat-portrait ${className}`}
      viewBox="0 0 1000 1000"
      aria-hidden="true"
    >
      <defs>
        <pattern
          id={`rails-${market}-${pitch}`}
          width="1000"
          height={pitch}
          patternUnits="userSpaceOnUse"
        >
          <path
            d={`M0 ${pitch / 2}H1000`}
            stroke="currentColor"
            strokeWidth={pitch * 0.42}
          />
        </pattern>
      </defs>
      <path
        d={`${outline}Z`}
        fill={`url(#rails-${market}-${pitch})`}
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <circle cx={x} cy={y} r="13" fill="var(--red)" />
    </svg>
  );
}
