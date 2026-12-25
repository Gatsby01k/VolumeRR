"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams, useRouter } from "next/navigation";
import {
  countries,
  countryMethods,
  products,
  regions,
  marketStageLabel,
} from "@/lib/registry";
import type { PageCopy } from "@/lib/content";
import type { MarketId } from "./gl/relief";
import { FlatPortrait } from "./flat-portrait";
import { Headline } from "./headline";
import { SearchIcon, Close, SelectionMark } from "./icons";
import { Portraits } from "./portraits";
import { useBrief, Manta } from "./providers";

const methodTypes = [
  { id: "instant_bank", label: "Instant bank" },
  { id: "bank_transfer", label: "Bank transfer" },
  { id: "wallet", label: "Wallet" },
  { id: "mobile_money", label: "Mobile money" },
].filter((type) =>
  countries.some((c) => countryMethods(c.id).some((m) => m.category === type.id)),
);
const searchAliases: Record<string, string> = {
  ghana: "ghana gh гана mtn momo",
  peru: "peru pe перу perú",
  tanzania: "tanzania tz танзания tanzanie",
};
const plain = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
const limit =
  "You can compare up to three markets. Remove one to add another.";

type DirectoryProps = { page: PageCopy; preset?: string };

/** The printed page lists every market; the address narrows the list. */
export function MarketDirectory(props: DirectoryProps) {
  return (
    <Suspense fallback={<Directory {...props} search="" />}>
      <AddressedDirectory {...props} />
    </Suspense>
  );
}
function AddressedDirectory(props: DirectoryProps) {
  return <Directory {...props} search={useSearchParams().toString()} />;
}

