"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { clock, FILM_FILE, FILM_SECONDS, filmFiles, spoken } from "@/lib/film";
import {
  CaptionsMark,
  Close,
  FullScreenMark,
  PauseMark,
  PlayMark,
  SoundMark,
} from "../icons";
import { TalkLink } from "../talk/link";

type Show = "loading" | "playing" | "paused" | "ended" | "failed";
type House = {
  /** The film is on and covers the page. */
  watching: boolean;
  /** `from` was pressed, or the picture around it at the point `at`. */
  open: (from: HTMLElement, at?: { x: number; y: number }) => boolean;
};
const HouseContext = createContext<House | null>(null);
export function useCinema() {
  const house = useContext(HouseContext);
  if (!house) throw new Error("Cinema missing");
  return house;
}

/** The film files for this window, the best one first. */
const pick = () =>
  filmFiles({
    width: window.innerWidth,
    height: window.innerHeight,
    ratio: window.devicePixelRatio || 1,
    light: saving(),
  });
const saving = () => {
  const line = (
    navigator as Navigator & {
      connection?: { saveData?: boolean; effectiveType?: string };
    }
  ).connection;
  return !!line?.saveData || /2g|3g/.test(line?.effectiveType ?? "");
};

/** A link to the file itself, so it works before and without JavaScript too. */
export function FilmLink({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  const { open } = useCinema();
  return (
    <a
      className={className}
      href={FILM_FILE}
      aria-haspopup="dialog"
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
          return;
        if (open(event.currentTarget)) event.preventDefault();
      }}
    >
      {children}
    </a>
  );
}

