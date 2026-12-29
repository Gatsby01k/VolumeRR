"use client";

import { useEffect, useRef } from "react";
import { FILM_SECONDS } from "@/lib/film";
import { PlayMark } from "../icons";
import { usePreferences } from "../preferences";
import { Still } from "../still";
import { FilmLink, useCinema } from "./cinema";

/**
 * Manta rises once, without sound, when a third of the picture is in view, and
 * goes back to a calm sea when it is out of sight. It lasts under five seconds
 * and ends on the still that is there without it.
 */
function useBreach() {
  const clip = useRef<HTMLVideoElement>(null);
  const { initialized, reducedMotion } = usePreferences();
  useEffect(() => {
    const film = clip.current!,
      section = film.closest<HTMLElement>(".film")!;
    const { connection } = navigator as Navigator & {
      connection?: { saveData?: boolean };
    };
    // Not before it is known what the visitor wants.
    if (!initialized || reducedMotion || connection?.saveData) return;
    let part = 1;
    const calm = () => {
      if (part > 0 || film.readyState < 2) return;
      film.pause();
      film.currentTime = 0;
      section.dataset.clip = "ready";
    };
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        near.disconnect();
        film.src = `/film/rise${window.innerWidth < 700 ? "-tall" : ""}.mp4`;
        film.preload = "auto";
        film.load();
      },
      { rootMargin: "130% 0px" },
    );
    const view = new IntersectionObserver(
      ([entry]) => {
        part = entry.isIntersecting ? entry.intersectionRatio : 0;
        calm();
        if (part < 0.3 || section.dataset.clip !== "ready") return;
        section.dataset.clip = "run";
        // A phone that saves its battery refuses: then the still stays.
        film.play().catch(() => delete section.dataset.clip);
      },
      { threshold: [0, 0.3, 0.6] },
    );
    film.addEventListener("loadeddata", calm);
    // Whoever reads only the first screen does not pay for it.
    const start = () => near.observe(section);
    if (window.scrollY > 0) start();
    else
      window.addEventListener("scroll", start, { once: true, passive: true });
    view.observe(film.parentElement!);
    return () => {
      window.removeEventListener("scroll", start);
      near.disconnect();
      view.disconnect();
      film.removeEventListener("loadeddata", calm);
      film.pause();
      delete section.dataset.clip;
    };
  }, [initialized, reducedMotion]);
  return clip;
}

export function Film() {
  const clip = useBreach();
  const { open } = useCinema();
  return (
    <section className="film dark" data-rail="film">
      <div className="wrap">
        {/* The picture opens the film as well. The button below is the way in
            for a keyboard or a screen reader, and gets the focus back. */}
        <div
          className="film-place"
          data-rail="film-screen"
          onClick={(event) =>
            open(
              event.currentTarget.parentElement!.querySelector<HTMLElement>(
                ".film-words a",
              )!,
              { x: event.clientX, y: event.clientY },
            )
          }
        >
          <div className="film-screen">
            <Still
              file="film-risen"
              when={[["(max-width: 699px)", "film-risen-tall"]]}
              width="1600"
              height="900"
              loading="lazy"
              decoding="async"
              alt="Night. A woman stands at the end of a pier. In front of her Manta, as large as a hill, has risen from the sea, her wings glowing lime, water pouring off them."
            />
            <video
              ref={clip}
              muted
              playsInline
              preload="none"
              disablePictureInPicture
              tabIndex={-1}
              aria-hidden="true"
            />
          </div>
        </div>
        <div className="film-words" data-rail="film-words">
          <h2>Every payment deserves an answer.</h2>
          <div>
            <FilmLink className="button">
              <PlayMark />
              Watch the film
            </FilmLink>
            <p className="small">
              {FILM_SECONDS} seconds, with sound. Made with AI. The phone
              screens in it are a simulation.
            </p>
          </div>
        </div>
        {/* Manta is in the film here, so the small one waits outside. */}
        <i className="film-perch" data-perch="0.4" aria-hidden="true" />
      </div>
    </section>
  );
}
