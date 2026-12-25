/** Two sentences, two weights: volume first, then the quiet part. */
export function Headline({
  text,
  as: Tag = "h1",
  className = "",
}: {
  text: string;
  as?: "h1" | "h2";
  className?: string;
}) {
  const [first, ...rest] = text.split(/(?<=[.?!])\s+/);
  return (
    <Tag className={`headline ${className}`}>
      <span>{first}</span>
      {rest.length > 0 && (
        <>
          {" "}
          <span className="thin">{rest.join(" ")}</span>
        </>
      )}
    </Tag>
  );
}