/** Holds the one player of the page. The film is fetched when it is opened. */
export function Cinema({ children }: { children: ReactNode }) {
  const [watching, setWatching] = useState(false);
  const [show, setShow] = useState<Show>("loading");
  const [quiet, setQuiet] = useState(false);
  const [muted, setMuted] = useState(false);
  const [captions, setCaptions] = useState(false);
  const [second, setSecond] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const line = useRef<HTMLInputElement>(null);
  const first = useRef<HTMLButtonElement>(null);
  const files = useRef<string[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const byKeys = useRef(false);

  const play = useCallback(() => {
    void video.current?.play().catch((error: Error) => {
      // A newer file or a pause took its place: nothing is wrong.
      if (error.name !== "AbortError") setShow("paused");
    });
  }, []);

  /** The controls step aside while the film runs and nobody reaches for them. */
  const stir = useCallback(() => {
    setQuiet(false);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const held = dialog.current?.querySelector(".cinema-keys:hover");
      if (!video.current?.paused && !byKeys.current && !held) setQuiet(true);
    }, 2600);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);

  const open = useCallback(
    (from: HTMLElement, at?: { x: number; y: number }) => {
      const sheet = dialog.current,
        film = video.current;
      if (!sheet?.showModal || !film) return false;
      // It opens out of the thing that was pressed.
      const { top, left, right, bottom } = at
        ? new DOMRect(at.x, at.y)
        : from.getBoundingClientRect();
      const { innerWidth: w, innerHeight: h } = window;
      sheet.style.setProperty(
        "--from",
        `inset(${[top, w - right, h - bottom, left]
          .map((n) => `${Math.max(0, Math.round(n))}px`)
          .join(" ")} round 40px)`,
      );
      files.current = pick();
      setShow("loading");
      setSecond(0);
      setWatching(true);
      // The place to come back to. Safari, or a press on the picture, would
      // leave the keyboard nowhere.
      from.focus({ preventScroll: true });
      sheet.showModal();
      first.current?.focus({ preventScroll: true });
      const source = files.current.shift()!;
      if (film.getAttribute("src") !== source) film.src = source;
      else film.currentTime = 0;
      // In the same press: a browser lets a film with sound begin only then.
      play();
      stir();
      return true;
    },
    [play, stir],
  );
  /** The full screen first: closed together with it, the link that was pressed
   *  would not get the keyboard back. */
  const close = async () => {
    if (document.fullscreenElement)
      await document.exitFullscreen().catch(() => {});
    dialog.current?.close();
  };
  const toggle = () => {
    const film = video.current!;
    if (film.paused) play();
    else film.pause();
    stir();
  };
  const seek = (to: number) => {
    const film = video.current!;
    film.currentTime = Math.min(
      Math.max(0, to),
      Math.max(0, (film.duration || FILM_SECONDS) - 0.05),
    );
    stir();
  };
  const fill = () => {
    const film = video.current as
      | (HTMLVideoElement & { webkitEnterFullscreen?: () => void })
      | null;
    if (document.fullscreenElement) void document.exitFullscreen();
    else if (screen.current?.requestFullscreen)
      screen.current.requestFullscreen().catch(() => {});
    else film?.webkitEnterFullscreen?.();
  };

  // Heard on the whole window: a press on the picture leaves nothing focused.
  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    byKeys.current = true;
    stir();
    const onButton = (event.target as HTMLElement).closest?.("button, a");
    const film = video.current!;
    const keys: Record<string, (() => void) | undefined> = {
      " ": onButton ? undefined : toggle,
      k: toggle,
      m: () => setMuted((on) => !on),
      c: () => setCaptions((on) => !on),
      f: fill,
      ArrowLeft: () => seek(film.currentTime - 5),
      ArrowRight: () => seek(film.currentTime + 5),
      Home: () => seek(0),
      End: () => seek(Infinity),
      // Nothing to scroll here, and the page behind must not move.
      ArrowUp: () => {},
      ArrowDown: () => {},
      PageUp: () => {},
      PageDown: () => {},
    };
    const act =
      keys[event.key.length === 1 ? event.key.toLowerCase() : event.key];
    if (!act) return;
    event.preventDefault();
    act();
  });

  // The line follows the film at every frame, not four times a second.
  useEffect(() => {
    if (!watching) return;
    let frame = 0;
    const step = () => {
      const film = video.current,
        track = line.current;
      if (film && track) {
        const all = film.duration || FILM_SECONDS;
        track.max = String(all);
        track.value = String(film.currentTime);
        track.style.setProperty("--at", String(film.currentTime / all));
        const { buffered } = film;
        track.style.setProperty(
          "--loaded",
          String(buffered.length ? buffered.end(buffered.length - 1) / all : 0),
        );
        setSecond(Math.round(film.currentTime));
      }
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    // The page behind stays where it is, and a finger can still drag the line.
    const sheet = dialog.current!;
    const hold = (event: Event) => {
      if (event.target !== line.current) event.preventDefault();
    };
    sheet.addEventListener("wheel", hold, { passive: false });
    sheet.addEventListener("touchmove", hold, { passive: false });
    const press = (event: KeyboardEvent) => onKey(event);
    window.addEventListener("keydown", press);
    // A phone was turned: both cuts keep the same time, so the film goes on
    // from this very moment in the shape that fits.
    const upright = matchMedia("(orientation: portrait)");
    const turn = () => {
      const film = video.current!,
        [source, ...rest] = pick();
      if (film.getAttribute("src") === source) return;
      const at = film.ended ? 0 : film.currentTime,
        on = !film.paused;
      files.current = rest;
      film.src = source;
      film.currentTime = at;
      if (on) play();
    };
    upright.addEventListener("change", turn);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", press);
      upright.removeEventListener("change", turn);
      sheet.removeEventListener("wheel", hold);
      sheet.removeEventListener("touchmove", hold);
    };
  }, [watching, play]);

  useEffect(() => {
    const track = video.current?.textTracks[0];
    if (track) track.mode = captions ? "showing" : "disabled";
  }, [captions, watching]);

  const house = useMemo(() => ({ watching, open }), [watching, open]);
  const running = show === "playing" || show === "loading";
  return (
    <HouseContext.Provider value={house}>
      {children}
      <dialog
        className="cinema dark"
        ref={dialog}
        aria-label="The film"
        aria-describedby="cinema-story"
        data-show={show}
        data-quiet={quiet && show === "playing"}
        onPointerMove={(event) => {
          if (event.pointerType !== "mouse") return;
          byKeys.current = false;
          stir();
        }}
        onClose={() => {
          video.current?.pause();
          if (document.fullscreenElement) void document.exitFullscreen();
          setWatching(false);
        }}
      >
        <div className="cinema-screen" ref={screen}>
          <video
            ref={video}
            preload="none"
            playsInline
            muted={muted}
            onPlaying={() => setShow("playing")}
            onWaiting={() => setShow("loading")}
            onPause={() => setShow((now) => (now === "ended" ? now : "paused"))}
            onEnded={() => {
              setShow("ended");
              setQuiet(false);
            }}
            onError={() => {
              const next = files.current.shift();
              if (!next) return setShow("failed");
              video.current!.src = next;
              play();
            }}
            onPointerUp={(event) => {
              if (event.button) return;
              byKeys.current = false;
              if (event.pointerType === "mouse") toggle();
              else if (quiet || show !== "playing") stir();
              else setQuiet(true);
            }}
          >
            <track
              kind="captions"
              srcLang="en"
              label="English"
              src="/film/captions.vtt"
            />
          </video>
          <p className="sr-only" id="cinema-story">
            A film without speech, {spoken(FILM_SECONDS)}. At night a woman in a
            small shop on a pier sends a payment. No answer comes, and the light
            of the payment sinks into the sea. Far below, Manta opens her eyes.
            She rises out of the water in front of the woman, and the woman lays
            a hand beside an eye taller than she is. Then Manta carries the
            payment along a rail of light over the sea, a market, a city and the
            clouds, and brings the answer back at dawn. The woman smiles.
          </p>
          {show === "ended" && (
            <div className="cinema-end">
              <p>Tell us where your payments go quiet.</p>
              <TalkLink
                cta={{ label: "Say hello", href: "/contact", about: "trouble" }}
              />
              <button className="text-button" onClick={toggle}>
                Watch again
              </button>
            </div>
          )}
          {show === "failed" && (
            <div className="cinema-end">
              <p>The film did not load.</p>
              <span>Check the connection and open it again.</span>
            </div>
          )}
          <button
            className="icon-button cinema-close"
            aria-label="Close the film"
            onClick={close}
          >
            <Close />
          </button>
          <div className="cinema-keys">
            <button
              className="icon-button"
              ref={first}
              aria-label={running ? "Pause" : "Play"}
              onClick={toggle}
            >
              {running ? <PauseMark /> : <PlayMark />}
            </button>
            <input
              ref={line}
              type="range"
              min={0}
              max={FILM_SECONDS}
              step={0.01}
              defaultValue={0}
              aria-label="Place in the film"
              aria-valuetext={`${spoken(second)} of ${spoken(FILM_SECONDS)}`}
              onInput={(event) => seek(Number(event.currentTarget.value))}
            />
            <span className="num" aria-hidden="true">
              {clock(second)} / {clock(FILM_SECONDS)}
            </span>
            <button
              className="icon-button"
              aria-label={muted ? "Turn the sound on" : "Turn the sound off"}
              onClick={() => setMuted(!muted)}
            >
              <SoundMark on={!muted} />
            </button>
            <button
              className="icon-button cinema-captions"
              aria-label="Describe the sounds"
              aria-pressed={captions}
              onClick={() => setCaptions(!captions)}
            >
              <CaptionsMark />
            </button>
            <button
              className="icon-button cinema-full"
              aria-label="Full screen"
              onClick={fill}
            >
              <FullScreenMark />
            </button>
          </div>
        </div>
      </dialog>
    </HouseContext.Provider>
  );
}
