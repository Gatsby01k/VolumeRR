import assert from "node:assert/strict";
import test from "node:test";
import {
  deskEntries,
  deskPosition,
  deskStates,
  deskTotal,
  settled,
  statementLines,
  stillOpen,
} from "../lib/desk";
import { pages } from "../lib/content";
import { amountText } from "../lib/simulation";

test("the preview of the position adds up", () => {
  const part = Object.fromEntries(deskPosition.map((p) => [p.id, p.amount]));
  assert.equal(part.available, 1842000);
  assert.equal(part.reserved, 164000);
  assert.equal(part.transit, 600000);
  assert.equal(part.apart, 32000);
  assert.equal(deskTotal, 2638000);
});

test("an unknown payout keeps its money set aside and asks nobody to resend", () => {
  const unknown = deskEntries.filter((entry) => entry.state === "unknown");
  assert.ok(unknown.length > 0);
  for (const entry of unknown) {
    assert.equal(entry.place, "reserved");
    assert.equal(entry.needsYou, false);
    assert.match(entry.next, /Do not send it again/);
  }
  for (const entry of deskEntries) assert.ok(deskStates[entry.state]);
});

test("the settlement equals its lines, and a partial receipt stays open", () => {
  assert.equal(
    statementLines.reduce((total, line) => total + line.amount, 0),
    settled,
  );
  assert.equal(settled, 3766760);
  assert.equal(stillOpen(3000000), 766760);
  assert.equal(stillOpen(settled), 0);
});

test("the guide to reconciliation shows the same settlement to the last pesewa", () => {
  const table = pages.guide_match.sections.find((part) => part.table)!.table!;
  const received = 3000000;
  assert.deepEqual(
    table.rows.map((row) => row[1]),
    [
      ...statementLines.map((line) => amountText(line.amount)),
      amountText(settled),
      amountText(received),
      amountText(stillOpen(received)),
    ],
  );
});
