"use client";

import { type ComponentProps, useRef, useState, useTransition } from "react";
import { toast } from "sonner";

import { Dialog, DialogContent } from "@/components/ui/dialog";
import type { AvatarCombo, StoredAvatar } from "@/lib/avatarParts";

import { AvatarEditorContent } from "./AvatarEditorContent";

type AvatarEditorDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Quem devolve o foco ao fechar: o botão que abriu o diálogo (são dois, o avatar e o "Editar avatar"). */
  finalFocus: ComponentProps<typeof DialogContent>["finalFocus"];
  /** O nome da pessoa: as iniciais da prévia quando não há avatar. */
  name: string;
  /** O avatar gravado, ou `null` (sem avatar: o diálogo é o "Criar avatar"). */
  saved: AvatarCombo | null;
  /** As combinações de OUTRAS pessoas (as cores "EM USO"), como o servidor as leu ao montar a Conta. */
  taken: readonly StoredAvatar[];
};

const ACTIVE_TAB = '[role="tab"][aria-selected="true"]';

// O diálogo de editar (ou criar) o avatar da Conta: o `Dialog` global na variante `lg` (960 por 680 no
// desktop, tela cheia no celular), controlado por quem o abre. O conteúdo (`AvatarEditorContent`) desmonta ao
// fechar: Cancelar, Esc, o X e o clique fora descartam o rascunho, e cada abertura começa do avatar salvo.
//
// Aqui moram o que sobrevive a uma abertura e o que o conteúdo não pode decidir sozinho: a lista do que o
// servidor recusou nesta sessão (a corrida: reabrir o diálogo não pode oferecer de novo a cor que acabou de
// ser tomada), e o salvamento em curso, que trava o fechar (sem isso um Esc no meio perderia a resposta). O
// foco entra na aba aberta do seletor (o X, que vem primeiro na ordem, abriria o tooltip "Fechar" logo na
// entrada) e volta ao botão que abriu.
export function AvatarEditorDialog({
  open,
  onOpenChange,
  finalFocus,
  name,
  saved,
  taken,
}: AvatarEditorDialogProps) {
  const contentRef = useRef<HTMLDivElement>(null);
  const [pending, startTransition] = useTransition();
  // O que o servidor recusou nesta sessão: a combinação passa a valer como "em uso".
  const [refused, setRefused] = useState<StoredAvatar[]>([]);

  function handleOpenChange(next: boolean) {
    if (!next && pending) return;
    onOpenChange(next);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        ref={contentRef}
        size="lg"
        showCloseButton={false}
        finalFocus={finalFocus}
        initialFocus={() =>
          contentRef.current?.querySelector<HTMLElement>(ACTIVE_TAB) ?? true
        }
      >
        <AvatarEditorContent
          name={name}
          saved={saved}
          taken={refused.length > 0 ? [...taken, ...refused] : taken}
          pending={pending}
          run={(task) => startTransition(task)}
          onRefused={(combo) => setRefused((current) => [...current, combo])}
          onSaved={(message) => {
            onOpenChange(false);
            toast.success(message);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}
