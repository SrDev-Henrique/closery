"use client";

import { createDestinationAction } from "@/app/(app)/admin/destinos/actions";
import { DESTINATION_FORM_PROPS } from "@/components/admin/destinations/destinationForm";
import { NameForm } from "@/components/admin/NameForm";

// O corpo do modal "Novo destino". `onDone` fecha o modal quando o destino é criado.
export function DestinationCreateForm({ onDone }: { onDone?: () => void }) {
  return (
    <NameForm
      {...DESTINATION_FORM_PROPS}
      initialName=""
      submitLabel="Criar destino"
      successMessage="Destino criado."
      onSubmit={(name) => createDestinationAction({ name })}
      onDone={onDone}
    />
  );
}
