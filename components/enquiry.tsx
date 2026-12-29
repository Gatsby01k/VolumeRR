"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type {
  BriefContext,
  WebsiteEnquiryPayload,
  FieldError,
} from "@/contracts/content-model";
import { briefSheetHref } from "@/lib/domain/brief-sheet";
import { countries, products, industries, globalCopy } from "@/lib/registry";
import { BriefCard } from "./parts/brief-card";
import { BriefSummary } from "./brief-summary";
import { Manta, useBrief } from "./providers";
import { Still } from "./still";

type Config = {
  enabled: boolean;
  privacyVersion: string;
  privacyContact: string;
};
type Business = {
  company: string;
  email: string;
  name: string;
  website: string;
  amount: string;
  currency: string;
  requirements: string;
  partnerType: string;
  supportReference: string;
  otherMarkets: string;
  faxNumber: string;
};
const blankBusiness: Business = {
  company: "",
  email: "",
  name: "",
  website: "",
  amount: "",
  currency: "USD",
  requirements: "",
  partnerType: "",
  supportReference: "",
  otherMarkets: "",
  faxNumber: "",
};
const purposes = [
  { id: "merchant", label: "Taking or sending payments" },
  { id: "partner", label: "A partnership" },
  { id: "technical", label: "The integration" },
  { id: "support", label: "A message I sent before" },
];
const partnerTypes = [
  { id: "payment_provider", label: "We process payments" },
  { id: "commercial", label: "We bring merchants" },
  { id: "technical", label: "We build technology" },
  { id: "other", label: "Something else" },
];
const flowTexts: Record<string, string> = {
  pay_in: "Customers pay us",
  payout: "We pay people",
  settlement: "Money reaches our bank",
};
/** What the step asks, in the words of the person who asks it. */
const questions: Record<number, Partial<Record<string, string>>> = {
  0: {
    merchant: "Where are your customers?",
    partner: "What could we do together?",
    technical: "Where will it run?",
  },
  1: { merchant: "What do you need?" },
  2: { merchant: "Who do we answer?", support: "Which message was it?" },
  3: { merchant: "Is this right?" },
};

