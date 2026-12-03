"use client";

import type { ComponentProps, ReactNode } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

// O modal de criar e editar dos cadastros do admin: o `Dialog` global, controlado por quem o chama (o "Novo …"
// do cabeçalho, o vazio e o "Editar" da linha abrem o mesmo). O conteúdo desmonta ao fechar, então fechar sem
// salvar descarta o que foi digitado e cada abertura começa do valor salvo. O X do primitivo fica (com
// tooltip "Fechar"). `finalFocus` devolve o foco ao botão que abriu: sem `DialogTrigger`, o primitivo não o
// conhece. `locked` (opcional) é para o modal que mostra algo que não volta (o link do convite e o da nova
// senha aparecem uma vez só): clicar fora e Esc deixam de fechá-lo, e só o X e os botões do conteúdo fecham.
export function CadastroDialog({
  open,
  onOpenChange,
  title,
  description,
  finalFocus,
  locked = false,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  finalFocus?: ComponentProps<typeof DialogContent>["finalFocus"];
  locked?: boolean;
  children: ReactNode;
}) {
  return (
    <Dialog
      open={open}
      disablePointerDismissal={locked}
      onOpenChange={(next, details) => {
        if (locked && !next && details.reason === "escape-key") return;
        onOpenChange(next);
      }}
    >
      <DialogContent finalFocus={finalFocus}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description ? (
            <DialogDescription>{description}</DialogDescription>
          ) : null}
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}
