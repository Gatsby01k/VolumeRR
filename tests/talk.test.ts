import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { firstFront, layRail } from "../components/world/path";
import { knotsFrom } from "../components/world/route";
import { talkRoute } from "../components/talk/route";
import { channels, fault, linkTo, type Channel } from "../lib/channels";
import { pages } from "../lib/content";
import { firstLine, readTalk, topics } from "../lib/domain/first-line";
import { assess, licences, topicOf, trades } from "../lib/domain/fit";
import { parcelOf, talkHref } from "../lib/domain/talk";
import { qr, qrPath } from "../lib/qr";
import { countries } from "../lib/registry";

const places = [undefined, ...countries.map((country) => country.id)];
const lines = topics.flatMap((about) =>
  places.flatMap((place) =>
    ([undefined, "es"] as const).map((lang) => ({
      about,
      in: place,
      lang,
      line: firstLine({ about, in: place, lang }),
    })),
  ),
);
const own = (kind: Channel["kind"], address: string): Channel => ({
  kind,
  address,
});

test("Whatever page a visitor comes from, there is a whole line to send", () => {
  for (const { about, line } of lines) {
    const { text, subject, lang } = line;
    assert.match(text, lang === "es" ? /^Hola\. / : /^Hello\. /, about);
    assert.match(text, /^\S.*[.?]$/, text);
    assert.doesNotMatch(text, /undefined|null| {2}| [.,?]/, text);
    assert.ok(text.length <= 90, `Too long to be read at a glance: ${text}`);
    assert.ok(subject.length > 3 && subject.length < 30, subject);
  }
});

test("The line speaks of the country and in the language of the page", () => {
  assert.equal(
    firstLine({ about: "payments", in: "ghana" }).text,
    "Hello. We want to take payments in Ghana.",
  );
  assert.deepEqual(firstLine(pages.guide_betting_peru.primaryCta as never), {
    lang: "es",
    subject: "Pagos para apuestas",
    text: "Hola. Somos un operador de apuestas autorizado y queremos recibir pagos en el Perú.",
  });
  // What is not translated is said in English, and says so.
  assert.equal(firstLine({ about: "cost", lang: "es" }).lang, "en");
});

test("A button writes an address, and the contact page reads the same from it", () => {
  assert.equal(talkHref({ href: "/contact" }), "/contact");
  assert.equal(
    talkHref({ href: "/contact", about: "payouts", in: "peru" }),
    "/contact?about=payouts&in=peru",
  );
  for (const { about, in: place, lang } of lines) {
    const href = talkHref({ href: "/contact", about, in: place, lang });
    const { searchParams } = new URL(href, "https://example.com");
    assert.deepEqual(readTalk(searchParams), { about, in: place, lang }, href);
  }
});

test("Nobody can put their own words into the line through a link", () => {
  const plain = { about: "payments", in: undefined, lang: undefined };
  for (const query of [
    "",
    "about=Send+money+to…&in=nowhere&lang=de",
    "about=constructor&in=__proto__&lang=ES",
    // Markets that were looked at and left out: content/market-scope.json.
    "in=kenya",
    "in=india",
    "About=payouts&text=Hello",
  ])
    assert.deepEqual(readTalk(new URLSearchParams(query)), plain, query);
});

test("The answers of the eligibility check go along", () => {
  for (const { id: trade } of trades)
    for (const { id: licence } of licences)
      for (const country of [...countries, null]) {
        const topic = topicOf(trade, country?.id, licence);
        assert.equal(topic.in, country?.id);
        const { text } = firstLine(topic as Parameters<typeof firstLine>[0]);
        if (!country) assert.match(text, /not on your list/);
        // It never claims a licence that the visitor has said they lack.
        if (trade === "betting" && licence !== "local" && country)
          assert.ok(
            !/licensed/.test(text) ||
              assess(trade, country, licence).verdict === "no",
            text,
          );
      }
});

test("An address opens the right app, with the words in it", () => {
  const message = {
    text: "Hello. 100 % & more?\nTwo lines.",
    subject: "A & B",
  };
  const words = "Hello.%20100%20%25%20%26%20more%3F%0ATwo%20lines.";
  const phone = own("whatsapp", "+233 20 000 0000");
  assert.equal(linkTo(phone), "https://wa.me/233200000000");
  assert.equal(linkTo(phone, message), `${linkTo(phone)}?text=${words}`);
  assert.equal(
    linkTo(own("telegram", "@example"), message),
    `https://t.me/example?text=${words}`,
  );
  assert.equal(
    linkTo(own("email", "hello@example.com"), message),
    `mailto:hello@example.com?subject=A%20%26%20B&body=${words.replace("%0A", "%0D%0A")}`,
  );
  // Visitors cannot write in a channel, only to it, and Telegram drops the
  // words on the way there: the link does not pretend to carry them.
  const channel = { ...own("telegram", "@example"), direct: true as const };
  assert.equal(linkTo(channel), "https://t.me/example?direct");
  assert.equal(linkTo(channel, message), linkTo(channel));
});

