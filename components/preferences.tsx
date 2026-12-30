"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import Link from "next/link";
import { Close } from "./icons";

type Preferences = {
  /** The saved choices have been read. */
  initialized: boolean;
  mantaVisible: boolean;
  setMantaVisible: (visible: boolean) => void;
  reducedMotion: boolean;
  openPreferences: (type: "cookies" | "motion") => void;
};
const Shared = createContext<Preferences | null>(null);
export function usePreferences() {
  const value = useContext(Shared);
  if (!value) throw new Error("PreferencesProvider missing");
  return value;
}

const KEY = "volumerail.preferences.v1";

/** What a visitor has chosen about the site itself. Nothing else is kept. */
export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [systemReduced, setSystemReduced] = useState(false);
  const [mantaVisible, setManta] = useState(true);
  const [motion, setMotion] = useState("system");
  const [analytics, setAnalytics] = useState(false);
  const [open, setOpen] = useState<"cookies" | "motion" | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const reducedMotion = motion === "reduced" || systemReduced;
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const change = () => setSystemReduced(media.matches);
    change();
    media.addEventListener("change", change);
    return () => media.removeEventListener("change", change);
  }, []);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || "{}");
      setManta(saved.manta !== false);
      setMotion(saved.motion === "reduced" ? "reduced" : "system");
      setAnalytics(saved.analytics === true);
    } catch {
      /* Storage unavailable: the choices last as long as the page. */
    }
    setReady(true);
  }, []);
  useEffect(() => {
    // Until storage is read, the values set before the first paint stand.
    if (!ready) return;
    document.documentElement.dataset.motion = reducedMotion
      ? "reduced"
      : "full";
    document.documentElement.dataset.manta = mantaVisible ? "on" : "off";
    try {
      localStorage.setItem(
        KEY,
        JSON.stringify({ manta: mantaVisible, motion, analytics }),
      );
    } catch {}
  }, [motion, reducedMotion, mantaVisible, analytics, ready]);
  useEffect(() => {
    if (open) dialog.current?.showModal();
    else dialog.current?.close();
  }, [open]);
  return (
    <Shared.Provider
      value={{
        initialized: ready,
        mantaVisible,
        setMantaVisible: setManta,
        reducedMotion,
        openPreferences: setOpen,
      }}
    >
      {children}
      <dialog
        ref={dialog}
        aria-labelledby="preferences-title"
        className="preferences-dialog paper"
        lang="en"
        onCancel={() => setOpen(null)}
        onClick={(e) => {
          if (e.target === dialog.current) setOpen(null);
        }}
      >
        <div className="dialog-top">
          <span className="eyebrow">Your preferences</span>
          <button
            className="icon-button"
            aria-label="Close preferences"
            onClick={() => setOpen(null)}
          >
            <Close />
          </button>
        </div>
        <h2 id="preferences-title">
          {open === "cookies" ? "Your choice. Always." : "Set your own pace."}
        </h2>
        {open === "cookies" ? (
          <>
            <p>
              Essential storage remembers these preferences and nothing else.
              What you write to us never passes through this site.
            </p>
            <label className="checkline">
              <input type="checkbox" checked disabled /> Essential website
              functions
            </label>
            <label className="checkline">
              <input
                type="checkbox"
                checked={analytics}
                onChange={(e) => setAnalytics(e.target.checked)}
              />{" "}
              Allow optional analytics
            </label>
            <p className="muted small">
              No analytics provider is connected. This preference alone does not
              send any data.
            </p>
            <Link href="/legal/cookies">Read cookie information</Link>
          </>
        ) : (
          <>
            <p>
              Reduce decorative movement while keeping every part of the website
              available.
            </p>
            <label className="checkline">
              <input
                type="radio"
                name="motion"
                checked={motion === "system"}
                onChange={() => setMotion("system")}
              />{" "}
              Follow system preference
            </label>
            <label className="checkline">
              <input
                type="radio"
                name="motion"
                checked={motion === "reduced"}
                onChange={() => setMotion("reduced")}
              />{" "}
              Reduced motion
            </label>
            <label className="checkline">
              <input
                type="checkbox"
                checked={mantaVisible}
                onChange={(e) => setManta(e.target.checked)}
              />{" "}
              Show Manta
            </label>
          </>
        )}
        <button className="button" onClick={() => setOpen(null)}>
          Save preferences
        </button>
      </dialog>
    </Shared.Provider>
  );
}

export function PreferencesButtons() {
  const { openPreferences, mantaVisible, setMantaVisible } = usePreferences();
  return (
    <>
      <button onClick={() => openPreferences("cookies")}>
        Cookie preferences
      </button>
      <button onClick={() => openPreferences("motion")}>
        Motion preferences
      </button>
      <button onClick={() => setMantaVisible(!mantaVisible)}>
        {mantaVisible ? "Hide" : "Show"} Manta
      </button>
    </>
  );
}
