import { Talk } from "@/components/talk";
import { channels } from "@/lib/channels";
import { pages } from "@/lib/content";
import { metadataFor } from "@/lib/page-metadata";

export const metadata = metadataFor("/contact");
export default function ContactPage() {
  return (
    <Talk
      title={pages.contact.h1}
      lead={
        channels.length
          ? pages.contact.summary
          : "Soon you can send it from right here."
      }
      channels={channels}
    />
  );
}
