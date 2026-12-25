"use client";

import { countries, products } from "@/lib/registry";
import { useBrief } from "../providers";
import { Still } from "../still";

/** The brief as it fills: lands on top, parcels on one rail below them. */
export function BriefCard() {
  const { brief } = useBrief();
  const lands = countries.filter((c) => brief.marketIds.includes(c.id));
  return (
    <div className="brief-card" aria-hidden="true">
      <ul className="brief-lands" data-count={lands.length}>
        {lands.map((country) => (
          <li key={country.id}>
            <Still file={`${country.id}-s`} width="480" height="420" />
            <span>{country.name}</span>
          </li>
        ))}
        {!lands.length && <li className="brief-blank">Which country?</li>}
      </ul>
      <ul className="brief-track">
        {products.map((product) => (
          <li key={product.id} data-on={brief.flowIds.includes(product.id)}>
            {product.title}
          </li>
        ))}
      </ul>
    </div>
  );
}
