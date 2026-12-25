import { countries, marketStageLabel } from "@/lib/content";
import { CTA } from "../common";
import { FlatPortrait } from "../flat-portrait";
import { reliefs, type MarketId } from "../gl/relief";
import { Brief } from "./brief";
import { Lift } from "./lift";
import { Payment } from "./payment";
import { Products } from "./products";
import { Roles } from "./roles";

export function HomePage() {
  return (
    <>
      <Lift
        markets={countries.map((country) => ({
          id: country.id as MarketId,
          name: country.name,
          currency: country.currency,
          stage: marketStageLabel(country.stage),
          zone: country.timeZone,
          city: reliefs[country.id as MarketId].cityName,
        }))}
        note="No route is live yet. Each one opens after its licensed local processor, permissions and merchant eligibility are confirmed."
        portrait={<FlatPortrait market="ghana" />}
      />
      <Payment />
      <Roles />
      <Products />
      <Brief />
      <CTA />
    </>
  );
}
