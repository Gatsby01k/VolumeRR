import type { ReactNode } from "react";

// Square terminals and a 45° cut echo the R in the supplied wordmark.
function Mark({
  children,
  className = "",
  size = 24,
}: {
  children: ReactNode;
  className?: string;
  size?: number;
}) {
  return (
    <svg
      className={`vr-icon ${className}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

export function Arrow({ className = "" }: { className?: string }) {
  return (
    <Mark className={`arrow ${className}`}>
      <path d="M4.75 19.25 18.9 5.1M6.25 5h13v13" />
    </Mark>
  );
}
export function Chevron({ up = false }: { up?: boolean }) {
  return (
    <Mark size={16} className={up ? "chevron is-up" : "chevron"}>
      <path d="m5.5 9 6.5 6.5L18.5 9" />
    </Mark>
  );
}
export function Close() {
  return (
    <Mark size={20}>
      <path d="m5.75 5.75 12.5 12.5m0-12.5-12.5 12.5" />
    </Mark>
  );
}
export function SearchIcon() {
  return (
    <Mark size={22}>
      <path d="M17 10.25a6.75 6.75 0 1 1-13.5 0 6.75 6.75 0 0 1 13.5 0ZM15.15 15.15l5.6 5.6" />
    </Mark>
  );
}
export function SelectionMark({ selected = false }: { selected?: boolean }) {
  return (
    <Mark size={18}>
      {selected ? (
        <path d="m4.25 12.25 4.5 4.5 10.75-11" />
      ) : (
        <>
          <path d="M4.5 12h15" />
          <path className="mark-upright" d="M12 4.5v15" />
        </>
      )}
    </Mark>
  );
}
export function MenuMark() {
  return (
    <Mark size={28}>
      <path
        fill="currentColor"
        stroke="none"
        d="M2 6h20l-2 2H2zm4 6h16l-2 2H4zm-4 6h16l-2 2H2z"
      />
    </Mark>
  );
}
export function PrintMark() {
  return (
    <Mark size={20}>
      <path d="M7 8V3.5h8l2 2V8M7 16H3.5V9h17v7H17M7 13.5h10v7H7zM16.5 11h1" />
    </Mark>
  );
}
export function PlayMark() {
  return (
    <Mark size={26}>
      <path fill="currentColor" stroke="none" d="M7 4v16l13-8z" />
    </Mark>
  );
}
export function PauseMark() {
  return (
    <Mark size={26}>
      <path
        fill="currentColor"
        stroke="none"
        d="M6 4.5h4.4v15H6zm7.6 0H18v15h-4.4z"
      />
    </Mark>
  );
}
export function SoundMark({ on }: { on: boolean }) {
  return (
    <Mark size={26}>
      <path fill="currentColor" d="M3.5 9.5v5H7l4.75 4V5.5L7 9.5z" />
      <path
        d={
          on
            ? "M15.25 9a4.4 4.4 0 0 1 0 6m2.7-8.7a8.2 8.2 0 0 1 0 11.4"
            : "m15.75 9.5 5 5m0-5-5 5"
        }
      />
    </Mark>
  );
}
export function CaptionsMark() {
  return (
    <Mark size={26}>
      <path d="M3.25 5.25h17.5v13.5H3.25zM10.6 10.3a2.35 2.35 0 1 0 0 3.4m6.4-3.4a2.35 2.35 0 1 0 0 3.4" />
    </Mark>
  );
}
export function FullScreenMark() {
  return (
    <Mark size={26}>
      <path d="M4.25 9V4.25H9m6 0h4.75V9m0 6v4.75H15m-6 0H4.25V15" />
    </Mark>
  );
}
