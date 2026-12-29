import type { PageCopy } from "@/lib/content";
import { Exchange } from "../parts/exchange";
import { Band, BandHead, Ending, Questions, Scene, Tiles } from "../scene";

export const docs = [
  {
    path: "/developers/integration-guide",
    name: "Integration guide",
    summary: "The six pieces you will build, in order.",
  },
  {
    path: "/developers/payment-lifecycle",
    name: "Payment lifecycle",
    summary: "Every state, and which one may follow.",
  },
  {
    path: "/developers/webhooks",
    name: "Webhooks",
    summary: "Signed, repeated and sometimes out of order.",
  },
  {
    path: "/developers/reconciliation",
    name: "Reconciliation",
    summary: "Your orders, the statement and the bank.",
  },
];

export function DevelopersPage({ page }: { page: PageCopy }) {
  return (
    <>
      <Scene
        surface="dark"
        still="braces"
        title={page.h1}
        lead={page.summary}
        cta={page.primaryCta}
      />
      <Band surface="paper" id="try">
        <BandHead title="One request. Five outcomes.">
          <p>
            Your server sends the same call every time. What comes back depends
            on people, phones and networks. Choose what happens.
          </p>
        </BandHead>
        <Exchange />
      </Band>
      <Band surface="lime">
        <BandHead title="Five rules for your code." />
        <Tiles
          tiles={[
            {
              title: "One reference per payment",
              text: "Create it on your side, before the call. It also protects you when the same call goes out twice.",
            },
            {
              title: "Accepted is not paid",
              text: "The first answer only says that the request is on its way. Release nothing yet.",
            },
            {
              title: "Every message may repeat",
              text: "Remember which events you have seen, and make the second one harmless.",
            },
            {
              title: "Unknown is a normal state",
              text: "Give it a place on your screens. It is not an exception to catch and forget.",
            },
            {
              title: "Money is text",
              text: "Send “150.00”, not 150. Computers round numbers, and people notice.",
            },
          ]}
        />
      </Band>
      <Band surface="dark">
        <BandHead title="Read it in this order." />
        <Tiles
          wide
          tiles={docs.map((doc) => ({
            title: doc.name,
            text: doc.summary,
            href: doc.path,
          }))}
        />
      </Band>
      <Questions
        items={[
          {
            question: "Is there a sandbox?",
            answer:
              "Not a public one yet. The simulations on this site follow the same rules as the design, but they run in your browser and never leave it.",
          },
          {
            question: "Where is the API reference?",
            answer:
              "It will be published together with a version number, once the first processor’s contract is signed. Until then the field names here are examples and may change.",
          },
          {
            question: "Do we have to change our checkout?",
            answer:
              "Only by a little: a button, a phone number and a screen that says the request is waiting on the customer’s phone.",
          },
        ]}
      />
      <Ending
        title="Bring your hardest case."
        text="Tell us about the payment your present setup cannot explain."
        cta={{
          label: "Ask about the integration",
          href: "/contact",
          about: "integration",
        }}
      />
    </>
  );
}
