import { Answers } from "./answers";
import { Arrival } from "./arrival";
import { Cinema } from "./cinema";
import { Custody } from "./custody";
import { Film } from "./film";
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
      <Cinema>
        <Stage>
          <Hero />
          <Inside />
          <Film />
          <Silence />
          <Places />
          <Flows />
          <Custody />
          <Fit />
          <Answers />
          <Arrival />
        </Stage>
      </Cinema>
    </VisitProvider>
  );
}
