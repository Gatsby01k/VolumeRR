import { Answers } from "./answers";
import { Arrival } from "./arrival";
import { Custody } from "./custody";
import { Fit } from "./fit";
import { Flows } from "./flows";
import { Hero } from "./hero";
import { Inside } from "./inside";
import { Places } from "./places";
import { Silence } from "./silence";
import { Stage } from "./stage";
import { VisitProvider } from "./visit";

export function HomePage() {
  return (
    <VisitProvider>
      <Stage>
        <Hero />
        <Inside />
        <Silence />
        <Places />
        <Flows />
        <Custody />
        <Fit />
        <Answers />
        <Arrival />
      </Stage>
    </VisitProvider>
  );
}