function Directory({
  page,
  preset = "",
  search,
}: DirectoryProps & { search: string }) {
  const path = usePathname();
  const router = useRouter();
  const initial = new URLSearchParams(search);
  const [q, setQ] = useState(initial.get("q")?.slice(0, 80) || "");
  const [region, setRegion] = useState(initial.get("region") || preset);
  const [flow, setFlow] = useState(initial.get("flow") || "");
  const [methodType, setMethodType] = useState(
    initial.get("methodType") || "",
  );
  const [compare, setCompare] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [invalid, setInvalid] = useState(false);
  const { brief, toggleMarket, announce, signalCompanion } = useBrief();
  useEffect(() => {
    const p = new URLSearchParams(search);
    const r = p.get("region") || preset;
    const f = p.get("flow") || "";
    const m = p.get("methodType") || "";
    const bad =
      (!!r && !regions.some((i) => i.id === r)) ||
      (!!f && !products.some((i) => i.id === f)) ||
      (!!m && !methodTypes.some((i) => i.id === m)) ||
      [...p.keys()].some(
        (k) => !["region", "flow", "q", "methodType"].includes(k),
      );
    setInvalid(bad);
    setQ((p.get("q") || "").slice(0, 80));
    setRegion(regions.some((i) => i.id === r) ? r : preset);
    setFlow(products.some((i) => i.id === f) ? f : "");
    setMethodType(methodTypes.some((i) => i.id === m) ? m : "");
  }, [search, preset]);
  useEffect(() => {
    try {
      const stored: unknown = JSON.parse(
        sessionStorage.getItem("volumerail.compare.v1") || "[]",
      );
      if (Array.isArray(stored))
        setCompare(
          [
            ...new Set(
              stored.filter((id) => countries.some((c) => c.id === id)),
            ),
          ].slice(0, 3),
        );
    } catch {}
  }, []);
  const changeFilter = (key: string, value: string) => {
    if (preset && key === "region" && value === "") {
      router.push("/markets");
      return;
    }
    const p = new URLSearchParams();
    const next = { q, region, flow, methodType, [key]: value };
    for (const [k, v] of Object.entries(next)) if (v) p.set(k, v.slice(0, 80));
    const url = `${path}${p.size ? "?" + p.toString() : ""}`;
    if (key === "q") window.history.replaceState(null, "", url);
    else window.history.pushState(null, "", url);
  };
  const reset = () => {
    setQ("");
    setRegion(preset);
    setFlow("");
    setMethodType("");
    setInvalid(false);
    window.history.pushState(null, "", path);
  };
  const toggleCompare = (id: string) => {
    if (!compare.includes(id) && compare.length === 3) {
      setMessage(limit);
      announce(limit, "attention");
      return;
    }
    const next = compare.includes(id)
      ? compare.filter((v) => v !== id)
      : [...compare, id];
    setCompare(next);
    signalCompanion({ type: "market_selected", countryId: id });
    setMessage("");
    try {
      sessionStorage.setItem("volumerail.compare.v1", JSON.stringify(next));
    } catch {}
  };
  const filtered = countries.filter(
    (c) =>
      (!region || c.region === region) &&
      (!q ||
        plain(
          `${c.name} ${c.currency} ${c.currencyName} ${searchAliases[c.id]}`,
        ).includes(plain(q))) &&
      (!flow || c.availability.some((a) => a.flowId === flow)) &&
      (!methodType ||
        countryMethods(c.id).some((m) => m.category === methodType)),
  );
  const compareHref =
    "/markets/compare?codes=" +
    countries
      .filter((c) => compare.includes(c.id))
      .map((c) => c.iso2)
      .sort()
      .join(",");
  return (
    <>
      <section className="directory-hero paper">
        <Portraits
          markets={filtered.map((c) => c.id as MarketId)}
          className="directory-print"
          fallback={filtered.map((c) => (
            <FlatPortrait
              key={c.id}
              market={c.id as MarketId}
              pitch={26}
            />
          ))}
          compose={(w, h) =>
            w > h * 1.1
              ? {
                  area: [0, 50 + w * 0.126, w, h * 1.03],
                  fade: [-60, 1, 112 + w * 0.126, 26],
                  gap: Math.max(4.4, h / 130),
                }
              : {
                  area: [0, h * 0.42, w * 0.97, h * 0.98],
                  fade: [-60, 1, h * 0.46, h * 0.03],
                  gap: 4.4,
                }
          }
        />
        <div className="wrap">
          <Headline text={page.h1} />
          <p className="lead">{page.summary}</p>
        </div>
      </section>
      <section className="paper market-results">
        <div className="wrap">
          <Manta slot="market" className="market-manta" />
          <div className="market-filters">
            <label htmlFor="market-search" className="market-search">
              Search country or currency
              <span className="search-field">
                <SearchIcon />
                <input
                  id="market-search"
                  value={q}
                  maxLength={80}
                  placeholder="Ghana, GHS, Peru…"
                  onChange={(e) => {
                    setQ(e.target.value);
                    changeFilter("q", e.target.value);
                  }}
                />
                {q && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => {
                      setQ("");
                      changeFilter("q", "");
                    }}
                  >
                    <Close />
                  </button>
                )}
              </span>
            </label>
            <fieldset>
              <legend>Region</legend>
              <div className="filter-toggles">
                {[
                  { id: "", label: "All" },
                  ...regions.map((r) => ({ id: r.id, label: r.label })),
                ].map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    aria-pressed={region === r.id}
                    onClick={() => {
                      setRegion(r.id);
                      changeFilter("region", r.id);
                    }}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend>Flow</legend>
              <div className="filter-toggles">
                {[{ id: "", title: "All" }, ...products].map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={flow === p.id}
                    onClick={() => {
                      setFlow(p.id);
                      changeFilter("flow", p.id);
                    }}
                  >
                    {p.title}
                  </button>
                ))}
              </div>
            </fieldset>
            <label className="method-filter" htmlFor="method-type">
              Method type
              <select
                id="method-type"
                value={methodType}
                onChange={(e) => {
                  setMethodType(e.target.value);
                  changeFilter("methodType", e.target.value);
                }}
              >
                <option value="">All method types</option>
                {methodTypes.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="results-top">
            <p role="status">
              {filtered.length} {filtered.length === 1 ? "market" : "markets"}{" "}
              shown
            </p>
            <button className="text-button" type="button" onClick={reset}>
              Clear filters
            </button>
            <p className="small muted">
              Local method context is shown separately from merchant
              availability. No route is live yet.
            </p>
          </div>
          {invalid && (
            <div className="inline-notice" role="status">
              Some filters weren’t recognised. Valid choices are shown.{" "}
              <button className="text-button" type="button" onClick={reset}>
                Reset filters
              </button>
            </div>
          )}
          {filtered.length ? (
            <ul className="country-table">
              {filtered.map((c) => {
                const added = brief.marketIds.includes(c.id);
                const signal = () =>
                  signalCompanion({ type: "market_selected", countryId: c.id });
                return (
                  <li
                    className="country-row"
                    key={c.id}
                    data-market-id={c.id}
                    onPointerEnter={signal}
                    onFocusCapture={signal}
                  >
                    <label className="compare-checkbox">
                      <input
                        type="checkbox"
                        aria-label={`Compare ${c.name}`}
                        checked={compare.includes(c.id)}
                        onChange={() => toggleCompare(c.id)}
                      />
                      <span aria-hidden="true">Compare</span>
                    </label>
                    <Link href={`/markets/${c.id}`} className="country-name">
                      <strong>{c.name}</strong>
                      <span>{c.currency}</span>
                    </Link>
                    <p className="country-status">
                      {marketStageLabel(c.stage)}
                      <span className="muted">
                        {countryMethods(c.id)
                          .map((m) => m.name)
                          .join(", ")}
                      </span>
                    </p>
                    <button
                      className="text-button"
                      type="button"
                      aria-pressed={added}
                      onClick={() => toggleMarket(c.id)}
                    >
                      {added ? "Added" : "Add to brief"}
                      <span className="sr-only">: {c.name}</span>
                      <SelectionMark selected={added} />
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="empty-state">
              <h2>No markets match these filters.</h2>
              <p>Clear a filter or tell us about another market.</p>
              <button className="button" type="button" onClick={reset}>
                Show all markets
              </button>
              <Link href="/contact" className="link-line">
                Tell us about another market
              </Link>
            </div>
          )}
          <div className="compare-toolbar" data-active={compare.length > 0}>
            <p>
              <strong>
                {compare.length} {compare.length === 1 ? "market" : "markets"}{" "}
                selected
              </strong>{" "}
              <span className="muted">of up to 3</span>
            </p>
            <p className="error-text" role="status">
              {message}
            </p>
            {compare.length ? (
              <Link className="button" href={compareHref}>
                Compare setup
              </Link>
            ) : (
              <p className="muted">Select countries to compare the details.</p>
            )}
          </div>
        </div>
      </section>
      <section className="section dark comparison-preview">
        <div className="wrap">
          <div className="comparison-heading">
            <h2>Different markets. One considered brief.</h2>
            <p className="muted">
              Local methods shown as market context. Merchant availability is
              confirmed separately.
            </p>
          </div>
          <ComparisonMatrix
            ids={compare.length > 0 ? compare : ["ghana", "peru"]}
          />
        </div>
      </section>
      {preset && (
        <section className="section paper">
          <div className="wrap">
            <dl className="terms">
              {page.sections.map((s) => (
                <div key={s.heading}>
                  <dt>{s.heading}</dt>
                  <dd>{s.body}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      )}
    </>
  );
}

const criteria: { label: string; value: (id: string) => string }[] = [
  {
    label: "Currency",
    value: (id) => {
      const c = countries.find((c) => c.id === id)!;
      return `${c.currencyName} (${c.currency})`;
    },
  },
  {
    label: "Stage",
    value: (id) => marketStageLabel(countries.find((c) => c.id === id)!.stage),
  },
  {
    label: "Local method context",
    value: (id) =>
      countryMethods(id)
        .map((m) => m.name)
        .join(", "),
  },
  {
    label: "Payment scenario",
    value: () => "Pay-ins, payouts and settlement to discuss.",
  },
  {
    label: "Settlement conditions",
    value: () =>
      "Local currency to your verified bank account. Timing and reporting to agree.",
  },
  { label: "Setup to confirm", value: () => "Scope to confirm" },
  { label: "Availability reviewed", value: () => "Not yet verified" },
];

export function ComparisonMatrix({ ids }: { ids: string[] }) {
  const selected = countries.filter((c) => ids.includes(c.id));
  return (
    <>
      <table className="comparison-table">
        <caption className="sr-only">
          Comparison of market operating context. Method names do not confirm
          service availability.
        </caption>
        <thead>
          <tr>
            <td />
            {selected.map((c) => (
              <th key={c.id} scope="col">
                <Link href={`/markets/${c.id}`}>{c.name}</Link>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {criteria.map((criterion) => (
            <tr key={criterion.label}>
              <th scope="row">{criterion.label}</th>
              {selected.map((c) => (
                <td key={c.id}>{criterion.value(c.id)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="comparison-mobile">
        {criteria.map((criterion) => (
          <section key={criterion.label}>
            <h3>{criterion.label}</h3>
            <dl>
              {selected.map((c) => (
                <div key={c.id}>
                  <dt>{c.name}</dt>
                  <dd>{criterion.value(c.id)}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </>
  );
}

export function ComparePage({ codes }: { codes: string }) {
  const { brief, update, announce } = useBrief();
  const parsed = codes.toUpperCase().split(",").filter(Boolean);
  const selected = countries.filter((c) => parsed.includes(c.iso2)).slice(0, 3);
  const invalid =
    parsed.length > 3 ||
    parsed.some((code) => !countries.some((c) => c.iso2 === code));
  return (
    <section className="compare-page dark">
      <div className="wrap">
        <Headline text="Compare the setup. Keep the context." />
        <p className="lead muted">
          Compare up to three countries by operating context. Unknown
          availability stays visible.
        </p>
        {invalid && (
          <p className="inline-notice">
            Some country codes were not recognised or exceeded the three-market
            limit. Valid choices are shown.
          </p>
        )}
        {selected.length ? (
          <>
            <h2 className="sr-only">Selected markets</h2>
            <ComparisonMatrix ids={selected.map((c) => c.id)} />
            <div className="actions">
              <button
                className="button"
                type="button"
                onClick={() => {
                  update({
                    marketIds: [
                      ...new Set([
                        ...brief.marketIds,
                        ...selected.map((c) => c.id),
                      ]),
                    ],
                  });
                  announce("Selected countries added to your brief.");
                }}
              >
                Add selection to your brief
              </button>
              <Link href="/contact" className="link-line">
                Review brief
              </Link>
              <Link href="/markets" className="link-line">
                Change markets
              </Link>
            </div>
          </>
        ) : (
          <div className="empty-state">
            <h2>Choose your markets.</h2>
            <p>Select up to three countries from the market directory.</p>
            <Link className="button" href="/markets">
              Explore markets
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
