// "Follow it": the page goes down at the pace of the payment on the rail.

const smooth = (f: number) => f * f * f * (f * (f * 6 - 15) + 10);

/**
 * Scrolls to `top`. A wheel, a finger or a key takes over at once, and
 * whoever wants no movement is there without any.
 */
export function rideTo(top: number, still: boolean, done?: () => void) {
  const from = window.scrollY,
    way = top - from;
  const put = (y: number) => window.scrollTo({ top: y, behavior: "instant" });
  if (still || Math.abs(way) < 4) {
    put(top);
    done?.();
    return;
  }
  const time = Math.min(2100, Math.max(900, Math.abs(way) * 1.75));
  const taken = new AbortController();
  for (const kind of ["wheel", "touchstart", "keydown", "pointerdown"])
    window.addEventListener(kind, () => taken.abort(), {
      passive: true,
      signal: taken.signal,
    });
  let began = 0;
  const step = (now: number) => {
    if (taken.signal.aborted) return;
    began ||= now;
    const f = Math.min(1, (now - began) / time);
    put(from + way * smooth(f));
    if (f < 1) return void requestAnimationFrame(step);
    taken.abort();
    done?.();
  };
  requestAnimationFrame(step);
}
