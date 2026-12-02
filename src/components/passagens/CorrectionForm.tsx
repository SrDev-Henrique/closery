"use client";

import { cn } from "cn";
import { ChevronLeft, CircleAlert } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  type FormEvent,
  type MouseEvent as ReactMouseEvent,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";

import { correctHandoverAction } from "@/app/(app)/passagens/actions";
import { useAdminAction } from "@/components/admin/useAdminAction";
import {
  PAGE_HERO_BACK_CLASS,
  PageHero,
} from "@/components/app-shell/PageHero";
import { RailLayout } from "@/components/app-shell/RailLayout";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { dismissUndoToast, showUndoToast } from "@/components/ui/toast-undo";
import {
  type FieldErrors,
  INVALID_INPUT_MESSAGE,
} from "@/features/admin/result";
import { firstFieldErrors } from "@/features/admin/schemas";
import { normalizeItemNote } from "@/features/handovers/fieldRules";
import type { HandoverFormState } from "@/features/handovers/formState";
import { handoverChanges } from "@/features/handovers/handoverChanges";
import {
  applyChange,
  initialValues,
  sameValues,
} from "@/features/handovers/handoverValues";
import { REASON_MAX_LENGTH } from "@/features/handovers/limits";
import { HANDOVER_NOT_FOUND_MESSAGE } from "@/features/handovers/messages";
import { correctHandoverSchema } from "@/features/handovers/schemas";
import type { FieldValues } from "@/features/handovers/types";
import { handoverHref } from "@/features/handovers/urls";

import { CorrectionChangesCard } from "./CorrectionChangesCard";
import { HandoverFields } from "./HandoverFields";
import { HandoverStickyBar } from "./HandoverStickyBar";
import { useNoteDrafts } from "./useNoteDrafts";

// Sem o clique enquanto envia: o link sai da tela por aria-disabled, não por `disabled`.
const EXIT_LINK_DISABLED =
  "aria-disabled:pointer-events-none aria-disabled:opacity-60";

