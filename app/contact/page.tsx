import { EnquiryWizard } from "@/components/enquiry";
import { pages } from "@/lib/content";
import { metadataFor } from "@/lib/page-metadata";
import { enquiryConfig } from "@/lib/server/config";

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};
export const metadata = metadataFor("/contact");
export default async function ContactPage({ searchParams }: Props) {
  const { purpose } = await searchParams;
  return (
    <EnquiryWizard
      config={enquiryConfig()}
      title={pages.contact.h1}
      lead={pages.contact.summary}
      initialPurpose={typeof purpose === "string" ? purpose : undefined}
    />
  );
}
