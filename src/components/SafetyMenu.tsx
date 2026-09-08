"use client";

import { useActionState, useState } from "react";

import {
  blockPlayer,
  reportPlayer,
  unblockPlayer,
} from "@/app/(app)/safety-actions";
import { idleState } from "@/lib/action-state";
import { REPORT_REASONS } from "@/lib/safety";
import { Button } from "@/components/ui/Button";
import {
  Field,
  FormError,
  FormNotice,
  Select,
  Textarea,
} from "@/components/ui/Field";
import { Record } from "@/components/ui/Record";
import { SubmitButton } from "@/components/ui/SubmitButton";

/**
 * Report and block, wherever you can see a person.
 *
 * Deliberately understated — a small text control rather than a button, so it
 * never reads as an invitation — but always present. A product that puts
 * strangers in a private chat has to offer both.
 */
export function SafetyMenu({
  userId,
  username,
  context,
  isBlocked = false,
}: {
  userId: string;
  username: string | null;
  /** Where this was raised from, for the reviewer: "profile", "chat", … */
  context?: string;
  isBlocked?: boolean;
}) {
  const [panel, setPanel] = useState<"none" | "report" | "block">("none");

  const [reportState, reportAction] = useActionState(reportPlayer, idleState);
  const [blockState, blockAction] = useActionState(blockPlayer, idleState);
  const [unblockState, unblockAction] = useActionState(
    unblockPlayer,
    idleState,
  );

  const name = username ?? "this player";

  if (isBlocked) {
    return (
      <div className="mt-4 border-t border-line pt-4">
        <p className="font-mono text-micro tracking-wide text-faint uppercase">
          You blocked {name}
        </p>
        {unblockState.ok ? (
          <FormNotice>{unblockState.message}</FormNotice>
        ) : (
          <form action={unblockAction} className="mt-2">
            <input type="hidden" name="user_id" value={userId} />
            <SubmitButton variant="ghost" size="sm" pendingLabel="Unblocking">
              Unblock
            </SubmitButton>
          </form>
        )}
        <FormError>{unblockState.error}</FormError>
      </div>
    );
  }

  return (
    <div className="mt-4 border-t border-line pt-4">
      {panel === "none" && (
        <div className="flex flex-wrap gap-4">
          <button
            type="button"
            onClick={() => setPanel("report")}
            className="rounded font-mono text-micro tracking-[0.16em] text-faint uppercase transition-colors hover:text-danger"
          >
            Report
          </button>
          <button
            type="button"
            onClick={() => setPanel("block")}
            className="rounded font-mono text-micro tracking-[0.16em] text-faint uppercase transition-colors hover:text-danger"
          >
            Block
          </button>
        </div>
      )}

      {panel === "report" && (
        <Record className="p-4 pl-5" spineColor="var(--color-danger)">
          {reportState.ok ? (
            <FormNotice>{reportState.message}</FormNotice>
          ) : (
            <form action={reportAction} className="space-y-4">
              <input type="hidden" name="user_id" value={userId} />
              {context && (
                <input type="hidden" name="context" value={context} />
              )}

              <p className="font-mono text-micro tracking-[0.24em] text-danger uppercase">
                Report {name}
              </p>

              <Field label="Reason" htmlFor="reason">
                <Select
                  id="reason"
                  name="reason"
                  required
                  defaultValue="harassment"
                >
                  {REPORT_REASONS.map((reason) => (
                    <option key={reason.value} value={reason.value}>
                      {reason.label}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field label="What happened" htmlFor="detail" optional>
                <Textarea
                  id="detail"
                  name="detail"
                  rows={3}
                  maxLength={600}
                  placeholder="Anything that helps us understand it."
                />
              </Field>

              <FormError>{reportState.error}</FormError>

              <div className="flex gap-3">
                <SubmitButton variant="danger" size="sm" pendingLabel="Sending">
                  Send report
                </SubmitButton>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setPanel("none")}
                >
                  Cancel
                </Button>
              </div>
            </form>
          )}
        </Record>
      )}

      {panel === "block" && (
        <Record className="p-4 pl-5" spineColor="var(--color-danger)">
          {blockState.ok ? (
            <FormNotice>{blockState.message}</FormNotice>
          ) : (
            <form action={blockAction} className="space-y-4">
              <input type="hidden" name="user_id" value={userId} />

              <p className="font-mono text-micro tracking-[0.24em] text-danger uppercase">
                Block {name}?
              </p>
              <p className="text-body text-muted">
                Their listings disappear for you, neither of you can send the
                other a request, and no new messages pass between you. You can
                undo this from their profile.
              </p>

              <FormError>{blockState.error}</FormError>

              <div className="flex gap-3">
                <SubmitButton
                  variant="danger"
                  size="sm"
                  pendingLabel="Blocking"
                >
                  Block
                </SubmitButton>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setPanel("none")}
                >
                  Cancel
                </Button>
              </div>
            </form>
          )}
        </Record>
      )}
    </div>
  );
}
