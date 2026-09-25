import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { requireUser } from "@/lib/auth";
import { Logo } from "@/components/Logo";
import { Backdrop } from "@/components/ui/Backdrop";
import { ScreenHeader } from "@/components/ui/Record";
import { OnboardingForm } from "./OnboardingForm";

export const metadata: Metadata = { title: "Set up your profile" };
export const dynamic = "force-dynamic";

export default async function OnboardingPage() {
  const { supabase, user } = await requireUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.username) redirect("/browse");

  return (
    <main className="mx-auto w-full max-w-lg px-5 pb-16 pt-8">
      <Backdrop />
      <Logo />

      <div className="mt-12">
        <ScreenHeader
          kicker="New record"
          title="Set up your profile"
          subtitle="This is what players see before they connect with you."
        />
      </div>

      <OnboardingForm />
    </main>
  );
}
