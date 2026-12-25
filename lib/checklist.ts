/** What a processor is likely to ask for, in the order it is easiest to find. */
export const checklist = [
  {
    title: "The company",
    items: [
      "Registration documents",
      "Everybody who owns or controls it, with proof of identity",
      "A bank account in the company’s name, in the local currency",
    ],
  },
  {
    title: "The permission",
    items: [
      "The licence or registration for the country, where your activity needs one",
      "The products and websites it covers",
      "Terms, refunds and complaints pages that are already online",
    ],
  },
  {
    title: "The money",
    items: [
      "What a usual payment looks like, and what a large one does",
      "How many a month, in and out",
      "Where the money for payouts will come from",
      "Who your customers are and how you check their age and identity",
    ],
  },
  {
    title: "The system",
    items: [
      "A reference of your own for every order",
      "A server that can receive notifications",
      "The person who builds it, and the one who runs it",
    ],
  },
  {
    title: "The people",
    items: [
      "Who prepares payouts, and who approves them",
      "Who answers when something breaks at night",
      "Who signs off the month",
    ],
  },
];
export const checklistSize = checklist.reduce(
  (total, group) => total + group.items.length,
  0,
);
