import type { ReactNode } from "react";

/** Amounts as pieces of rail. The number is always written next to the bar. */
export function Bars({
  title,
  unit,
  rows,
  children,
}: {
  title: string;
  unit: string;
  rows: { name: string; value: number; shown: string }[];
  children?: ReactNode;
}) {
  // A share is a part of the whole groove; amounts are compared with the largest.
  const top = unit === "%" ? 100 : Math.max(...rows.map((row) => row.value));
  return (
    <figure className="bars">
      <figcaption>{title}</figcaption>
      <ul>
        {rows.map((row, i) => (
          <li
            key={row.name}
            style={
              { "--part": row.value / top, "--i": i } as React.CSSProperties
            }
          >
            <span>{row.name}</span>
            <strong className="num">
              {unit === "%" ? `${row.shown}%` : `${unit} ${row.shown}`}
            </strong>
            <i aria-hidden="true" />
          </li>
        ))}
      </ul>
      {children && <div className="bars-note">{children}</div>}
    </figure>
  );
}