export function EnquiryWizard({
  config,
  title,
  lead,
  initialPurpose,
}: {
  config: Config;
  title: string;
  lead: string;
  initialPurpose?: string;
}) {
  const { initialized, brief, update, clear, announce, signalCompanion } =
    useBrief();
  // Until messages can be sent, nothing personal is asked: the steps end with
  // a brief to keep. Nobody can have sent a message before, either.
  const closed = !config.enabled;
  const [step, setStep] = useState(
    initialPurpose === "support" && !closed ? 2 : 0,
  );
  const [business, setBusiness] = useState<Business>(blankBusiness);
  const [errors, setErrors] = useState<FieldError[]>([]);
  const [privacy, setPrivacy] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const [status, setStatus] = useState<
    "idle" | "submitting" | "uncertain" | "unavailable" | "limited" | "conflict"
  >("idle");
  const [retryAt, setRetryAt] = useState(0);
  const [now, setNow] = useState(Date.now());
  const formHeading = useRef<HTMLHeadingElement>(null);
  const errorSummary = useRef<HTMLDivElement>(null);
  const key = useRef("");
  const payloadRef = useRef<WebsiteEnquiryPayload | null>(null);
  const submitting = useRef(false);
  const controller = useRef<AbortController | null>(null);
  const router = useRouter();
  const frozen = status === "submitting" || status === "uncertain";
  const offered = purposes.filter((p) => !closed || p.id !== "support");
  const sequence = (
    brief.purpose === "support"
      ? [2, 3]
      : brief.purpose === "partner" || brief.purpose === "technical"
        ? [0, 2, 3]
        : [0, 1, 2, 3]
  ).filter((s) => !closed || s !== 2);
  const steps = [
    brief.purpose === "partner" ? "Partnership" : globalCopy.form.steps[0],
    ...globalCopy.form.steps.slice(1, 3),
    closed ? globalCopy.brief.title : globalCopy.form.steps[3],
  ];
  useEffect(() => {
    if (!initialized) return;
    if (closed && [initialPurpose, brief.purpose].includes("support"))
      update({ purpose: "merchant" });
    else if (purposes.some((p) => p.id === initialPurpose))
      update({ purpose: initialPurpose as BriefContext["purpose"] });
    // Later the visitor chooses, not the address.
  }, [initialPurpose, initialized, update, closed]);
  useEffect(() => {
    key.current = crypto.randomUUID();
    return () => controller.current?.abort();
  }, []);
  useEffect(() => {
    if (errors.length) errorSummary.current?.focus();
  }, [errors]);
  useEffect(() => {
    if (status !== "limited") return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [status]);
  const field = (name: keyof Business, value: string) =>
    setBusiness((b) => ({ ...b, [name]: value }));
  const changeStep = (next: number) => {
    setErrors([]);
    setStatus("idle");
    setStep(next);
    requestAnimationFrame(() => formHeading.current?.focus());
  };
  const fail = (field: string, message: string): FieldError => ({
    field,
    message,
    code: "required",
  });
  const validate = (current: number) => {
    const found: FieldError[] = [];
    if (current === 0) {
      if (
        brief.purpose === "merchant" &&
        !brief.marketIds.length &&
        !brief.marketExploring &&
        !business.otherMarkets.trim()
      )
        found.push(
          fail(
            "marketIds",
            closed
              ? globalCopy.form.marketErrorClosed
              : globalCopy.form.marketError,
          ),
        );
      if (
        business.otherMarkets.trim() &&
        (business.otherMarkets
          .split(",")
          .some((m) => m.trim().length < 2 || m.trim().length > 80) ||
          business.otherMarkets.split(",").length > 3)
      )
        found.push(
          fail(
            "otherMarkets",
            "Name up to three countries, with commas between them.",
          ),
        );
      if (brief.purpose === "partner" && !business.partnerType)
        found.push(fail("partnerType", globalCopy.form.partnerTypeError));
    }
    if (current === 1 && !brief.flowIds.length && !brief.flowExploring)
      found.push(fail("flowIds", globalCopy.form.flowError));
    if (current === 2) {
      if (!business.company.trim())
        found.push(fail("company", globalCopy.form.companyError));
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(business.email.trim()))
        found.push(fail("email", globalCopy.form.emailError));
      if (business.website.trim()) {
        try {
          const url = new URL(business.website.trim());
          if (!["http:", "https:"].includes(url.protocol)) throw new Error();
        } catch {
          found.push(fail("website", globalCopy.form.websiteError));
        }
      }
      if (
        business.amount &&
        (!Number.isFinite(Number(business.amount)) ||
          Number(business.amount) < 0 ||
          Number(business.amount) > 1e15)
      )
        found.push(fail("amount", globalCopy.form.volumeError));
    }
    if (current === 3 && !privacy)
      found.push(fail("privacyAcknowledged", globalCopy.form.privacyError));
    return found;
  };
  const next = () => {
    const found = validate(step);
    if (found.length) {
      setErrors(found);
      // The summary takes the focus and says it; a toast would only repeat it.
      signalCompanion({ type: "validation_failed" });
      return;
    }
    const following = sequence[sequence.indexOf(step) + 1];
    changeStep(following);
    if (closed && following === 3) signalCompanion({ type: "brief_updated" });
  };
  const errorFor = (name: string) =>
    errors.find((e) => e.field === name)?.message;
  const invalidProps = (name: string) => ({
    "aria-invalid": !!errorFor(name),
    "aria-describedby": errorFor(name) ? `${name}-error` : undefined,
  });
  const inlineError = (name: string) =>
    errorFor(name) ? (
      <span className="field-error" id={`${name}-error`}>
        {errorFor(name)}
      </span>
    ) : null;
  const send = async () => {
    if (submitting.current || !config.enabled || Date.now() < retryAt) return;
    if (!payloadRef.current) {
      const found = [...sequence.flatMap(validate)];
      if (found.length) {
        setErrors(found);
        return;
      }
      const optional: Partial<WebsiteEnquiryPayload> = {};
      for (const name of [
        "name",
        "website",
        "requirements",
        "supportReference",
      ] as const)
        if (business[name].trim()) optional[name] = business[name].trim();
      if (business.amount !== "") {
        optional.expectedMonthlyAmount = Number(business.amount);
        optional.expectedMonthlyCurrency = business.currency;
      }
      if (brief.purpose === "partner")
        optional.partnerType =
          business.partnerType as WebsiteEnquiryPayload["partnerType"];
      if (brief.industryId) optional.industryId = brief.industryId;
      if (brief.settlementPreference)
        optional.settlementPreference = brief.settlementPreference;
      payloadRef.current = {
        schemaVersion: "1.0",
        requestIdempotencyKey: key.current,
        purpose: brief.purpose,
        company: business.company.trim(),
        email: business.email.trim(),
        marketIds: brief.marketIds,
        flowIds: brief.flowIds,
        otherMarkets: business.otherMarkets
          .split(",")
          .map((v) => v.trim())
          .filter(Boolean),
        marketExploring: brief.marketExploring,
        flowExploring: brief.flowExploring,
        sourceRoute: brief.sourceRoute,
        privacyAcknowledged: true,
        privacyNoticeVersion: config.privacyVersion,
        marketingConsent: marketing,
        locale: "en",
        ...optional,
      };
    }
    submitting.current = true;
    setStatus("submitting");
    setErrors([]);
    controller.current = new AbortController();
    const timeout = setTimeout(() => controller.current?.abort(), 12000);
    try {
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...payloadRef.current,
          faxNumber: business.faxNumber,
        }),
        signal: controller.current.signal,
      });
      const data = await res.json();
      if (
        res.status === 202 &&
        data.kind === "accepted" &&
        typeof data.receiptId === "string"
      ) {
        clear();
        setBusiness(blankBusiness);
        payloadRef.current = null;
        announce(globalCopy.form.acceptedTitle);
        router.push("/contact/confirmation");
        return;
      }
      if (res.status === 422) {
        payloadRef.current = null;
        setStatus("idle");
        setErrors(
          data.fieldErrors || [fail("form", globalCopy.form.errorTitle)],
        );
      } else if (res.status === 409) {
        setStatus("conflict");
      } else if (res.status === 429) {
        payloadRef.current = null;
        setStatus("limited");
        setRetryAt(Date.now() + (Number(data.retryAfterSeconds) || 60) * 1000);
        setNow(Date.now());
      } else {
        setStatus("unavailable");
        payloadRef.current = null;
      }
    } catch {
      setStatus("uncertain");
      signalCompanion({ type: "validation_failed" });
    } finally {
      clearTimeout(timeout);
      submitting.current = false;
    }
  };
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (step === 3) void send();
    else next();
  };

  const position = sequence.indexOf(step);
  const question =
    closed && step === 3
      ? globalCopy.form.closedReady
      : (questions[step][brief.purpose] ?? questions[step].merchant);
  // The sheet takes up catalogue choices only, never what somebody typed.
  const onSheet = brief.marketIds.length + brief.flowIds.length > 0;
  const errorStep = (name: string) =>
    ["marketIds", "otherMarkets", "partnerType"].includes(name)
      ? 0
      : name === "flowIds"
        ? 1
        : name === "privacyAcknowledged"
          ? 3
          : 2;
  const toggle = <T extends string>(list: T[], id: T, on: boolean) =>
    on ? [...list, id] : list.filter((item) => item !== id);
  return (
    <section className="contact paper">
      <div className="contact-main">
        <header>
          <h1>{title}</h1>
          <p className="lead">{closed ? globalCopy.form.closedLead : lead}</p>
        </header>
        <ol
          className="form-progress"
          aria-label="Steps"
          style={
            {
              "--n": sequence.length,
              "--at": position,
            } as React.CSSProperties
          }
        >
          {sequence.map((s, i) => (
            <li key={s} aria-current={step === s ? "step" : undefined}>
              <button
                type="button"
                disabled={frozen || position < i}
                onClick={() => changeStep(s)}
              >
                {steps[s]}
              </button>
            </li>
          ))}
        </ol>
        <form onSubmit={handleSubmit} noValidate>
          <h2 ref={formHeading} tabIndex={-1}>
            {question}
          </h2>
          {errors.length > 0 && (
            <div
              className="error-summary"
              ref={errorSummary}
              tabIndex={-1}
              role="alert"
            >
              <h3>{globalCopy.form.errorTitle}</h3>
              <ul>
                {errors.map((error, i) => (
                  <li key={`${error.field}-${i}`}>
                    <a
                      href={`#${error.field}`}
                      onClick={(event) => {
                        event.preventDefault();
                        setStep(errorStep(error.field));
                        setTimeout(
                          () => document.getElementById(error.field)?.focus(),
                          0,
                        );
                      }}
                    >
                      {error.message}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <fieldset disabled={frozen} className="form-body">
            {step !== 3 && step !== 1 && (
              <fieldset className="purpose-select">
                <legend>{globalCopy.form.purpose}</legend>
                <div className="purpose-options">
                  {offered.map((p) => (
                    <button
                      type="button"
                      key={p.id}
                      aria-pressed={brief.purpose === p.id}
                      onClick={() => {
                        update({ purpose: p.id as BriefContext["purpose"] });
                        setStep(p.id === "support" ? 2 : 0);
                        setErrors([]);
                      }}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </fieldset>
            )}
            {step === 0 && (
              <>
                {brief.purpose === "partner" && (
                  <fieldset
                    id="partnerType"
                    tabIndex={-1}
                    className="form-choice-group"
                    {...invalidProps("partnerType")}
                  >
                    <legend>What do you do?</legend>
                    {partnerTypes.map((p) => (
                      <label className="checkline" key={p.id}>
                        <input
                          type="radio"
                          name="partnerType"
                          value={p.id}
                          checked={business.partnerType === p.id}
                          onChange={(e) => field("partnerType", e.target.value)}
                        />
                        {p.label}
                      </label>
                    ))}
                    {inlineError("partnerType")}
                  </fieldset>
                )}
                <fieldset
                  id="marketIds"
                  className="picks"
                  tabIndex={-1}
                  {...invalidProps("marketIds")}
                >
                  <legend
                    className={brief.purpose === "merchant" ? "sr-only" : ""}
                  >
                    {brief.purpose === "merchant"
                      ? "Countries"
                      : "Country (optional)"}
                  </legend>
                  {countries.map((c) => (
                    <label className="pick" key={c.id} data-market-id={c.id}>
                      <Still file={`${c.id}-s`} width="480" height="420" />
                      <input
                        type="checkbox"
                        checked={brief.marketIds.includes(c.id)}
                        onChange={(e) =>
                          update({
                            marketIds: toggle(
                              brief.marketIds,
                              c.id,
                              e.target.checked,
                            ),
                          })
                        }
                      />
                      <strong>{c.name}</strong>
                      <span>{c.currencyName}</span>
                    </label>
                  ))}
                </fieldset>
                {inlineError("marketIds")}
                <label className="checkline">
                  <input
                    type="checkbox"
                    checked={brief.marketExploring}
                    onChange={(e) =>
                      update({ marketExploring: e.target.checked })
                    }
                  />
                  Not sure yet
                </label>
                {!closed && (
                  <label className="field-label" htmlFor="otherMarkets">
                    Another country <span className="muted">(optional)</span>
                    <input
                      id="otherMarkets"
                      value={business.otherMarkets}
                      maxLength={244}
                      onChange={(e) => field("otherMarkets", e.target.value)}
                      placeholder="Up to three, with commas"
                      {...invalidProps("otherMarkets")}
                    />
                    {inlineError("otherMarkets")}
                  </label>
                )}
                {brief.purpose === "technical" && (
                  <fieldset className="form-choice-group">
                    <legend>
                      Which part? <span className="muted">(optional)</span>
                    </legend>
                    {products.map((p) => (
                      <label className="checkline" key={p.id}>
                        <input
                          type="checkbox"
                          checked={brief.flowIds.includes(p.id)}
                          onChange={(e) =>
                            update({
                              flowIds: toggle(
                                brief.flowIds,
                                p.id,
                                e.target.checked,
                              ),
                            })
                          }
                        />
                        {p.title}
                      </label>
                    ))}
                  </fieldset>
                )}
              </>
            )}
            {step === 1 && (
              <>
                <fieldset
                  id="flowIds"
                  className="picks"
                  tabIndex={-1}
                  {...invalidProps("flowIds")}
                >
                  <legend className="sr-only">Payments</legend>
                  {products.map((p) => (
                    <label className="pick is-flow" key={p.id}>
                      <Still file={`${p.id}-s`} width="480" height="420" />
                      <input
                        type="checkbox"
                        checked={brief.flowIds.includes(p.id)}
                        onChange={(e) =>
                          update({
                            flowIds: toggle(
                              brief.flowIds,
                              p.id,
                              e.target.checked,
                            ),
                          })
                        }
                      />
                      <strong>{p.title}</strong>
                      <span>{flowTexts[p.id]}</span>
                    </label>
                  ))}
                </fieldset>
                {inlineError("flowIds")}
                <label className="checkline">
                  <input
                    type="checkbox"
                    checked={brief.flowExploring}
                    onChange={(e) =>
                      update({ flowExploring: e.target.checked })
                    }
                  />
                  Not sure yet
                </label>
                <label className="field-label" htmlFor="settlementPreference">
                  Where should your money arrive?{" "}
                  <span className="muted">(optional)</span>
                  <select
                    id="settlementPreference"
                    value={brief.settlementPreference || "not_sure"}
                    onChange={(e) =>
                      update({
                        settlementPreference: e.target
                          .value as BriefContext["settlementPreference"],
                      })
                    }
                  >
                    <option value="not_sure">We have to talk about it</option>
                    <option value="bank">
                      At our bank account in that country
                    </option>
                    <option value="other">Somewhere else</option>
                  </select>
                  <span className="small muted">
                    At launch money is settled in the local currency only. We do
                    not exchange currencies or pay out in stablecoins.
                  </span>
                </label>
              </>
            )}
            {step === 2 && (
              <>
                <div className="field-pairs">
                  {(["company", "email", "name", "website"] as const).map(
                    (name) => (
                      <label className="field-label" htmlFor={name} key={name}>
                        {globalCopy.form[name].replace(" (optional)", "")}
                        {["name", "website"].includes(name) && (
                          <span className="muted"> (optional)</span>
                        )}
                        <input
                          id={name}
                          name={name}
                          type={
                            name === "email"
                              ? "email"
                              : name === "website"
                                ? "url"
                                : "text"
                          }
                          autoComplete={
                            {
                              company: "organization",
                              email: "email",
                              name: "name",
                              website: "url",
                            }[name]
                          }
                          required={["company", "email"].includes(name)}
                          maxLength={
                            name === "email"
                              ? 254
                              : name === "website"
                                ? 2048
                                : 120
                          }
                          value={business[name]}
                          onChange={(e) => field(name, e.target.value)}
                          {...invalidProps(name)}
                        />
                        {inlineError(name)}
                      </label>
                    ),
                  )}
                  {brief.purpose === "support" ? (
                    <label className="field-label" htmlFor="supportReference">
                      Your reference <span className="muted">(optional)</span>
                      <input
                        id="supportReference"
                        maxLength={100}
                        value={business.supportReference}
                        onChange={(e) =>
                          field("supportReference", e.target.value)
                        }
                      />
                    </label>
                  ) : (
                    <>
                      <label className="field-label" htmlFor="industryId">
                        Kind of business{" "}
                        <span className="muted">(optional)</span>
                        <select
                          id="industryId"
                          value={brief.industryId || ""}
                          onChange={(e) =>
                            update({ industryId: e.target.value || undefined })
                          }
                        >
                          <option value="">Something else</option>
                          {industries.map((i) => (
                            <option value={i.id} key={i.id}>
                              {i.title}
                            </option>
                          ))}
                        </select>
                      </label>
                      <div className="volume-fields">
                        <label className="field-label" htmlFor="amount">
                          Volume a month{" "}
                          <span className="muted">(optional)</span>
                          <input
                            id="amount"
                            type="number"
                            min="0"
                            max="1000000000000000"
                            step="any"
                            inputMode="decimal"
                            value={business.amount}
                            onChange={(e) => field("amount", e.target.value)}
                            placeholder="A rough guess"
                            {...invalidProps("amount")}
                          />
                          {inlineError("amount")}
                        </label>
                        <label className="field-label" htmlFor="currency">
                          Currency
                          <select
                            id="currency"
                            value={business.currency}
                            onChange={(e) => field("currency", e.target.value)}
                          >
                            {["USD", "EUR", "GBP", "GHS", "PEN", "TZS"].map(
                              (c) => (
                                <option key={c}>{c}</option>
                              ),
                            )}
                          </select>
                        </label>
                      </div>
                    </>
                  )}
                </div>
                <label className="field-label" htmlFor="requirements">
                  {brief.purpose === "technical"
                    ? "Your question"
                    : brief.purpose === "support"
                      ? "What is it about?"
                      : "Anything else?"}{" "}
                  <span className="muted">(optional)</span>
                  <textarea
                    id="requirements"
                    maxLength={3000}
                    rows={4}
                    value={business.requirements}
                    onChange={(e) => field("requirements", e.target.value)}
                    placeholder="Your licence, your dates, your worries"
                  />
                </label>
                <p className="small muted">{globalCopy.form.safeInput}</p>
                <div className="honeypot" aria-hidden="true">
                  <label>
                    Leave this blank
                    <input
                      name="faxNumber"
                      tabIndex={-1}
                      autoComplete="off"
                      value={business.faxNumber}
                      onChange={(e) => field("faxNumber", e.target.value)}
                    />
                  </label>
                </div>
              </>
            )}
            {step === 3 && (
              <>
                <dl className="pairs review-details">
                  {[
                    {
                      label: "It is about",
                      value: purposes.find((p) => p.id === brief.purpose)
                        ?.label,
                      step: brief.purpose === "support" ? 2 : 0,
                    },
                    ...(closed && brief.purpose === "partner"
                      ? [
                          {
                            label: "What you do",
                            value: partnerTypes.find(
                              (p) => p.id === business.partnerType,
                            )?.label,
                            step: 0,
                          },
                        ]
                      : []),
                    {
                      label: "Country",
                      value:
                        [
                          ...brief.marketIds.map(
                            (id) => countries.find((c) => c.id === id)?.name,
                          ),
                          business.otherMarkets,
                          brief.marketExploring ? "not sure yet" : "",
                        ]
                          .filter(Boolean)
                          .join(", ") || "Not named",
                      step: 0,
                    },
                    {
                      label: "Payments",
                      value:
                        brief.flowIds
                          .map((id) => products.find((p) => p.id === id)?.title)
                          .join(", ") || "Not sure yet",
                      step: brief.purpose === "merchant" ? 1 : 0,
                    },
                    ...(closed
                      ? []
                      : [
                          {
                            label: "Company",
                            value: business.company,
                            step: 2,
                          },
                          { label: "Email", value: business.email, step: 2 },
                          {
                            label: "Anything else",
                            value: business.requirements || "Nothing",
                            step: 2,
                          },
                        ]),
                  ].map((row) => (
                    <div key={row.label}>
                      <dt>{row.label}</dt>
                      <dd>
                        {row.value}
                        <button
                          className="text-button small"
                          type="button"
                          aria-label={`Change ${row.label.toLowerCase()}`}
                          onClick={() => changeStep(row.step)}
                        >
                          Change
                        </button>
                      </dd>
                    </div>
                  ))}
                </dl>
                {closed ? (
                  <div className="inline-notice">
                    <strong>{globalCopy.form.closedTitle}</strong>
                    <p>{globalCopy.form.closedBody}</p>
                  </div>
                ) : (
                  <>
                    <label className="checkline">
                      <input
                        id="privacyAcknowledged"
                        type="checkbox"
                        checked={privacy}
                        onChange={(e) => setPrivacy(e.target.checked)}
                        {...invalidProps("privacyAcknowledged")}
                      />
                      <span>
                        I have read the{" "}
                        <Link href="/legal/privacy" target="_blank">
                          Privacy Notice
                        </Link>
                        .
                      </span>
                    </label>
                    {inlineError("privacyAcknowledged")}
                    <label className="checkline">
                      <input
                        type="checkbox"
                        checked={marketing}
                        onChange={(e) => setMarketing(e.target.checked)}
                      />
                      {globalCopy.form.marketing}
                    </label>
                  </>
                )}
              </>
            )}
          </fieldset>
          {status === "uncertain" && (
            <div className="error-summary" role="alert">
              <h3>{globalCopy.form.uncertainTitle}</h3>
              <p>{globalCopy.form.uncertainBody}</p>
              <button
                type="button"
                className="button"
                onClick={() => void send()}
              >
                Check again
              </button>
            </div>
          )}
          {status === "unavailable" && (
            <div className="error-summary" role="alert">
              {globalCopy.form.unavailable}
            </div>
          )}
          {status === "limited" && (
            <div className="error-summary" role="alert">
              Please wait {Math.max(0, Math.ceil((retryAt - now) / 1000))}{" "}
              seconds and try again. Everything you typed is still here.
            </div>
          )}
          {status === "conflict" && (
            <div className="error-summary" role="alert">
              <h3>This message was changed after it was sent.</h3>
              <p>
                To be sure that nothing gets mixed up, send it as a new message.
              </p>
              <button
                type="button"
                className="button"
                onClick={() => {
                  key.current = crypto.randomUUID();
                  payloadRef.current = null;
                  setStatus("idle");
                }}
              >
                Make it a new message
              </button>
            </div>
          )}
          <div className="form-actions">
            {position > 0 ? (
              <button
                type="button"
                className="text-button"
                disabled={frozen}
                onClick={() => changeStep(sequence[position - 1])}
              >
                {globalCopy.actions.back}
              </button>
            ) : (
              !closed && (
                <Link className="link-line" href="/contact/basic">
                  All questions on one page
                </Link>
              )
            )}
            {closed && step === 3 ? (
              onSheet ? (
                <Link
                  className="button"
                  href={briefSheetHref(brief)}
                  target="_blank"
                  rel="noopener"
                >
                  Open the sheet
                  <span className="sr-only"> to print, in a new tab</span>
                </Link>
              ) : (
                <Link className="button" href="/markets">
                  Look at the markets
                </Link>
              )
            ) : null}
            {!(closed && step === 3) &&
              status !== "uncertain" &&
              status !== "conflict" && (
                <button
                  className="button"
                  type="submit"
                  disabled={
                    frozen ||
                    (step === 3 && status === "limited" && now < retryAt)
                  }
                >
                  {status === "submitting"
                    ? globalCopy.actions.sending
                    : step === 3
                      ? globalCopy.actions.send
                      : globalCopy.actions.next}
                </button>
              )}
          </div>
          <noscript>
            <p>
              This form needs JavaScript.{" "}
              <a href="/contact/basic">The one-page form works without it.</a>
            </p>
          </noscript>
        </form>
      </div>
      <aside className="contact-side dark" aria-labelledby="side-brief">
        <div>
          <Manta className="brief-manta" slot="form" />
          <h2 id="side-brief">{globalCopy.brief.title}</h2>
          <BriefCard />
          <BriefSummary
            onEdit={(s) => {
              if (!frozen) changeStep(brief.purpose === "support" ? 2 : s);
            }}
          />
          <p className="small muted">
            {closed
              ? globalCopy.form.closedKept
              : "What you type about yourself stays in this form. It is not saved in your browser."}
          </p>
        </div>
      </aside>
    </section>
  );
}
