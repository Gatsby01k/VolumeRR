import { useId } from "react";

/** The folded paper of the motion study at /preview/manta. */
export function Signature({ className = "" }: { className?: string }) {
  const id = useId();
  const paint = (part: string) => `url(#${id}-${part})`;
  return (
    <svg
      className={`signature ${className}`}
      viewBox="0 0 900 620"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${id}-paper`} x2=".95" y2=".85">
          <stop stopColor="#e0ded6" />
          <stop offset=".14" stopColor="#faf9f4" />
          <stop offset=".48" stopColor="#f6f5ee" />
          <stop offset="1" stopColor="#efeee7" />
        </linearGradient>
        <linearGradient
          id={`${id}-crease`}
          gradientUnits="userSpaceOnUse"
          x1="71"
          y1="300"
          x2="201"
          y2="253"
        >
          <stop stopColor="#e1ded4" />
          <stop offset=".16" stopColor="#faf9f4" />
          <stop offset=".58" stopColor="#fffef9" />
          <stop offset=".85" stopColor="#cbc8be" />
          <stop offset="1" stopColor="#f1f0e9" />
        </linearGradient>
        <linearGradient id={`${id}-shadow`} x2="1" y2="0">
          <stop stopColor="#504b3e" stopOpacity=".43" />
          <stop offset="1" stopColor="#575247" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}-metal`} x1="0" y1="0" x2=".45" y2="1">
          <stop stopColor="#fbfbf7" />
          <stop offset=".32" stopColor="#d9dcd4" />
          <stop offset=".54" stopColor="#5c665f" />
          <stop offset=".76" stopColor="#ebede8" />
          <stop offset="1" stopColor="#87918a" />
        </linearGradient>
        <clipPath id={`${id}-bounds`}>
          <use href={`#${id}-face`} />
        </clipPath>
      </defs>
      <path
        id={`${id}-face`}
        className="signature-paper"
        d="M90 4H900V620H228L14 260Q0 241 14 210L52 70Q68 20 90 4Z"
        fill={paint("paper")}
      />
      <g clipPath={paint("bounds")}>
        <path
          d="M90 4C122 1 121 98 142 165L305 620H246L36 262Z"
          fill={paint("shadow")}
        />
        <path
          d="M90 4C100 9 104 31 110 64C125 160 166 319 271 620H209L-8 266L20 57Z"
          fill={paint("crease")}
        />
        <path
          d="M90 4C100 9 104 31 110 64C125 160 166 319 271 620"
          fill="none"
          stroke="#fffdf8"
          strokeOpacity=".8"
          strokeWidth="1.2"
        />
      </g>
      <g className="signature-edge">
        <path
          className="signature-lip"
          d="M90 4Q68 20 52 70L14 210Q0 241 14 260L228 620L240 620L26 254Q12 238 26 214L64 74Q80 24 102 4Z"
          fill={paint("crease")}
        />
        <path
          className="signature-edge-line"
          d="M90 4Q68 20 52 70L14 210Q0 241 14 260L228 620"
          fill="none"
          stroke={paint("metal")}
          strokeWidth="3.5"
        />
        <path
          d="M83 10Q62 29 46 72L8 210"
          fill="none"
          stroke="#CDFF00"
          strokeWidth="2"
        />
        <path d="m178 554 41 59" fill="none" stroke="#FF251E" strokeWidth="4" />
      </g>
    </svg>
  );
}
