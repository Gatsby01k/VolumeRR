import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isPublicRelease } from "@/lib/content";
import { Signature } from "@/components/signature";
import { MantaMotionStudy } from "@/components/manta-motion-study";
import "@/styles/manta-study.css";

export const metadata: Metadata = {
  title: { absolute: "Manta motion study | VolumeRail" },
  robots: { index: false, follow: false },
};
/** A study of an earlier Manta: a tool for us, not a page of the open site. */
export default function MantaPreviewPage() {
  if (isPublicRelease) notFound();
  return <MantaMotionStudy paper={<Signature />} />;
}
