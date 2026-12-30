import Link from "next/link";
import type { CtaContext } from "@/contracts/content-model";
import { talkHref } from "@/lib/domain/talk";

/** A button of a page. To us it leads with the matching first line. */
export function TalkLink({
  cta,
  className = "button",
}: {
  cta: CtaContext;
  className?: string;
}) {
  return (
    <Link href={talkHref(cta)} className={className}>
      {cta.label}
    </Link>
  );
}
