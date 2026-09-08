"use client";

import { useActionState, useState } from "react";

import { createNight } from "./actions";
import { idleState } from "@/lib/action-state";
import { DEFAULT_GAME } from "@/lib/ranks";
import { DEFAULT_CITY } from "@/lib/constants";
import { GameSelect } from "@/components/GameSelect";
import {
  Field,
  FormError,
  FormNotice,
  Input,
  Textarea,
} from "@/components/ui/Field";
import { SubmitButton } from "@/components/ui/SubmitButton";

export function NightForm() {
  const [state, formAction] = useActionState(createNight, idleState);
  const [game, setGame] = useState<string>(DEFAULT_GAME);

  return (
    <form action={formAction} className="space-y-6">
      <Field label="Game">
        <GameSelect name="game" value={game} onChange={setGame} />
      </Field>

      <Field
        label="Name"
        htmlFor="title"
        hint="What people will see on Browse."
      >
        <Input
          id="title"
          name="title"
          required
          maxLength={80}
          placeholder="Lahore Ranked Night"
        />
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Starts" htmlFor="starts_at" hint="Lahore time.">
          <Input
            id="starts_at"
            name="starts_at"
            type="datetime-local"
            required
          />
        </Field>

        <Field label="Hours" htmlFor="hours">
          <Input
            id="hours"
            name="hours"
            type="number"
            min={1}
            max={12}
            defaultValue={3}
            required
          />
        </Field>
      </div>

      <Field label="City" htmlFor="city">
        <Input id="city" name="city" defaultValue={DEFAULT_CITY} />
      </Field>

      <Field label="Note" htmlFor="note" optional>
        <Textarea
          id="note"
          name="note"
          rows={2}
          maxLength={240}
          placeholder="Diamond+ lobbies. Bring a mic."
        />
      </Field>

      <FormError>{state.error}</FormError>
      {state.ok && <FormNotice>{state.message}</FormNotice>}

      <SubmitButton pendingLabel="Scheduling">Schedule night</SubmitButton>
    </form>
  );
}