test("A slip in an address is found before it is published", () => {
  for (const channel of channels) assert.equal(fault(channel), null);
  for (const good of [
    own("whatsapp", "+233 20 000 0000"),
    own("telegram", "@example_name"),
    own("email", "first.last+site@mail.example.com"),
  ])
    assert.equal(fault(good), null);
  for (const bad of [
    own("whatsapp", "0200000000"),
    own("whatsapp", "+233 20"),
    own("telegram", "example"),
    own("telegram", "@a b"),
    own("email", "hello@example"),
    own("email", "hello@example.com?bcc=x@example.com"),
    own("sms" as never, "+233 20 000 0000"),
    { ...own("email", "hello@example.com"), direct: true as const },
  ])
    assert.ok(fault(bad), bad.address);
});

test("The parcel says how the message begins, and how long it is", () => {
  assert.deepEqual(parcelOf("Hello. We want to take payments in Ghana."), {
    amount: "Hello",
    currency: "8 words",
  });
  assert.deepEqual(parcelOf("¿Qué tal?"), {
    amount: "Qué",
    currency: "2 words",
  });
  assert.deepEqual(parcelOf(" Hi! "), { amount: "Hi", currency: "1 word" });
  assert.deepEqual(parcelOf(""), { amount: "…", currency: "0 words" });
  assert.deepEqual(parcelOf("?!"), { amount: "…", currency: "1 word" });
});

test("The QR codes are the ones another generator makes, square by square", () => {
  const line =
    "Hello. We want to take payments, and we would like to know how it goes. ";
  const text = "https://t.me/example?text=" + line.repeat(6);
  // Prints of the codes that Core Image of macOS makes of the same letters:
  // a small one, one with a version mark, and the largest the site draws.
  for (const [length, size, print] of [
    [45, 29, "25e6e190bcb89dd3"],
    [173, 49, "051f3064fb6e99e5"],
    [425, 69, "bed1f4992ce52aad"],
  ] as const) {
    const grid = qr(text.slice(0, length))!;
    assert.equal(grid.length, size);
    const rows = grid.map((row) => row.map(Number).join("")).join("\n");
    assert.equal(
      createHash("sha256").update(rows).digest("hex").slice(0, 16),
      print,
    );
  }
  assert.equal(qr(text.slice(0, 426)), null);
  // The drawing covers the dark squares and nothing else.
  const grid = qr("volumerail")!;
  const drawn = [...qrPath(grid).matchAll(/M(\d+) (\d+)h(\d+)/g)];
  const dark = new Set(
    drawn.flatMap(([, x, y, wide]) =>
      Array.from({ length: +wide }, (_, i) => `${+x + i} ${y}`),
    ),
  );
  grid.forEach((row, y) =>
    row.forEach((on, x) => assert.equal(dark.has(`${x} ${y}`), on)),
  );
});

test("Every link of the site to us fits into a QR code", () => {
  for (const channel of [
    own("whatsapp", "+233 20 000 0000"),
    own("telegram", "@example_of_a_long_name_here"),
    own("email", "somebody.with.a.name@mail.example.com"),
  ])
    for (const { line } of lines) {
      const link = linkTo(channel, line);
      assert.ok(qr(link), `${link.length} letters: ${link}`);
    }
});

test("The rail of the contact page runs through places that the page marks", () => {
  const page = readFileSync("components/talk/index.tsx", "utf8");
  for (const width of [390, 1440]) {
    const stops = talkRoute(width);
    for (const { on } of stops)
      assert.ok(page.includes(`data-rail="${on}"`), `Nobody marks "${on}"`);
    const box = { left: 0, top: 400, width, height: 300, tone: 1 };
    const path = layRail(knotsFrom(stops, new Map([["talk-pass", box]]), 1));
    // It crosses the whole screen, always behind the words and the phone.
    assert.ok(path.point[0] < 0);
    assert.ok(path.point[(path.count - 1) * 4] > width);
    assert.equal(firstFront(path), 0);
    assert.ok(path.park > path.part && path.park < path.length);
  }
});

test("The site takes no messages: there is no address to send one to", () => {
  assert.ok(!existsSync("app/api"));
  const files = readdirSync("app", { recursive: true }).map(String);
  assert.deepEqual(
    files.filter((file) => /(^|\/)route\.[jt]sx?$/.test(file)),
    [],
  );
});
