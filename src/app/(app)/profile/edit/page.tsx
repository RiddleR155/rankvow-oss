import type { Metadata } from "next";

import { requireProfile } from "@/lib/auth";
import { ScreenHeader } from "@/components/ui/Record";
import { EditProfileForm } from "./EditProfileForm";

export const metadata: Metadata = { title: "Edit profile" };

export default async function EditProfilePage() {
  const { profile } = await requireProfile();

  return (
    <div className="mx-auto max-w-2xl">
      <ScreenHeader
        kicker="Amend record"
        title="Edit profile"
        subtitle="This is what squads see before they invite you."
      />
      <EditProfileForm profile={profile} />
    </div>
  );
}
