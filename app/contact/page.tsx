import { EnquiryWizard } from "@/components/enquiry";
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
      initialPurpose={typeof purpose === "string" ? purpose : undefined}
    />
  );
}
