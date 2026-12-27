// The film on the home page: which file suits a window, and how time is told.
// Both shapes of the picture are cut to the same clock.

/** Length of the cut in whole seconds. */
export const FILM_SECONDS = 48;

/** Plays in every browser: the link points here when nothing else can run. */
export const FILM_FILE = "/film/volumerail-720.mp4";

export type Seat = {
  /** The window, in CSS pixels. */
  width: number;
  height: number;
  /** Device pixels to one of them. */
  ratio: number;
  /** A slow line, or a visitor who saves data. */
  light: boolean;
};

/** The files for one window, best first. The player tries them in turn. */
export function filmFiles({ width, height, ratio, light }: Seat): string[] {
  if (width < height * 0.8)
    return light
      ? ["/film/volumerail-tall.mp4"]
      : ["/film/volumerail-tall.mp4", FILM_FILE];
  // The picture is 16:9 and never larger than the window.
  const lines = Math.min(height, (width * 9) / 16) * ratio;
  return lines > 800 && !light
    ? ["/film/volumerail-1080.mp4", FILM_FILE]
    : [FILM_FILE];
}

/** 65.2 → "1:05" */
export function clock(seconds: number): string {
  const all = Math.max(0, Math.floor(seconds || 0));
  return `${Math.floor(all / 60)}:${String(all % 60).padStart(2, "0")}`;
}

/** 65.2 → "1 minute 5 seconds" */
export function spoken(seconds: number): string {
  const all = Math.max(0, Math.floor(seconds || 0));
  const part = (n: number, unit: string) =>
    n ? [`${n} ${unit}${n === 1 ? "" : "s"}`] : [];
  return (
    [...part(Math.floor(all / 60), "minute"), ...part(all % 60, "second")].join(
      " ",
    ) || "0 seconds"
  );
}
