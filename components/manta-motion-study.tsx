"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  clipDuration,
  restPose,
  sampleManta,
  type MantaAction,
  type MantaPose,
} from "@/lib/manta/motion";
import { paperSurface, paperContact } from "@/lib/manta/paper";
import { usePreferences } from "./preferences";

type Renderer = Awaited<
  ReturnType<(typeof import("@/lib/manta/renderer"))["createMantaRenderer"]>
>;
const actions: [MantaAction, string][] = [
  ["reveal", "Раскрытие"],
  ["explore", "Рынок"],
  ["brief_added", "Brief"],
  ["attention", "Ошибка"],
  ["enquiry_received", "Квитанция"],
];
export function MantaMotionStudy({ paper }: { paper: ReactNode }) {
  const { reducedMotion, mantaVisible } = usePreferences();
  const root = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null);
  const slider = useRef<HTMLInputElement>(null),
    frame = useRef(0),
    renderer = useRef<Renderer | null>(null);
  const latest = useRef<MantaPose>(restPose);
  const [loaded, setLoaded] = useState(false),
    [failed, setFailed] = useState(false);
  const [detail, setDetail] = useState("");
  const [action, setAction] = useState<MantaAction>("reveal"),
    [sequence, setSequence] = useState(0);
  const [slow, setSlow] = useState(true);
  useLayoutEffect(() => {
    const node = root.current;
    if (!node) return;
    const anchor = () => {
      const svg = node.querySelector<SVGSVGElement>(".signature"),
        stage = node.querySelector<HTMLElement>(".motion-study-stage"),
        actor = canvas.current;
      const matrix = svg?.getScreenCTM();
      if (!svg || !stage || !actor || !matrix) return;
      const point = svg.createSVGPoint();
      point.x = paperContact.x;
      point.y = paperContact.y;
      const contact = point.matrixTransform(matrix),
        bounds = stage.getBoundingClientRect(),
        width = Math.min(innerWidth < 600 ? 220 : 280, bounds.height * 0.7);
      for (const element of node.querySelectorAll<HTMLElement>(
        ".motion-study-canvas",
      )) {
        element.style.left = `${contact.x - bounds.left - width * 0.89}px`;
        element.style.top = `${contact.y - bounds.top - width * 0.25}px`;
        element.style.width = `${width}px`;
        element.style.height = `${width}px`;
      }
    };
    anchor();
    const observer = new ResizeObserver(anchor);
    observer.observe(node);
    return () => observer.disconnect();
  }, [reducedMotion, mantaVisible]);
  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    if (reducedMotion || !mantaVisible) {
      setLoaded(false);
      return;
    }
    let cancelled = false;
    void import("@/lib/manta/renderer")
      .then((m) => (cancelled ? null : m.createMantaRenderer(element)))
      .then((instance) => {
        if (!instance) return;
        if (cancelled) {
          instance.dispose();
          return;
        }
        renderer.current = instance;
        setLoaded(true);
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setFailed(true);
          setDetail(String(error));
        }
      });
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame.current);
      renderer.current?.dispose();
      renderer.current = null;
    };
  }, [reducedMotion, mantaVisible]);
  useEffect(() => {
    if (!loaded || !root.current || reducedMotion || !mantaVisible) return;
    const paper = paperSurface(root.current);
    const start = performance.now(),
      rate = slow ? 0.25 : 1;
    const tick = (now: number) => {
      const elapsed = (now - start) * rate;
      const pose = sampleManta(action, elapsed);
      latest.current = pose;
      renderer.current?.draw(pose);
      paper?.draw(pose.lift);
      if (slider.current)
        slider.current.value = String(
          Math.min(1, elapsed / clipDuration[action]),
        );
      canvas.current?.setAttribute(
        "data-progress",
        String(Math.min(1, elapsed / clipDuration[action])),
      );
      if (elapsed < clipDuration[action])
        frame.current = requestAnimationFrame(tick);
    };
    tick(start);
    const observer = new ResizeObserver(() =>
      renderer.current?.draw(latest.current),
    );
    observer.observe(root.current);
    return () => {
      cancelAnimationFrame(frame.current);
      paper?.reset();
      observer.disconnect();
    };
  }, [loaded, action, sequence, slow, reducedMotion, mantaVisible]);
  const seek = (progress: number) => {
    cancelAnimationFrame(frame.current);
    const pose = sampleManta(action, progress * clipDuration[action]);
    latest.current = pose;
    renderer.current?.draw(pose);
    if (root.current) paperSurface(root.current)?.draw(pose.lift);
    canvas.current?.setAttribute("data-progress", String(progress));
  };
  return (
    <div ref={root} className="motion-study wrap">
      <span className="eyebrow">VOLUMERAIL / MOTION STUDY</span>
      <h1>Проба движения Manta</h1>
      <p>
        Исходный персонаж, отдельный изгиб плавников и хвоста. Можно замедлить
        движение и посмотреть каждый момент.
      </p>
      <div className="motion-study-controls">
        {actions.map(([id, label]) => (
          <button
            key={id}
            aria-pressed={action === id}
            onClick={() => {
              setAction(id);
              setSequence((s) => s + 1);
            }}
          >
            {label}
          </button>
        ))}
        <button onClick={() => setSequence((s) => s + 1)}>Повторить</button>
        <label>
          <input
            type="checkbox"
            checked={slow}
            onChange={(e) => setSlow(e.target.checked)}
          />{" "}
          В 4 раза медленнее
        </label>
      </div>
      <div className="motion-study-stage">
        {paper}
        <canvas
          ref={canvas}
          className="motion-study-canvas"
          data-action={action}
          data-ready={loaded}
          aria-hidden="true"
          style={{ visibility: mantaVisible && loaded ? "visible" : "hidden" }}
        />
        {!loaded && mantaVisible && (
          <img
            className="motion-study-canvas motion-study-fallback"
            src="/brand/manta-ready-v3.webp"
            alt=""
            aria-hidden="true"
            width="512"
            height="512"
          />
        )}
      </div>
      <input
        ref={slider}
        className="motion-study-progress"
        aria-label="Момент анимации"
        type="range"
        min="0"
        max="1"
        step=".001"
        defaultValue="0"
        onInput={(e) => seek(Number(e.currentTarget.value))}
      />
      {failed && (
        <p role="status">
          Не удалось запустить просмотр. На сайте доступен статичный Manta.
          <br />
          {detail}
        </p>
      )}
    </div>
  );
}
