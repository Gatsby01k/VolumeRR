"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { products } from "@/lib/registry";
import { RailArt } from "../rail-art";
import { useBrief } from "../providers";

const LIGHT = 250,
  HEAVY = 900;

/** Letters gain weight where attention is: pointer first, scroll otherwise. */
export function Products() {
  const { reducedMotion } = useBrief();
  const root = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const list = root.current;
    if (!list || reducedMotion) return;
    const words = [...list.querySelectorAll<HTMLElement>("[data-word]")].map(
      (word) => ({
        word,
        letters: [...word.children].map((letter) => ({
          letter: letter as HTMLElement,
          weight: LIGHT,
        })),
      }),
    );
    let frame = 0,
      visible = false,
      pointer: [number, number] | null = null,
      last = 0;
    const paint = (now: number) => {
      frame = 0;
      const ease = 1 - Math.exp(-Math.min(0.05, (now - last) / 1000) * 9);
      last = now;
      const middle = innerHeight * 0.52;
      const boxes = words.map(({ word, letters }) => ({
        box: word.getBoundingClientRect(),
        centers: pointer
          ? letters.map(({ letter }) => {
              const b = letter.getBoundingClientRect();
              return b.left + b.width / 2;
            })
          : [],
      }));
      words.forEach(({ letters }, i) => {
        const { box, centers } = boxes[i];
        const y = box.top + box.height / 2;
        const near = Math.exp(
          -Math.pow((y - middle) / (innerHeight * 0.17), 2),
        );
        letters.forEach((item, k) => {
          let pull = near * 0.94;
          if (pointer) {
            const d = Math.hypot(
              (centers[k] - pointer[0]) / (innerWidth * 0.11),
              (y - pointer[1]) / (box.height * 0.72),
            );
            pull = Math.max(pull * 0.22, Math.exp(-d * d));
          }
          const next =
            item.weight + (LIGHT + (HEAVY - LIGHT) * pull - item.weight) * ease;
          if (Math.abs(next - item.weight) > 0.4) {
            item.weight = next;
            item.letter.style.fontWeight = next.toFixed(0);
          }
        });
      });
      if (visible) frame = requestAnimationFrame(paint);
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !frame) {
        last = performance.now();
        frame = requestAnimationFrame(paint);
      }
    });
    observer.observe(list);
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "touch")
        pointer = [event.clientX, event.clientY];
    };
    const leave = () => {
      pointer = null;
    };
    list.addEventListener("pointermove", move);
    list.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      list.removeEventListener("pointermove", move);
      list.removeEventListener("pointerleave", leave);
      words.forEach(({ letters }) =>
        letters.forEach(({ letter }) =>
          letter.style.removeProperty("font-weight"),
        ),
      );
    };
  }, [reducedMotion]);

  return (
    <section className="products paper">
      <h2 className="sr-only">Pay-ins, payouts and settlement</h2>
      <ul ref={root}>
        {products.map((product) => (
          <li key={product.id}>
            <Link href={`/payments/${product.slug}`}>
              <RailArt flow={product.id} />
              <span className="product-word">
                <span className="sr-only">{product.title}</span>
                <span data-word aria-hidden="true">
                  {[...product.title].map((letter, i) => (
                    <span key={i}>{letter}</span>
                  ))}
                </span>
              </span>
              <span className="product-summary">{product.summary}</span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="wrap products-more">
        <p className="lead">
          For iGaming: deposits and withdrawals for operators licensed where
          their players are, starting with Ghana.
        </p>
        <Link className="link-line" href="/industries/igaming">
          See the player journey
        </Link>
      </div>
    </section>
  );
}
