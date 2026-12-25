import assert from "node:assert/strict";
import test from "node:test";
import { exchange, situations } from "../lib/exchange";

test("every situation begins with the same call and an honest first answer", () => {
  assert.deepEqual(
    Object.keys(exchange),
    situations.map((item) => item.id),
  );
  for (const messages of Object.values(exchange)) {
    assert.equal(messages[0].title, "POST /payments");
    assert.equal(messages[1].title, "202 Accepted");
    assert.equal(JSON.parse(messages[1].body).release_goods, false);
  }
});

test("goods are released only after a confirmed payment", () => {
  for (const messages of Object.values(exchange))
    for (const message of messages) {
      const body = JSON.parse(message.body);
      if (body.release_goods) assert.equal(body.status, "paid");
      if (body.status === "unknown") assert.equal(body.send_again, false);
      if (body.amount) assert.equal(typeof body.amount, "string");
    }
});

test("messages stay in order and versions only grow", () => {
  for (const messages of Object.values(exchange)) {
    const times = messages.map((message) => message.at);
    assert.deepEqual(times, [...times].sort());
    const versions = messages
      .filter((message) => message.from === "us")
      .map((message) => JSON.parse(message.body).version);
    assert.deepEqual(
      versions,
      [...versions].sort((a, b) => a - b),
    );
  }
});
