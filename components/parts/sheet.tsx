type Value = string | number | boolean | string[];

/** The words that decide what the other side may do. */
const deciding = ["status", "send_again", "release_goods"];

/** One message between two systems, read as names and values. */
export function Sheet({ body }: { body: Record<string, Value> }) {
  return (
    <dl className="sheet">
      {Object.entries(body).map(([name, value]) => (
        <div key={name} data-strong={deciding.includes(name)}>
          <dt>{name}</dt>
          <dd>
            <span>{[value].flat().join(", ")}</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}
