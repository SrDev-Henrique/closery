"use client";

import { Dices, Plus } from "lucide-react";
import { useId } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  type AvatarCombo,
  isTaken,
  randomCombo,
  type StoredAvatar,
  startingCombo,
} from "@/lib/avatarParts";

import { AvatarPicker } from "./AvatarPicker";
import { AvatarStatusChip } from "./AvatarStatusChip";
import type { AvatarRendererState } from "./useAvatarRenderer";
import { useAvatarSwapFocus } from "./useAvatarSwapFocus";

type AvatarEditorProps = {
  /** O avatar em montagem, ou `null` (sem avatar: a equipe vê as iniciais). */
  draft: AvatarCombo | null;
  onChange: (next: AvatarCombo | null) => void;
  /** As combinações de outras pessoas, já com as que o servidor recusou nesta sessão. */
  taken: readonly StoredAvatar[];
  /** Há alguém com avatar na equipe? Muda a frase do vazio (quem vem depois pode repetir o rosto). */
  teamHasAvatars: boolean;
  renderer: AvatarRendererState;
};

// O cartão "Avatar" da tela de Configurar perfil. Controlado: o rascunho mora em quem usa (a prévia ao lado o
// acompanha em tempo real); aqui ficam o cabeçalho (o estado, "Aleatório" e "Remover") e o convite para
// criar. Com rascunho, as abas e a grade são o `AvatarPicker`, o mesmo seletor do diálogo da Conta. Sem
// avatar mostra o convite para criar.
export function AvatarEditor({
  draft,
  onChange,
  taken,
  teamHasAvatars,
  renderer,
}: AvatarEditorProps) {
  const titleId = useId();
  const empty = draft === null;
  const draftTaken = draft !== null && isTaken(draft, taken);
  // Criar e Remover trocam o convite pelo seletor (e vice-versa): o foco acompanha a troca.
  const swap = useAvatarSwapFocus(empty);

  function create() {
    swap.created();
    onChange(startingCombo(Math.random, taken));
  }

  function remove() {
    swap.removed();
    onChange(null);
  }

  return (
    <section
      aria-labelledby={titleId}
      data-slot="avatar-editor"
      className="flex min-w-0"
    >
      <Card
        variant="panel"
        className="min-w-0 flex-1 gap-[18px] overflow-visible"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2
              id={titleId}
              className="font-heading text-2xl font-black tracking-[-0.02em]"
            >
              Avatar
            </h2>
            {draft === null ? (
              <span className="inline-flex h-6 items-center rounded-full bg-accent px-[9px] font-mono text-[11px] font-medium tracking-[0.04em] text-muted-foreground">
                OPCIONAL
              </span>
            ) : (
              <AvatarStatusChip state={draftTaken ? "taken" : "available"} />
            )}
          </div>
          {draft !== null ? (
            <div className="flex gap-2">
              <Button
                type="button"
                variant="accent"
                size="pill-sm"
                className="pr-4 pl-[13px] [&_svg:not([class*='size-'])]:size-[17px]"
                onClick={() => onChange(randomCombo(Math.random, taken))}
              >
                <Dices aria-hidden="true" strokeWidth={2.2} />
                Aleatório
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="pill-sm"
                className="px-4 text-muted-foreground hover:text-foreground"
                onClick={remove}
              >
                Remover
              </Button>
            </div>
          ) : null}
        </div>

        {draft === null ? (
          <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3.5 rounded-[22px] border-[1.5px] border-dashed border-input p-5">
            <p
              data-slot="avatar-empty-hint"
              className="min-w-[260px] flex-1 text-[15px] leading-normal text-muted-foreground text-pretty max-md:min-w-0"
            >
              {teamHasAvatars
                ? "Monte com cabelo, olhos, roupa e fundo. Pode repetir o rosto de alguém da equipe, desde que o fundo seja diferente."
                : "Monte com cabelo, olhos, roupa e fundo. Quem vier depois pode repetir o rosto, mas não o fundo."}
            </p>
            <Button
              ref={swap.createRef}
              type="button"
              size="pill"
              className="pr-5 pl-4 text-[15px] max-md:w-full [&_svg:not([class*='size-'])]:size-[17px]"
              onClick={create}
            >
              <Plus aria-hidden="true" strokeWidth={2.4} />
              Criar avatar
            </Button>
          </div>
        ) : (
          <AvatarPicker
            draft={draft}
            onChange={onChange}
            taken={taken}
            renderer={renderer}
            autoFocusTab={swap.focusTabOnMount}
          />
        )}
      </Card>
    </section>
  );
}
