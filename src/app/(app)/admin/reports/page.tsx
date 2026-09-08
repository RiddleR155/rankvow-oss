import type { Metadata } from "next";
import Link from "next/link";

import { requireAdmin } from "@/lib/auth";
import { REPORT_REASONS } from "@/lib/safety";
import { timeAgo } from "@/lib/time";
import type { ProfileRow, ReportRow } from "@/lib/database.types";
import {
  BlankRecord,
  Record,
  ScreenHeader,
  Slab,
  Spec,
} from "@/components/ui/Record";
import { Avatar } from "@/components/Avatar";
import { Input } from "@/components/ui/Field";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { actionReport, dismissReport } from "./actions";

export const metadata: Metadata = { title: "Reports" };

type Row = ReportRow & {
  reporter: Pick<ProfileRow, "id" | "username" | "avatar_url"> | null;
  reported: Pick<
    ProfileRow,
    "id" | "username" | "avatar_url" | "is_verified"
  > | null;
};

const SELECT = `
  *,
  reporter:profiles!reports_reporter_id_fkey(id, username, avatar_url),
  reported:profiles!reports_reported_id_fkey(id, username, avatar_url, is_verified)
`;

function reasonLabel(reason: string) {
  return REPORT_REASONS.find((r) => r.value === reason)?.label ?? reason;
}

/** Reviewer tool, deliberately plain: who, what, and two outcomes. */
export default async function ReportsPage() {
  const { supabase } = await requireAdmin();

  const { data } = await supabase
    .from("reports")
    .select(SELECT)
    .eq("status", "open")
    .order("created_at", { ascending: true });

  const rows = (data ?? []) as unknown as Row[];

  return (
    <div>
      <ScreenHeader
        kicker="Admin"
        title="Reports"
        subtitle={`${rows.length} open`}
      />

      <p className="mb-6 font-mono text-micro tracking-wide text-faint uppercase">
        <Link href="/admin" className="text-accent-lite hover:underline">
          ← Verification queue
        </Link>
      </p>

      {rows.length === 0 ? (
        <BlankRecord
          title="Nothing open"
          body="No reports are waiting. They'll appear here the moment somebody files one."
        />
      ) : (
        <ul className="grid gap-4 xl:grid-cols-2">
          {rows.map((row, index) => (
            <li key={row.id}>
              <Record
                hover
                deal={index * 80}
                className="p-4 pl-5"
                spineColor="var(--color-danger)"
              >
                <div className="flex items-center gap-3">
                  <Avatar
                    url={row.reported?.avatar_url}
                    username={row.reported?.username}
                    size={36}
                  />
                  <div className="min-w-0">
                    <p className="font-display text-body font-bold text-paper">
                      {row.reported?.username ?? "unknown"}
                    </p>
                    <p className="font-mono text-micro tracking-wide text-faint uppercase">
                      reported by {row.reporter?.username ?? "unknown"}
                    </p>
                  </div>
                  <span
                    suppressHydrationWarning
                    className="ml-auto shrink-0 font-mono text-micro text-faint"
                  >
                    {timeAgo(row.created_at)}
                  </span>
                </div>

                <Slab className="mt-4 space-y-1.5">
                  <Spec label="Reason">{reasonLabel(row.reason)}</Spec>
                  <Spec label="From">{row.context ?? "—"}</Spec>
                  <Spec label="Verified">
                    {row.reported?.is_verified ? "yes" : "no"}
                  </Spec>
                </Slab>

                {row.detail && (
                  <p className="mt-3 border-l-2 border-danger/50 pl-3 text-body whitespace-pre-line text-muted">
                    {row.detail}
                  </p>
                )}

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-3.5">
                  <form action={actionReport}>
                    <input type="hidden" name="report_id" value={row.id} />
                    <SubmitButton
                      variant="danger"
                      size="sm"
                      pendingLabel="Saving"
                    >
                      Actioned
                    </SubmitButton>
                  </form>

                  <form
                    action={dismissReport}
                    className="flex flex-1 flex-wrap items-center gap-2"
                  >
                    <input type="hidden" name="report_id" value={row.id} />
                    <Input
                      name="note"
                      placeholder="Note (optional)"
                      className="min-w-0 flex-1 py-1.5 text-caption"
                    />
                    <SubmitButton
                      variant="ghost"
                      size="sm"
                      pendingLabel="Saving"
                    >
                      Dismiss
                    </SubmitButton>
                  </form>
                </div>

                <p className="mt-3 font-mono text-micro tracking-wide text-faint uppercase">
                  <Link
                    href={`/u/${row.reported?.username ?? ""}`}
                    className="text-accent-lite hover:underline"
                  >
                    Open their profile
                  </Link>
                </p>
              </Record>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
