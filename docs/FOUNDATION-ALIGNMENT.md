# Foundation alignment

Source: **VolumeRail Master Foundation v1.2.0** (research cut-off 26 October 2026). Its verdict is *conditionally ready for isolated P0 engineering; real-money production NO-GO*. No processor contract, licence, paid demand or live route exists yet, so the website must not claim more than that.

This change brings the site's markets, copy and enquiry contract in line with the foundation. It adds no availability claim: every availability record stays `unverified`. Updated on 25 December 2026 for the current pages.

## Decisions applied

| Foundation decision | Website change |
|---|---|
| ADR01: VolumeRail sells its own merchant service; a named, licensed local processor executes payments and holds merchant funds; the merchant keeps a direct claim; VolumeRail never advances principal. This is a target arrangement, not an available programme. | Home "We run the signals. A licensed processor carries the money."; `/trust` "Ten jobs, one owner each", "What is not finished"; `/company` "What we do" and "What we leave to others"; provider profile on `/partners`. The copy says the arrangement is being established and no route is live. |
| First corridor candidate: Ghana · GHS · MTN Mobile Money · locally licensed operator, through an approved processor structure. | Ghana is listed first with the stage *First corridor in diligence*, worded for visitors as "First market, in preparation". The Ghana method is named *MTN Mobile Money*. |
| Peru is the first expansion candidate, conditional on registration, PEN settlement and paid demand. | Peru carries the stage *Expansion candidate*, worded as "Next candidate". |
| Tanzania is a backup research candidate, not a failover route for Ghana. | `/markets/tanzania` carries the stage *Research candidate*, worded as "Being studied". The market page answers "Can one market stand in for another?" with no. |
| India: no-go for online money-game payments (S68–S69); other verticals not assessed. | Removed from the catalogue. `/markets/india` is a reserved route (404). |
| Kenya: deferred until gambling-payment approval, merchant and sponsor scope are verified (S59, S113). | Removed from the catalogue. `/markets/kenya` is a reserved route (404). |
| No Asian market is selected. | `/markets/asia` is reserved. The region pages for Africa and Latin America had one or two countries each and now lead to `/markets`, which shows all three. |
| First version is local fiat only; FX, cards, cash and stablecoin settlement are disabled. | The enquiry form no longer offers a stablecoin preference or asset/network fields, and the schema rejects them. Settlement copy says local currency to the verified bank account. `/trust` lists what is "Not offered at launch". |
| Payouts need merchant-owned confirmed funding at the processor, never expected collections. | Home "How are payouts funded?"; the payouts tool refuses an amount that is not covered; "Money out, after the win" on `/industries/igaming`; the question on every country page. |
| High-risk eligibility distinctions: local licence for the exact product and geography; an offshore licence alone is not local permission; prohibited or disguised activity is refused. | The eligibility check on the home page and `/industries` (`lib/domain/fit.ts`) says no to an offshore licence alone, to no licence and to countries outside the list; `/industries/igaming` "Have this ready" and "We refuse". |
| An accepted request is not financial finality; an unknown outcome keeps its reservation; an unresolved payment is never resent through another route. | Home "No answer is not a no": an unanswered payout stays held and is not sent again; `/payments/when-it-goes-wrong`; the unknown outcome in the developer examples and the payment lifecycle. |
| No global coverage claims. | "No route is live yet" on the market page, in the first home answer and in the footer. |
| A fact about a market needs a source, a scope and a date. | `content/market-facts.json`: 53 documents, each with publisher, page and date, and the day it was opened. Country pages and the guides about Ghana and Peru cite them by number and say what could not be confirmed. |
| Private: economics, candidate partners, the state of the kernel. | Not on the site. `/resources/what-a-payment-costs` explains the kinds of charges and calculates with the visitor's figures only. |

## Guards

- `content/market-scope.json` records each listed market with its stage and source IDs, and each market that is not listed with its decision (no-go, deferred, later) and sources.
- `scripts/validate-content.ts` fails when `content/markets.json` diverges from the listed stages, when a not-listed market appears in the catalogue or has a non-reserved route, or when a stage has no label or note.
- The same script fails when a figure on a country page cites a document that is not in `content/market-facts.json`, or one published after the day of the check.
- `tests/fit.test.ts` checks every combination of answers in the eligibility check.
- `tests/domain.test.ts` checks that excluded markets are refused by enquiry validation and dropped from saved briefs, and that stablecoin settlement is refused and dropped.
- `tests/e2e/flows.spec.ts` checks the published markets, including that `/markets/india`, `/markets/kenya` and `/markets/asia` return 404.

## Unchanged on purpose

- `OperatingEntity.operatingModel` stays `unverified`. The selected model is *infrastructure with partners*, but the processor contract (DEP01) is an open BLOCKER, so the copy describes it as the arrangement being established.
- `docs/blueprint/*` are the original written specifications and still mention India and Kenya. This document records the deviation instead of rewriting them.
- The enquiry `schemaVersion` stays `1.0`. The contract was narrowed (stablecoin removed), and the preview has never accepted public submissions.
- The copy of reserved routes (`asia`, `india`, `kenya`) is kept so a future decision can reuse it. Their owner gates name the foundation decision that hides them.

## Still needed before publication

- Owner approval of the new wording on `/trust`, `/company`, `/industries/igaming` and in the eligibility check (their owner gates remain). Until then these pages stay out of search even when the site is opened: `npm run validate` refuses a route that is `published` and still has an owner gate.
- A second look at the market facts before each release: limits, fees and rules change, and every page shows the day they were checked.
- Name the processor and its licence before any availability claim (DEP01).
- Legal review of the eligibility wording for each jurisdiction (DEP02).

## Reconsidering a market

Record a new foundation decision, move the market from `notListed` to `listed` in `content/market-scope.json`, add its market and method records, set its route to `core`, and update the tests. The validator enforces the first three steps.
