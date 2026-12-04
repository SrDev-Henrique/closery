"use client";

import { MapPin, Pencil, Plus } from "lucide-react";
import { type FormEvent, useId, useRef, useState } from "react";

import { DialogFieldError } from "@/components/admin/dialogField";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { normalizeName } from "@/features/admin/names";
import { createDestinationAction } from "@/features/onboarding/actions";
import type { SetupDestination } from "@/features/onboarding/snapshot";

import { LabeledInput } from "./setupFields";
import { RemoveRowButton, RowIconButton, SetupEmpty } from "./setupUi";
import { EMPTY_DESTINATIONS, REQUIRED_MESSAGES } from "./stepCopy";
import { InactiveDestinations } from "./TourInactive";
import type { SetupRun } from "./useSetupRunner";

type StepDestinationsProps = {
  destinations: readonly SetupDestination[];
  /** O total de destinos ativos (a lista pode vir cortada no teto). */
  total: number;
  run: SetupRun;
  onEdit: (destination: SetupDestination) => void;
  onDelete: (destination: SetupDestination) => void;
};

// Etapa 4: o formulário de destino novo e a lista (um tile com o pino e o nome). Os destinos valem para todos
// os setores: quem pede material escolhe para onde vai.
export function StepDestinations({
  destinations,
  total,
  run,
  onEdit,
  onDelete,
}: StepDestinationsProps) {
  const uid = useId();
  const nameRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    if (normalizeName(name) === "") {
      setError(REQUIRED_MESSAGES.destination);
      nameRef.current?.focus();
      return;
    }
    setError(null);
    setSending(true);
    const result = await run(() => createDestinationAction({ name }), {
      showError: false,
    });
    setSending(false);
    if (!result.ok) {
      setError(result.fieldErrors?.name ?? result.message);
      nameRef.current?.focus();
      return;
    }
    setName("");
    nameRef.current?.focus();
  }

  const errorId = `${uid}-name-error`;

  return (
    <Card variant="panel" className="gap-5">
      <form
        onSubmit={submit}
        noValidate
        aria-label="Novo destino"
        data-slot="setup-add-form"
        className="flex flex-col gap-3"
      >
        <div className="grid grid-cols-1 items-end gap-3 md:grid-cols-[minmax(0,1fr)_auto]">
          <LabeledInput
            label="Nome do destino"
            value={name}
            onChange={(next) => {
              setName(next);
              setError(null);
            }}
            placeholder="Ex.: Almoxarifado"
            inputRef={nameRef}
            error={error}
            errorId={errorId}
            showError={false}
          />
          <Button
            type="submit"
            size="pill-md"
            disabled={sending}
            className="max-md:w-full"
          >
            <Plus aria-hidden="true" strokeWidth={2.4} />
            Adicionar
          </Button>
        </div>
        {error && <DialogFieldError id={errorId}>{error}</DialogFieldError>}
      </form>

      {destinations.length === 0 ? (
        <SetupEmpty>{EMPTY_DESTINATIONS}</SetupEmpty>
      ) : (
        <ul aria-label="Destinos cadastrados" className="flex flex-col">
          {destinations.map((destination) => (
            <li
              key={destination.id}
              className="flex items-center gap-3.5 border-t border-border py-3 first:border-t-0"
            >
              <span
                aria-hidden="true"
                className="grid size-10 flex-none place-items-center rounded-xl bg-accent"
              >
                <MapPin className="size-[18px]" strokeWidth={2.2} />
              </span>
              <p className="min-w-0 flex-1 font-heading text-base leading-[1.3] font-semibold break-words">
                {destination.name}
              </p>
              <div className="flex flex-none gap-2">
                <RowIconButton
                  label={`Editar ${destination.name}`}
                  icon={Pencil}
                  onClick={() => onEdit(destination)}
                />
                <RemoveRowButton
                  name={destination.name}
                  onClick={() => onDelete(destination)}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
      <InactiveDestinations />
      {total > destinations.length && (
        <p className="text-[13.5px] text-muted-foreground">
          Mostrando {destinations.length} de {total} destinos.
        </p>
      )}
    </Card>
  );
}
