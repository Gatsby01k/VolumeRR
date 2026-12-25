import { ComparePage } from "@/components/markets";
import { metadataFor } from "@/lib/page-metadata";

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};
export const metadata = metadataFor("/markets/compare");
export default async function CompareRoute({ searchParams }: Props) {
  const { codes } = await searchParams;
  return <ComparePage codes={typeof codes === "string" ? codes : ""} />;
}