// Correção de passagem confirmada (D13): sem salvamento automático. Tudo vai
// de uma vez, com o motivo, e é o servidor que calcula o que mudou. O formulário
// monta o próprio hero porque o voltar "Resumo" passa pelo mesmo diálogo do
// "Cancelar" (PD-E14).
export function CorrectionForm({
  state,
  hero,
}: {
  state: HandoverFormState & { mode: "correction" };
  hero: { subtitle: string; context: string };
}) {
  const uid = useId();
  const router = useRouter();
  const { pending, run } = useAdminAction();
  const noteDrafts = useNoteDrafts();
  const reasonRef = useRef<HTMLTextAreaElement>(null);
  // Os "Desfazer" abertos somem junto com o formulário.
  const undoToastIds = useRef(new Set<string | number>());
  useEffect(() => {
    const ids = undoToastIds.current;
    return () => {
      for (const id of ids) dismissUndoToast(id);
      ids.clear();
    };
  }, []);
  // O que a passagem tem hoje: a base do "Era X", da lista de alterações e do `dirty`.
  const [original] = useState(() => initialValues(state));
  const [values, setValues] = useState<FieldValues>(original);
  const [reason, setReason] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [discardOpen, setDiscardOpen] = useState(false);
  // Sobe a cada erro do motivo: o efeito abaixo foca o campo DEPOIS do commit (o campo fica
  // desabilitado enquanto envia, e só foca habilitado).
  const [reasonFocus, setReasonFocus] = useState(0);

  const lines = [...state.controls, ...state.stock];
  const backHref = state.handoverId
    ? handoverHref(state.handoverId)
    : "/passagens";
  const changes = handoverChanges(original, values, lines);

  // Texto de observação aberto que difere do salvo: ainda não está em `values`, mas se perde se
  // a pessoa sair (PT-D1). O editor aberto e vazio não conta.
  const openNoteText = Object.entries(noteDrafts.drafts).some(
    ([itemId, text]) =>
      (normalizeItemNote(text) ?? "") !== (values.notes[itemId] ?? ""),
  );
  // Há o que perder: algum valor mudou, o motivo tem texto (só espaços não conta) ou há
  // observação digitada e ainda aberta.
  const dirty =
    !sameValues(values, original) || reason.trim() !== "" || openNoteText;

  useEffect(() => {
    if (reasonFocus > 0) reasonRef.current?.focus();
  }, [reasonFocus]);

  // Recarregar ou fechar a aba com alteração, motivo ou observação aberta pede confirmação.
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  // Observação: confirmar grava só se o texto mudou; excluir apaga e oferece "Desfazer".
  // Sem autosave: os dois só mexem no estado local.
  function confirmNote(itemId: string) {
    const text = noteDrafts.confirm(itemId);
    if (text === undefined) return;
    setValues((current) =>
      (current.notes[itemId] ?? "") === text
        ? current
        : applyChange(current, { field: "note", itemId, value: text }),
    );
  }

  function deleteNote(itemId: string) {
    const previous = values.notes[itemId] ?? "";
    noteDrafts.cancel(itemId);
    setValues((current) =>
      applyChange(current, { field: "note", itemId, value: "" }),
    );
    const toastId = showUndoToast({
      message: "Observação excluída.",
      onUndo: () =>
        setValues((current) =>
          applyChange(current, { field: "note", itemId, value: previous }),
        ),
    });
    undoToastIds.current.add(toastId);
  }

  // O "Resumo" do hero, o "Cancelar" do rail e o da barra: o mesmo guarda de saída.
  function guardExit(event: ReactMouseEvent<HTMLAnchorElement>) {
    if (
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0
    ) {
      return;
    }
    if (pending) {
      event.preventDefault();
      return;
    }
    if (!dirty) return;
    event.preventDefault();
    setDiscardOpen(true);
  }
  const exitLink = {
    href: backHref,
    "aria-disabled": pending || undefined,
    onClick: guardExit,
  };

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setFieldErrors({});
    setFormError(null);

    // Nenhum texto digitado fica para trás: as observações abertas entram antes de validar
    // (PD-E6). Ficam também em `values`, para um erro não fazê-las voltar ao salvo.
    const confirmed = noteDrafts.confirmAll();
    const submitted = confirmed.reduce<FieldValues>(
      (acc, { itemId, value }) =>
        applyChange(acc, { field: "note", itemId, value }),
      values,
    );
    if (confirmed.length > 0) setValues(submitted);

    const id = state.handoverId;
    if (id === null) {
      setFormError(HANDOVER_NOT_FOUND_MESSAGE);
      return;
    }

    const input = {
      id,
      reason,
      occurrencesText: submitted.occurrencesText,
      nextShiftText: submitted.nextShiftText,
      items: lines.map((line) => ({
        itemId: line.itemId,
        quantity: submitted.quantities[line.itemId] ?? line.quantity,
        note: submitted.notes[line.itemId] ?? "",
      })),
    };
    const parsed = correctHandoverSchema.safeParse(input);
    if (!parsed.success) {
      const errors = firstFieldErrors(parsed.error);
      setFieldErrors(errors);
      setFormError(
        errors.reason
          ? null
          : (parsed.error.issues[0]?.message ?? INVALID_INPUT_MESSAGE),
      );
      if (errors.reason) setReasonFocus((tick) => tick + 1);
      return;
    }

    const result = await run(() => correctHandoverAction(input), {
      showError: false,
      success: "Correção registrada.",
    });
    if (!result.ok) {
      setFieldErrors(result.fieldErrors ?? {});
      setFormError(result.fieldErrors?.reason ? null : result.message);
      if (result.fieldErrors?.reason) setReasonFocus((tick) => tick + 1);
      return;
    }
    router.push(handoverHref(id));
  }

  const reasonError = fieldErrors.reason;

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="flex flex-col gap-8 max-md:gap-6"
    >
      <PageHero
        title="Corrigir passagem"
        subtitle={hero.subtitle}
        context={hero.context}
        back={
          <Link
            {...exitLink}
            className={cn(PAGE_HERO_BACK_CLASS, EXIT_LINK_DISABLED)}
          >
            <ChevronLeft aria-hidden />
            Resumo
          </Link>
        }
      />

      <RailLayout
        rail={
          <div className="flex flex-col gap-4">
            <CorrectionChangesCard rows={changes} />
            <section className="flex flex-col gap-3.5 rounded-[28px] bg-card p-6">
              <Button
                type="submit"
                size="pill-md"
                className="w-full"
                disabled={pending}
              >
                {pending ? "Registrando…" : "Registrar correção"}
              </Button>
              <Link
                {...exitLink}
                className={cn(
                  buttonVariants({ variant: "surface", size: "pill" }),
                  "w-full bg-accent text-[15px]",
                  EXIT_LINK_DISABLED,
                )}
              >
                Cancelar
              </Link>
            </section>
          </div>
        }
        bar={
          <HandoverStickyBar status={null} lastSaved={null} onRetry={() => {}}>
            <Link
              {...exitLink}
              className={cn(
                buttonVariants({ variant: "surface", size: "pill" }),
                "bg-accent px-4 text-[15px]",
                EXIT_LINK_DISABLED,
              )}
            >
              Cancelar
            </Link>
            <Button
              type="submit"
              size="pill"
              className="px-[18px] text-[15px]"
              aria-label={pending ? undefined : "Registrar correção"}
              disabled={pending}
            >
              {pending ? "Registrando…" : "Registrar"}
            </Button>
          </HandoverStickyBar>
        }
      >
        <div className="flex min-w-0 flex-col gap-4">
          <HandoverFields
            controls={state.controls}
            stock={state.stock}
            values={values}
            onChange={(change) =>
              setValues((current) => applyChange(current, change))
            }
            onCommit={() => {}}
            disabled={pending}
            canManageCatalog={false}
            itemsHref={`/admin/itens?setor=${state.ref.sectorId}`}
            noteDrafts={noteDrafts}
            onNoteConfirm={confirmNote}
            onNoteDelete={deleteNote}
            originals={original}
          />

          <section
            data-invalid={reasonError ? "true" : undefined}
            className="flex flex-col gap-2 rounded-[32px] bg-card px-8 py-7 max-md:p-5.5 data-invalid:inset-ring-2 data-invalid:inset-ring-destructive"
          >
            <Field data-invalid={reasonError ? true : undefined}>
              <FieldLabel
                htmlFor={`${uid}-reason`}
                className="font-heading text-[20px] leading-[normal] font-bold group-data-[invalid=true]/field:text-foreground"
              >
                Motivo da correção
              </FieldLabel>
              <FieldDescription className="mb-1.5 text-[14px] leading-[normal] nth-last-2:mt-0">
                Obrigatório. Aparece na lista de correções.
              </FieldDescription>
              <Textarea
                ref={reasonRef}
                id={`${uid}-reason`}
                variant="surface"
                rows={3}
                maxLength={REASON_MAX_LENGTH}
                className="min-h-24"
                value={reason}
                disabled={pending}
                onChange={(event) => {
                  setReason(event.target.value);
                  // Digitar o motivo tira o erro (o protótipo faz o mesmo).
                  if (fieldErrors.reason) {
                    setFieldErrors((current) => ({
                      ...current,
                      reason: undefined,
                    }));
                  }
                }}
                aria-invalid={reasonError ? true : undefined}
                aria-describedby={
                  reasonError ? `${uid}-reason-error` : undefined
                }
              />
              {reasonError && (
                <FieldError
                  id={`${uid}-reason-error`}
                  className="flex items-center gap-1.5 text-[14px] leading-[normal] font-semibold"
                >
                  <CircleAlert aria-hidden className="size-3.5 flex-none" />
                  {reasonError}
                </FieldError>
              )}
            </Field>
          </section>

          {formError && <FieldError>{formError}</FieldError>}
        </div>
      </RailLayout>

      <Dialog open={discardOpen} onOpenChange={setDiscardOpen}>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>Descartar a correção?</DialogTitle>
            <DialogDescription>
              As alterações e o motivo digitados serão perdidos.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose
              render={
                <Button
                  type="button"
                  variant="outline"
                  size="pill-dialog"
                  className="border"
                />
              }
            >
              Continuar corrigindo
            </DialogClose>
            <Button
              type="button"
              variant="destructive"
              size="pill-dialog"
              disabled={pending}
              onClick={() => router.push(backHref)}
            >
              Descartar correção
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </form>
  );
}
