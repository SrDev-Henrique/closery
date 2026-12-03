"use client";

import { CircleX } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { RequestStatus } from "@/lib/requestStatuses";

import { CancelReasonForm } from "./CancelReasonForm";

// Cancelar exige motivo (≤ 500). Só fecha sozinho no sucesso; qualquer outra
// falha fica no diálogo, com o texto digitado. O formulário é do
// `CancelReasonForm`; aqui ficam o gatilho, a casca e o bloqueio de fechar
// enquanto o envio está em voo.
export function CancelRequestDialog({
  requestId,
  from,
  disabled = false,
  triggerClassName,
}: {
  requestId: string;
  from: RequestStatus;
  disabled?: boolean;
  triggerClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  // O formulário nasce do zero a cada abertura: o motivo não volta.
  const [session, setSession] = useState(0);

  function handleOpenChange(next: boolean) {
    if (pending) return;
    if (next) setSession((current) => current + 1);
    setOpen(next);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger
        disabled={disabled}
        render={
          <Button
            type="button"
            variant="danger-soft"
            size="pill-md"
            className={triggerClassName}
          />
        }
      >
        <CircleX aria-hidden="true" />
        Cancelar solicitação
      </DialogTrigger>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>Cancelar solicitação</DialogTitle>
          <DialogDescription>
            O motivo fica na linha do tempo e nos comentários.
          </DialogDescription>
        </DialogHeader>
        <CancelReasonForm
          key={session}
          requestId={requestId}
          from={from}
          layout="dialog"
          onPendingChange={setPending}
          onDone={() => setOpen(false)}
          onCancel={() => handleOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
