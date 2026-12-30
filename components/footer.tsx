import Link from "next/link";
import { countries, routes } from "@/lib/content";
import navigation from "@/content/navigation.json";
import { LocalTime } from "./local-time";
import { PreferencesButtons } from "./preferences";
import { WideWordmark } from "./wide-wordmark";

/** Accra, Lima, Dar es Salaam: the last part of the time zone's name. */
export const cityOf = (zone: string) =>
  zone.split("/").pop()!.replaceAll("_", " ");

export function Footer() {
  return (
    <footer className="site-footer dark" lang="en">
      <div className="wrap">
        <ul className="footer-clocks">
          {countries.map((country) => (
            <li key={country.id}>
              <Link href={`/markets/${country.id}`}>
                <LocalTime zone={country.timeZone} />
                <span>
                  {cityOf(country.timeZone)}
                  <small>{country.name}</small>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <div className="footer-columns">
          {navigation.footerGroups.map((group) => (
            <div key={group.label}>
              <h2>{group.label}</h2>
              <ul>
                {group.items.map((path) => (
                  <li key={path}>
                    <Link href={path}>
                      {routes.find((route) => route.path === path)?.title ??
                        path}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} VolumeRail</span>
          <span>No route is live yet. We say so when one is.</span>
          <div className="footer-settings">
            <PreferencesButtons />
          </div>
        </div>
      </div>
      <WideWordmark />
    </footer>
  );
}
