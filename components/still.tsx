type Props = Omit<React.ComponentProps<"img">, "src" | "srcSet"> & {
  /** Name of a file in public/stills, without its ending. */
  file: string;
  /** Exports of the same picture for srcset: file and width in pixels. */
  set?: [file: string, width: number][];
  /** Another file for some screens: media query and file. */
  when?: [media: string, file: string][];
};

const TYPES = ["avif", "webp"] as const;

/**
 * A rendered picture. Every file exists twice: AVIF at a fifth of the weight,
 * and WebP for older browsers (`node scripts/light-pictures.mjs`). Inside a
 * <picture> React does not fetch it for every linked page.
 */
export function Still({ file, set, when = [], sizes, alt, ...rest }: Props) {
  const list = (type: string) =>
    set
      ? set.map(([name, w]) => `/stills/${name}.${type} ${w}w`).join(", ")
      : `/stills/${file}.${type}`;
  return (
    <picture>
      {TYPES.map((type) => [
        ...when.map(([media, name]) => (
          <source
            key={type + media}
            type={`image/${type}`}
            media={media}
            srcSet={`/stills/${name}.${type}`}
          />
        )),
        type === "avif" && (
          <source
            key={type}
            type="image/avif"
            srcSet={list(type)}
            sizes={sizes}
          />
        ),
      ])}
      <img
        {...rest}
        src={`/stills/${file}.webp`}
        srcSet={set && list("webp")}
        sizes={sizes}
        alt={alt ?? ""}
      />
    </picture>
  );
}
