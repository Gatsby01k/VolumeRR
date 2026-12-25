import { cookies } from "next/headers";
import { Receipt } from "@/components/receipt";
import { metadataFor } from "@/lib/page-metadata";
import { openStore, receiptForToken } from "@/lib/server/store";

export const metadata = metadataFor("/contact/confirmation");
export default async function ConfirmationPage() {
  const token = (await cookies()).get("vr_receipt")?.value;
  if (!token) return <Receipt initialReceipt={null} />;
  const db = openStore();
  try {
    return <Receipt initialReceipt={receiptForToken(db, token)} />;
  } finally {
    db.close();
  }
}
