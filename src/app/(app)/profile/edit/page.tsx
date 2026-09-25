import type { Metadata } from "next";

import { requireProfile } from "@/lib/auth";
import { getHandles } from "@/lib/handles";
import { ScreenHeader } from "@/components/ui/Record";
import { EditProfileForm } from "./EditProfileForm";

export const metadata: Metadata = { title: "Edit profile" };

export default async function EditProfilePage() {
  const { supabase, user, profile } = await requireProfile();
  const handles = await getHandles(supabase, user.id);

  return (
    <div className="mx-auto max-w-2xl">
      <ScreenHeader
        kicker="Amend record"
        title="Edit profile"
        subtitle="This is what players see before they connect with you."
      />
      <EditProfileForm profile={profile} handles={handles} />
    </div>
  );
}
