import assert from "node:assert/strict";
import test from "node:test";
import {
  assess,
  gates,
  licences,
  papers,
  papersInShort,
  trades,
} from "../lib/domain/fit";
import { countries } from "../lib/registry";

const places = [...countries, null];
const every = trades.flatMap((trade) =>
  licences.flatMap((licence) =>
    places.map((place) => ({
      trade: trade.id,
      licence: licence.id,
      place,
      fit: assess(trade.id, place, licence.id),
    })),
  ),
);

test("every combination has an answer", () => {
  for (const { fit } of every) {
    assert.ok(fit.title.length > 5);
    assert.ok(fit.text.length > 40);
  }
});

test("betting is never invited without a local licence", () => {
  for (const { trade, licence, fit } of every)
    if (trade === "betting" && licence !== "local")
      assert.notEqual(fit.verdict, "talk");
});

test("an offshore licence is not taken for a local one", () => {
  for (const place of countries)
    assert.equal(assess("betting", place, "offshore").verdict, "no");
});

test("only the first corridor leads to a yes, and never as a live route", () => {
  for (const { place, fit } of every)
    if (fit.verdict === "talk") {
      assert.equal(place?.stage, "first_corridor");
      assert.match(fit.text, /No route is live yet|needs its own check/);
    }
});

test("a gate holds back everything except a yes", () => {
  for (const { trade, place, licence, fit } of every) {
    assert.equal(fit.held === null, fit.verdict === "talk");
    if (!place) assert.equal(fit.held, "country");
    if (place && trade === "betting" && licence !== "local")
      assert.equal(fit.held, "licence");
    if (fit.held)
      assert.ok(gates.some((gate) => gate.name.toLowerCase() === fit.held));
  }
});

test("the card names the same papers as the page", () => {
  assert.equal(papersInShort.length, papers.length);
  for (const line of papersInShort) assert.ok(line.length <= 24, line);
});
