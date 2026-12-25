/** A closed rose curve, the kind a guilloche lathe draws. */
export function rosette({
  radius,
  depth,
  petals,
  steps = 360,
}: {
  radius: number;
  depth: number;
  petals: number;
  steps?: number;
}) {
  let d = "";
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const r =
      radius +
      depth * Math.cos(petals * a) +
      depth * 0.32 * Math.cos(petals * 3 * a);
    d += `${i ? "L" : "M"}${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`;
  }
  return `${d}Z`;
}
