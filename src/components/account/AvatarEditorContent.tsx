"use client";

import { Dices, Plus, RotateCcw } from "lucide-react";
import { unstable_rethrow } from "next/navigation";
import { useRef, useState } from "react";

import { AuthFieldError } from "@/components/auth/AuthFields";
import { AvatarPicker } from "@/components/profile/AvatarPicker";
import {
  type AvatarStatus,
  AvatarStatusChip,
} from "@/components/profile/AvatarStatusChip";
import { AvatarTile } from "@/components/profile/AvatarTile";
import { refusedCombo } from "@/components/profile/avatarOptions";
import { useAvatarRenderer } from "@/components/profile/useAvatarRenderer";
import { useAvatarSwapFocus } from "@/components/profile/useAvatarSwapFocus";
import { Button } from "@/components/ui/button";
import {
  DialogClose,
  DialogCloseButton,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { INTERNAL_ERROR_MESSAGE } from "@/features/admin/result";
import { saveAvatarAction } from "@/features/profile/actions";
import {
  type AvatarCombo,
  isTaken,
  randomCombo,
  type StoredAvatar,
  sameAvatar,
  startingCombo,
} from "@/lib/avatarParts";
import { initialsOf } from "@/lib/names";

type AvatarEditorContentProps = {
  /** O nome da pessoa: as iniciais da prévia quando não há avatar. */
  name: string;
  /** O avatar gravado, ou `null` (sem avatar: o diálogo é o "Criar avatar"). */
  saved: AvatarCombo | null;
  /** As combinações de outras pessoas, já com as que o servidor recusou nesta sessão. */
  taken: readonly StoredAvatar[];
  /** Há um salvamento em curso (a transição mora no diálogo, que também trava o fechar). */
  pending: boolean;
  /** Roda o salvamento numa transição: um erro dela, como o redirect do portão, vai ao limite do Next. */
  run: (task: () => Promise<void>) => void;
  /** O servidor recusou esta combinação: o diálogo a guarda como "em uso" até a página sair. */
  onRefused: (combo: StoredAvatar) => void;
  /** Salvou: o diálogo fecha e mostra o aviso. */
  onSaved: (message: string) => void;
};

// O que mora dentro do diálogo "Editar avatar" / "Criar avatar" da Conta: o cabeçalho, a prévia ao lado
// do seletor (o `AvatarPicker` do Configurar perfil) e o rodapé com "Cancelar" e "Salvar avatar". O rascunho
// mora aqui e o conteúdo desmonta ao fechar, então Cancelar, Esc, o X e o clique fora descartam o que foi
// montado e cada abertura começa do avatar salvo (ou de uma sugestão, se a pessoa ainda não tem avatar).
//
// "Salvar avatar" fica `aria-disabled` se o rascunho é igual ao salvo ou a combinação é de outra pessoa
// (as cores bloqueadas já impedem o segundo; a corrida, que o servidor recusa depois do clique, volta como
// erro no rodapé com a cor bloqueada).
export function AvatarEditorContent({
  name,
  saved,
  taken,
  pending,
  run,
  onRefused,
  onSaved,
}: AvatarEditorContentProps) {
  const renderer = useAvatarRenderer();
  const [draft, setDraft] = useState<AvatarCombo | null>(
    () => saved ?? startingCombo(Math.random, taken),
  );
  const [error, setError] = useState<string | null>(null);
  const randomRef = useRef<HTMLButtonElement>(null);
  const swap = useAvatarSwapFocus(draft === null);

  const changed = !sameAvatar(draft, saved);
  const draftTaken = draft !== null && isTaken(draft, taken);
  const canSave = changed && !draftTaken && !pending;
  const status: AvatarStatus = draftTaken
    ? "taken"
    : changed
      ? "available"
      : "current";
  const avatarSrc =
    draft !== null && renderer.status === "ready"
      ? renderer.render(draft)
      : null;

  function change(next: AvatarCombo | null) {
    setDraft(next);
    setError(null);
  }

  function create() {
    swap.created();
    change(startingCombo(Math.random, taken));
  }

  function remove() {
    swap.removed();
    change(null);
  }

  // Desfazer volta ao avatar salvo. O botão some (o rascunho passa a ser igual ao salvo): o foco vai para o
  // "Aleatório", que continua na tela, ou, vindo de "sem avatar", para a primeira aba do seletor que nasce.
  function undo() {
    if (draft === null) swap.created();
    else randomRef.current?.focus();
    change(saved);
  }

  function save() {
    if (!canSave) return;
    setError(null);
    const sent = draft;
    run(async () => {
      try {
        const result = await saveAvatarAction({ avatar: sent });
        if (result.ok) {
          onSaved(
            sent === null
              ? "Avatar removido."
              : saved === null
                ? "Avatar criado."
                : "Avatar atualizado.",
          );
          return;
        }
        // A cor passa a aparecer bloqueada e a aba Fundo ganha o aviso.
        const refused = refusedCombo(result, sent);
        if (refused) onRefused(refused);
        setError(result.message);
      } catch (thrown) {
        unstable_rethrow(thrown);
        setError(INTERNAL_ERROR_MESSAGE);
      }
    });
  }

  return (
    <>
      <DialogHeader className="flex-none flex-row items-center justify-between gap-3 pt-[22px] pr-6 pb-2.5 pl-7 max-md:px-4 max-md:pt-3.5 max-md:pb-1.5">
        <DialogTitle className="text-[30px] leading-none tracking-[-0.03em] max-md:text-[26px]">
          {saved === null ? "Criar avatar" : "Editar avatar"}
        </DialogTitle>
        <DialogCloseButton
          variant="surface"
          size="icon-pill"
          disabled={pending}
          className="flex-none"
        />
      </DialogHeader>

      <div className="grid min-h-0 flex-1 max-md:flex max-md:flex-col max-md:overflow-y-auto md:grid-cols-[300px_minmax(0,1fr)] md:grid-rows-[minmax(0,1fr)] md:overflow-hidden">
        <section
          aria-label="Prévia do avatar"
          className="flex min-w-0 flex-col items-center gap-5 px-7 pt-6 pb-7 md:justify-center-safe md:overflow-x-hidden md:overflow-y-auto max-md:shrink-0 max-md:flex-row max-md:gap-4 max-md:px-4 max-md:pt-2.5 max-md:pb-4"
        >
          <AvatarTile
            alt="Prévia do avatar"
            src={avatarSrc}
            loading={draft !== null && renderer.status === "loading"}
            initials={initialsOf(name)}
            className="size-[220px] rounded-[46px] p-[7px] max-md:size-28 max-md:rounded-[30px] max-md:shadow-none [@media(min-width:860px)_and_(max-height:759px)]:size-[170px]"
            innerClassName="rounded-[40px] max-md:rounded-3xl"
            initialsClassName="text-[64px] max-md:text-[40px] [@media(min-width:860px)_and_(max-height:759px)]:text-[52px]"
          />
          <div className="flex min-w-0 flex-col items-center gap-3 max-md:items-start">
            {draft === null ? (
              <output
                data-state="none"
                className="inline-flex h-[30px] items-center rounded-full bg-card px-3 text-[13.5px] font-semibold whitespace-nowrap text-muted-foreground"
              >
                Sem avatar
              </output>
            ) : (
              <AvatarStatusChip state={status} />
            )}
            <div className="flex flex-wrap justify-center gap-2 max-md:justify-start">
              {draft !== null ? (
                <Button
                  ref={randomRef}
                  type="button"
                  variant="surface"
                  size="pill-sm"
                  className="pr-4 pl-[13px] [&_svg:not([class*='size-'])]:size-[17px]"
                  onClick={() => change(randomCombo(Math.random, taken))}
                >
                  <Dices aria-hidden="true" strokeWidth={2.2} />
                  Aleatório
                </Button>
              ) : null}
              {saved !== null && changed ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="pill-sm"
                  className="pr-4 pl-[13px] text-muted-foreground hover:bg-card hover:text-foreground dark:hover:bg-card [&_svg:not([class*='size-'])]:size-[17px]"
                  onClick={undo}
                >
                  <RotateCcw aria-hidden="true" strokeWidth={2.2} />
                  Desfazer
                </Button>
              ) : null}
              {saved !== null && draft !== null ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="pill-sm"
                  className="px-4 text-muted-foreground hover:bg-card hover:text-foreground dark:hover:bg-card"
                  onClick={remove}
                >
                  Remover
                </Button>
              ) : null}
            </div>
            <p className="mt-1.5 max-w-60 text-center text-[13.5px] leading-normal text-muted-foreground text-pretty max-md:hidden">
              {draft === null
                ? "Sem avatar, a equipe vê suas iniciais."
                : "Pode repetir o rosto de alguém, desde que o fundo seja diferente."}
            </p>
          </div>
        </section>

        <div className="flex min-w-0 flex-col border-border max-md:shrink-0 md:min-h-0 md:border-l">
          {draft === null ? (
            <div className="flex flex-1 items-center justify-center p-6 max-md:px-4">
              <div
                data-slot="avatar-dialog-empty"
                className="flex w-full flex-col items-start gap-3.5 rounded-[22px] border-[1.5px] border-dashed border-input p-5"
              >
                <p className="text-[15px] leading-normal text-muted-foreground text-pretty">
                  Sem avatar, a equipe vê suas iniciais. Quando quiser, monte um
                  com cabelo, olhos, roupa e fundo.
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
            </div>
          ) : (
            <AvatarPicker
              layout="dialog"
              draft={draft}
              onChange={change}
              taken={taken}
              renderer={renderer}
              autoFocusTab={swap.focusTabOnMount}
            />
          )}
        </div>
      </div>

      <div className="flex flex-none flex-wrap items-center gap-x-4 gap-y-2.5 border-t border-border px-6 pt-4 pb-5 max-md:px-4 max-md:pt-3 max-md:pb-4">
        {error ? (
          <AuthFieldError className="min-w-0 flex-1 max-md:basis-full">
            {error}
          </AuthFieldError>
        ) : null}
        <div className="ml-auto flex gap-2 max-md:w-full">
          <DialogClose
            disabled={pending}
            render={
              <Button
                type="button"
                variant="surface"
                size="pill-dialog"
                className="max-md:flex-1"
              />
            }
          >
            Cancelar
          </DialogClose>
          <Button
            type="button"
            size="pill-dialog"
            aria-disabled={canSave ? undefined : true}
            className="px-[22px] aria-disabled:cursor-not-allowed aria-disabled:opacity-40 aria-disabled:hover:bg-primary max-md:flex-1"
            onClick={save}
          >
            {pending ? "Salvando…" : "Salvar avatar"}
          </Button>
        </div>
      </div>
    </>
  );
}
