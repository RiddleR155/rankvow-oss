import { Skeleton, SkeletonRecord } from "@/components/ui/Record";

/** Sweeping placeholders in the shape of real records — never a blank screen. */
export default function Loading() {
  return (
    <div className="mx-auto max-w-2xl">
      <Skeleton className="h-3 w-20" />
      <Skeleton className="mt-3 h-9 w-52" />
      <div className="mt-8">
        <SkeletonRecord />
      </div>
    </div>
  );
}
