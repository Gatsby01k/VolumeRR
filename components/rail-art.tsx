import type { FlowId } from "@/contracts/content-model";

// Three movements of value, drawn with the same eleven rails.
const COUNT = 11,
  MIDDLE = (COUNT - 1) / 2,
  GAUGE = 3.4;
const rails = Array.from({ length: COUNT }, (_, i) => ({
  wide: 7 + (i * 186) / (COUNT - 1),
  tight: 100 + (i - MIDDLE) * GAUGE,
  lane: i,
}));
const curves: Record<FlowId, (rail: (typeof rails)[number]) => string> = {
  pay_in: ({ wide, tight }) =>
    `M0 ${wide}H40C230 ${wide} 210 ${tight} 400 ${tight}H640`,
  payout: ({ wide, tight }) =>
    `M0 ${tight}H200C400 ${tight} 390 ${wide} 580 ${wide}H640`,
  settlement: ({ wide, lane }) => {
    const level = 40 + lane * 12;
    return `M0 ${wide}H${60 + ((lane * 47) % 90)}C250 ${wide} 190 ${level} 330 ${level}H640`;
  },
};

export function RailArt({
  flow,
  className = "",
}: {
  flow: FlowId;
  className?: string;
}) {
  return (
    <svg
      className={`rail-art ${className}`}
      data-flow={flow}
      viewBox="0 0 640 200"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {rails.map((rail) => {
        const d = curves[flow](rail);
        return (
          <g
            key={rail.lane}
            style={{ "--lane": rail.lane } as React.CSSProperties}
          >
            <path d={d} pathLength="100" />
            <path d={d} pathLength="100" className="rail-pulse" />
          </g>
        );
      })}
    </svg>
  );
}
