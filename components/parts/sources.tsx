import { checkedOn, dateText, factSources } from "@/lib/market-facts";
import { Band } from "../scene";

/** The small number behind a figure. It leads to the document. */
export function Cite({
  of,
  among,
}: {
  of: string | string[];
  among: string[];
}) {
  const ids = Array.isArray(of) ? of : [of];
  return (
    <span className="cite">
      {/* Glued to the last word, so that it never starts a line. */}
      {"\u00a0"}
      {ids.map((id) => {
        const n = among.indexOf(id) + 1;
        return (
          <a href={`#source-${n}`} key={id} aria-label={`Source ${n}`}>
            {n}
          </a>
        );
      })}
    </span>
  );
}

/** Where the figures of a page come from, and when we looked. */
export function Sources({ ids }: { ids: string[] }) {
  return (
    <Band surface="paper" className="sources" id="sources">
      <div className="band-split" data-many={ids.length > 14}>
        <div>
          <h2>Check us.</h2>
          <p className="lead">
            We opened every document on {dateText(checkedOn)}. Rules and limits
            change, so look at the original before you rely on a figure.
          </p>
        </div>
        <ol>
          {ids.map((id, i) => {
            const source = factSources[id];
            return (
              <li key={id} id={`source-${i + 1}`}>
                <a href={source.url} rel="noopener external" target="_blank">
                  {source.title}
                </a>
                <span>
                  {[
                    source.publisher,
                    !source.where.startsWith("Whole") && source.where,
                    source.published
                      ? dateText(source.published)
                      : "no date on the page",
                    source.language !== "English" && `in ${source.language}`,
                    source.company && "a company about itself",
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
