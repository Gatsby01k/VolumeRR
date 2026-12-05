# Foundation alignment

Source: **VolumeRail Master Foundation v1.2.0** (research cut-off 26 October 2026). Its verdict is *conditionally ready for isolated P0 engineering; real-money production NO-GO*. No processor contract, licence, paid demand or live route exists yet, so the website must not claim more than that.

This change brings the site's markets, copy and enquiry contract in line with the foundation. It adds no availability claim: every availability record stays `unverified`.

## Decisions applied

| Foundation decision | Website change |
|---|---|
| ADR01: VolumeRail sells its own merchant service; a named, licensed local processor executes payments and holds merchant funds; the merchant keeps a direct claim; VolumeRail never advances principal. This is a target arrangement, not an available programme. | `/trust` "Who does what", "How funds move", "What is confirmed"; `/company` summary; provider profile on `/partners`. The copy says the arrangement is being established and no route is live. |
| First corridor candidate: Ghana · GHS · MTN Mobile Money · locally licensed operator, through an approved processor structure. | Ghana is listed first with the stage *First corridor in diligence*. The Ghana method is named *MTN Mobile Money*. Africa is the first region. |
| Peru is the first expansion candidate, conditional on registration, PEN settlement and paid demand. | Peru carries the stage *Expansion candidate*. |
| Tanzania is a backup research candidate, not a failover route for Ghana. | New `/markets/tanzania` page with the stage *Research candidate*. |
| India: no-go for online money-game payments (S68–S69); other verticals not assessed. | Removed from the catalogue. `/markets/india` is a reserved route (404). |
| Kenya: deferred until gambling-payment approval, merchant and sponsor scope are verified (S59, S113). | Removed from the catalogue. `/markets/kenya` is a reserved route (404). |
| No Asian market is selected. | `/markets/asia` is reserved. Asia is hidden from navigation, filters, the home market focus and the footer. |
| First version is local fiat only; FX, cards, cash and stablecoin settlement are disabled. | The enquiry form no longer offers a stablecoin preference or asset/network fields, and the schema rejects them. Settlement copy says local currency to the verified bank account. `/trust` lists what is not offered at launch. |
| Payouts need merchant-owned confirmed funding at the processor, never expected collections. | FAQ on `/payments/payouts`; "Withdrawals are funded first" on `/industries/igaming`; Ghana setup question. |
| High-risk eligibility distinctions: local licence for the exact product and geography; an offshore licence alone is not local permission; prohibited or disguised activity is refused. | `/industries/igaming` sections "Who we can work with" and "What we will not process". |
| An accepted request is not financial finality; an unknown outcome keeps its reservation; an unresolved payment is never resent through another route. | "Unknown" state in the developer events example; "Unknown outcomes" section in the payment lifecycle guide. |
| No global coverage claims. | Market directory note "No route is live yet"; `/company` copy. |

## Guards

- `content/market-scope.json` records each listed market with its stage and source IDs, and each market that is not listed with its decision (no-go, deferred, later) and sources.
- `scripts/validate-content.ts` fails when `content/markets.json` diverges from the listed stages, when a not-listed market appears in the catalogue or has a non-reserved route, or when a stage has no label or note.
- `tests/domain.test.ts` checks that excluded markets are refused by enquiry validation and dropped from saved briefs, and that stablecoin settlement is refused and dropped.
- `tests/e2e/flows.spec.ts` was updated for the new market set, including a check that `/markets/india`, `/markets/kenya` and `/markets/asia` return 404.

## Unchanged on purpose

- `OperatingEntity.operatingModel` stays `unverified`. The selected model is *infrastructure with partners*, but the processor contract (DEP01) is an open BLOCKER, so the copy describes it as the arrangement being established.
- `docs/blueprint/*` are the original written specifications and still mention India and Kenya. This document records the deviation instead of rewriting them.
- The enquiry `schemaVersion` stays `1.0`. The contract was narrowed (stablecoin removed), and the preview has never accepted public submissions.
- The copy of reserved routes (`asia`, `india`, `kenya`) is kept so a future decision can reuse it. Their owner gates name the foundation decision that hides them.

## Still needed before publication

- Owner approval of the new wording on `/trust`, `/company` and `/industries/igaming` (their owner gates remain).
- Name the processor and its licence before any availability claim (DEP01).
- Legal review of the eligibility wording for each jurisdiction (DEP02).

## Reconsidering a market

Record a new foundation decision, move the market from `notListed` to `listed` in `content/market-scope.json`, add its market and method records, set its route to `core`, and update the tests. The validator enforces the first three steps.
