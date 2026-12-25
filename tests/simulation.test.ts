import assert from "node:assert/strict";
import test from "node:test";
import {
  after,
  amountText,
  history,
  lengthOf,
  moneyText,
  newPayment,
  newPayout,
  overpaid,
  readStatement,
  sendAgain,
  tills,
  type Choice,
  type SimMarket,
} from "../lib/simulation";

const markets = Object.keys(tills) as SimMarket[];
const choices: Choice[] = ["approve", "decline", "silence"];

test("money appears on the statement only after the payment is confirmed", () => {
  for (const market of markets)
    for (const choice of choices) {
      const payment = newPayment(market);
      let confirmed = false,
        position = payment.opening;
      for (const step of after(payment, choice)) {
        if (step.state === "confirmed") confirmed = true;
        if (step.line?.amount) {
          assert.ok(confirmed, `${market} ${choice}: money before proof`);
          position += step.line.amount;
        }
        if (step.line) assert.equal(step.line.position, position);
      }
      assert.equal(confirmed, choice === "approve");
    }
});

test("no answer is shown as unknown, and only the statement closes it", () => {
  for (const market of markets) {
    const steps = after(newPayment(market), "silence");
    const states = steps.map((step) => step.state);
    assert.ok(states.includes("unknown"));
    assert.ok(!states.includes("declined"));
    const last = steps[steps.length - 1];
    assert.equal(last.state, "closed_unpaid");
    assert.match(last.event?.text ?? "", /statement/);
    // While it is unknown, nothing is sent and no position changes.
    for (const step of steps)
      if (step.state === "unknown") assert.equal(step.line, undefined);
  }
});

test("before the customer answers, nothing says paid", () => {
  const steps = history(newPayment("ghana"), null, 60);
  assert.ok(steps.every((step) => step.state === "asked" && !step.line));
  assert.match(steps[1].event?.text ?? "", /Not paid yet/);
});

test("steps come in order and every one is reached", () => {
  for (const market of markets)
    for (const choice of choices) {
      const payment = newPayment(market);
      const times = after(payment, choice).map((step) => step.at);
      assert.deepEqual(
        times,
        [...times].sort((a, b) => a - b),
      );
      assert.equal(
        history(payment, choice, lengthOf(payment, choice)).length,
        times.length + 2,
      );
    }
});

test("an unknown payout is held once and never sent twice", () => {
  let state = newPayout();
  for (let press = 1; press <= 3; press++) {
    state = sendAgain(state);
    assert.equal(state.rail.sends, 1);
    assert.equal(state.rail.refusals, press);
    assert.equal(state.rail.held, state.amount);
    assert.equal(overpaid(state, state.rail), 0);
    assert.equal(state.retry.sends, press + 1);
    assert.equal(overpaid(state, state.retry), press * state.amount);
  }
  for (const desk of [state.rail, state.retry])
    assert.equal(desk.available + desk.left, state.opening);
  const done = readStatement(state);
  assert.equal(done.rail.held, 0);
  assert.equal(done.rail.available, state.opening - state.amount);
  assert.equal(overpaid(done, done.rail), 0);
  // Once it is resolved, pressing again changes nothing.
  assert.deepEqual(sendAgain(done), done);
});

test("the blind retry cannot spend more than there is", () => {
  let state = newPayout();
  for (let press = 0; press < 12; press++) state = sendAgain(state);
  assert.ok(state.retry.available >= 0);
  assert.ok(state.retry.left <= state.opening);
});

test("amounts are written without rounding", () => {
  assert.equal(amountText(0), "0.00");
  assert.equal(amountText(7), "0.07");
  assert.equal(amountText(2500000), "25,000.00");
  assert.equal(amountText(-263000), "−2,630.00");
  assert.equal(amountText(15000, true), "+150.00");
  assert.equal(moneyText("GHS", 15000), "GHS 150.00");
});
