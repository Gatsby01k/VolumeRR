"use client";

import { useEffect, useRef, useState } from "react";
import { useStage } from "../gl/use-stage";
import { useBrief } from "../providers";

type Step = {
  title: string;
  body: string;
  record: {
    instruction: string;
    outcome: string;
    resend: string;
    money: string;
  };
};
const steps: Step[] = [
  {
    title: "Instruction",
    body: "Your system sends one instruction with its own reference. Received is not the same as paid.",
    record: {
      instruction: "Received",
      outcome: "None yet",
      resend: "Not needed",
      money: "Not moved",
    },
  },
  {
    title: "Processing",
    body: "A licensed local processor executes the payment. Every event is kept against the same reference.",
    record: {
      instruction: "With the processor",
      outcome: "Pending",
      resend: "Blocked",
      money: "Reserved",
    },
  },
  {
    title: "Unknown",
    body: "Sometimes no final answer arrives. That is a real state: the payment stays reserved and under investigation.",
    record: {
      instruction: "With the processor",
      outcome: "Unknown",
      resend: "Blocked",
      money: "Reserved",
    },
  },
  {
    title: "Confirmed",
    body: "The final result is matched to your reference. Only now is the payment complete.",
    record: {
      instruction: "Closed",
      outcome: "Confirmed",
      resend: "Not needed",
      money: "At the processor",
    },
  },
  {
    title: "Settled",
    body: "Collections go from the processor to the merchant’s verified bank account, in local currency.",
    record: {
      instruction: "Closed",
      outcome: "Confirmed",
      resend: "Not needed",
      money: "In the merchant’s bank",
    },
  },
];
const STEP = 0.55;

export function Payment() {
  const { reducedMotion } = useBrief();
  const [gl, setGl] = useState(true);
  const still = reducedMotion || !gl;
  const root = useRef<HTMLElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    pointer = useRef<[number, number, number]>([0, 0, 0]),
    refusedAt = useRef(-1e9),
    current = useRef(0);
  const [step, setStep] = useState(0);
  const [refusals, setRefusals] = useState(0);

  const redraw = useStage(
    canvas,
    () => import("./payment-scene").then((module) => module.createPayment),
    (scene, frame) => {
      const box = root.current!.getBoundingClientRect();
      const screens = -box.top / frame.height;
      const next = still
        ? current.current
        : Math.max(0, Math.min(steps.length - 1, Math.floor(screens / STEP)));
      if (next !== current.current) {
        current.current = next;
        setStep(next);
      }
      pointer.current[2] *= Math.exp(-frame.delta * 1.6);
      scene.draw(frame, {
        still,
        step: next,
        travel: still ? 1 : Math.max(0, screens / (STEP * 1.2)),
        entered: 1 - box.top / frame.height,
        refusedAt: refusedAt.current,
        pointer: pointer.current,
      });
    },
    { still, onFail: () => setGl(false) },
  );

  useEffect(() => {
    if (step !== 2) setRefusals(0);
  }, [step]);

  const go = (index: number) => {
    if (still) {
      current.current = index;
      setStep(index);
      redraw();
      return;
    }
    const element = root.current;
    if (!element) return;
    window.scrollTo({
      top:
        element.getBoundingClientRect().top +
        window.scrollY +
        window.innerHeight * STEP * (index + 0.5),
      behavior: "smooth",
    });
  };
  const record = steps[step].record;

  return (
    <section
      ref={root}
      className="payment dark"
      data-step={step}
      data-gl={gl ? undefined : "none"}
      style={{ "--screens": 1 + steps.length * STEP } as React.CSSProperties}
      onPointerMove={(event) => {
        const box = canvas.current?.getBoundingClientRect();
        if (box && event.pointerType !== "touch")
          pointer.current = [
            event.clientX - box.left,
            event.clientY - box.top,
            1,
          ];
      }}
    >
      <div className="payment-stage">
        <canvas ref={canvas} className="payment-ridge" aria-hidden="true" />
        <div className="wrap payment-layout">
          <h2>Follow one payment.</h2>
          <ol className="payment-steps">
            {steps.map((item, i) => (
              <li
                key={item.title}
                data-state={i < step ? "done" : i === step ? "now" : "next"}
              >
                <button
                  type="button"
                  aria-current={i === step ? "step" : undefined}
                  onClick={() => go(i)}
                >
                  {item.title}
                </button>
                <div className="payment-text">
                  <div>
                    <p>{item.body}</p>
                    {i === 2 && (
                      <div className="payment-resend">
                        <button
                          type="button"
                          className="chip"
                          onFocus={() => {
                            if (step !== 2) go(2);
                          }}
                          onClick={() => {
                            refusedAt.current = performance.now();
                            setRefusals((n) => n + 1);
                          }}
                        >
                          Resend payment
                        </button>
                        <span role="status">
                          {refusals > 0 &&
                            "Not sent. The first outcome is still unknown."}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ol>
          <figure className="payment-record paper">
            <figcaption>
              Illustration of a record. No route is live yet.
            </figcaption>
            <dl>
              {(
                [
                  ["Reference", "order-2048"],
                  ["Instruction", record.instruction],
                  ["Outcome", record.outcome],
                  ["Resend", record.resend],
                  ["Money", record.money],
                ] as const
              ).map(([term, value]) => (
                <div key={term} data-row={term.toLowerCase()}>
                  <dt>{term}</dt>
                  <dd>
                    <span key={value}>{value}</span>
                  </dd>
                </div>
              ))}
            </dl>
          </figure>
        </div>
      </div>
    </section>
  );
}
