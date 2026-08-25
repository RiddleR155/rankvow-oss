import { SkeletonScreen } from "@/components/ui/Record";

/** Sweeping placeholders in the shape of real records — never a blank screen. */
export default function Loading() {
  return <SkeletonScreen count={3} />;
}
