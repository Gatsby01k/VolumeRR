import { words, type Spoken } from "@/lib/language";
import { checkedText, dateText, factSources } from "@/lib/market-facts";
import { Band } from "../scene";

/** The small number behind a figure. It leads to the document. */
export function Cite({
  of,
  among,
  locale = "en",
}: {
  of: string | string[];
  among: string[];
  locale?: Spoken;
}) {
  const ids = Array.isArray(of) ? of : [of];
  return (
    <span className="cite">
      {/* Glued to the last word, so that it never starts a line. */}
      {"\u00a0"}
      {ids.map((id) => {
        const n = among.indexOf(id) + 1;
        return (
          <a
            href={`#source-${n}`}
            key={id}
            aria-label={`${words[locale].source} ${n}`}
          >
            {n}
          </a>
        );
      })}
    </span>
  );
}

/** Where the figures of a page come from, and when we looked. */
export function Sources({
  ids,
  locale = "en",
}: {
  ids: string[];
  locale?: Spoken;
}) {
  const say = words[locale];
  return (
    <Band surface="paper" className="sources" id="sources">
      <div className="band-split" data-many={ids.length > 14}>
        <div>
          <h2>{say.check}</h2>
          <p className="lead">{say.opened(checkedText(ids, locale))}</p>
        </div>
        <ol>
          {ids.map((id, i) => {
            const source = factSources[id];
            const { publisher, title, where } =
              (locale === "es" && source.es) || source;
            return (
              <li key={id} id={`source-${i + 1}`}>
                <a href={source.url} rel="noopener external" target="_blank">
                  {title}
                </a>
                <span>
                  {[
                    publisher,
                    !where?.startsWith("Whole") && where,
                    source.published
                      ? dateText(source.published, locale)
                      : say.undated,
                    say.foreign[source.language],
                    source.company && say.itself,
                  ]
                    .filter(Boolean)
                    .join(", ")}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
    </Band>
  );
}
