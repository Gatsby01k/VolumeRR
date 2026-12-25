export const paperContact = { x: 25.889, y: 280 };
export function paperSurface(scene: HTMLElement) {
  const paper = scene.querySelector<SVGPathElement>(".signature-paper");
  const edge = scene.querySelector<SVGPathElement>(".signature-edge-line");
  const lip = scene.querySelector<SVGPathElement>(".signature-lip");
  const svg = scene.querySelector<SVGSVGElement>(".signature");
  if (!paper || !edge || !lip || !svg) return null;
  const contactY = Number(scene.dataset.mantaContactY) || paperContact.y;
  const baseX = 14 + (214 * (contactY - 260)) / 360;
  const firstY = (260 + contactY) / 2,
    secondY = (contactY + 620) / 2;
  const originals = [paper, edge, lip].map((element) => ({
    element,
    d: element.getAttribute("d") || "",
  }));
  return {
    draw(liftPixels: number) {
      const sx = svg.getScreenCTM()?.a || 1;
      const lift = Math.min(12, Math.max(0, liftPixels)) / sx;
      const contact = baseX - lift;
      const first = (14 + baseX) / 2 - lift * 0.35,
        second = (228 + baseX) / 2 - lift * 0.35;
      const curve = `Q${first} ${firstY} ${contact} ${contactY} Q${second} ${secondY} 228 620`;
      edge.setAttribute("d", `M90 4Q68 20 52 70L14 210Q0 241 14 260${curve}`);
      paper.setAttribute(
        "d",
        `M90 4H900V620H228Q${second} ${secondY} ${contact} ${contactY}Q${first} ${firstY} 14 260Q0 241 14 210L52 70Q68 20 90 4Z`,
      );
      lip.setAttribute(
        "d",
        `M14 260${curve}L${228 + lift * 0.3} 620Q${second + lift * 0.65} ${secondY} ${contact + lift * 0.72} ${contactY}Q${first + lift * 0.5} ${firstY} 14 260Z`,
      );
      lip.style.opacity = String((liftPixels / 12) * 0.8);
    },
    reset() {
      originals.forEach(({ element, d }) => element.setAttribute("d", d));
      lip.style.removeProperty("opacity");
    },
  };
}
