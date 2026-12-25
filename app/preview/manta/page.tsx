import type { Metadata } from "next";
import { Signature } from "@/components/signature";
import { MantaMotionStudy } from "@/components/manta-motion-study";

export const metadata: Metadata = {
  title: { absolute: "Manta motion study | VolumeRail" },
  robots: { index: false, follow: false },
};
export default function MantaPreviewPage() {
  return <MantaMotionStudy paper={<Signature />} />;
}
