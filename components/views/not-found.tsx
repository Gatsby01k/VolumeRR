import Link from "next/link";
import { pages } from "@/lib/content";
import { Manta } from "../providers";
import { WideStill } from "../scene";

const ways = [
  { href: "/", label: "Home" },
  { href: "/payments", label: "Payments" },
  { href: "/markets", label: "Markets" },
  { href: "/resources", label: "Guides" },
];

export function NotFoundPage() {
  const page = pages.not_found;
  return (
    <section className="scene lost dark" data-has-still="true">
      <div className="wrap">
        <h1>{page.h1}</h1>
        <p className="lead">{page.summary}</p>
        <nav aria-label="Ways back">
          {ways.map((way) => (
            <Link className="chip" href={way.href} key={way.href}>
              {way.label}
            </Link>
          ))}
        </nav>
      </div>
      <Manta className="lost-manta" slot="lost" showcase />
      <WideStill name="end" />
    </section>
  );
}
