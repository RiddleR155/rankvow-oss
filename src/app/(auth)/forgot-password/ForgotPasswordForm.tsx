"use client";

import { useActionState } from "react";

import { requestPasswordReset } from "../actions";
import { idleState } from "@/lib/action-state";
import { Field, FormError, FormNotice, Input } from "@/components/ui/Field";
import { SubmitButton } from "@/components/ui/SubmitButton";

export function ForgotPasswordForm() {
  const [state, formAction] = useActionState(requestPasswordReset, idleState);

  if (state.ok) {
    return <FormNotice>{state.message}</FormNotice>;
  }

  return (
    <form action={formAction} className="space-y-4">
      <Field label="Email" htmlFor="email">
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          placeholder="you@example.com"
        />
      </Field>

      <FormError>{state.error}</FormError>

      <SubmitButton className="w-full" pendingLabel="Sending…">
        Send reset link
      </SubmitButton>
    </form>
  );
}
