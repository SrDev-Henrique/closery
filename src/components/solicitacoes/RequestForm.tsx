"use client";

import { cn } from "cn";
import {
  type FocusEvent,
  type FormEvent,
  type Ref,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
} from "react";

import { createRequestAction } from "@/app/(app)/solicitacoes/actions";
import {
  DIALOG_FIELD_CLASS,
  DIALOG_HINT_CLASS,
  DIALOG_INPUT_CLASS,
  DIALOG_LABEL_CLASS,
  DialogFieldError,
} from "@/components/admin/dialogField";
import { SelectField } from "@/components/admin/SelectField";
import { useAdminAction } from "@/components/admin/useAdminAction";
import { ChipGroup } from "@/components/filters/ChipGroup";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { FieldErrors } from "@/features/admin/result";
import { firstFieldErrors } from "@/features/admin/schemas";
import type { SectorChoice } from "@/features/admin/sectors";
import { codePointLength } from "@/features/handovers/fieldRules";
import type { HandoverRef } from "@/features/handovers/types";
import {
  DESCRIPTION_MAX_LENGTH,
  DESTINATION_OTHER,
  DESTINATION_OTHER_MAX_LENGTH,
  REQUEST_ITEM_MIN_QUANTITY,
  REQUEST_ITEMS_MAX,
} from "@/features/requests/limits";
import { createRequestSchema } from "@/features/requests/schemas";
import type {
  RequestFormChoices,
  RequestItemInput,
  SectorFormChoices,
  StockItemChoice,
} from "@/features/requests/types";

import { RequestItemLine } from "./RequestItemLine";
import { RequestItemPicker } from "./RequestItemPicker";

// Campos que têm onde mostrar o erro, na ordem da tela (é nela que o foco procura o primeiro); qualquer
// outro vira o erro do pé.
const FORM_FIELDS = [
  "sectorId",
  "destinationId",
  "destinationOther",
  "description",
  "items",
] as const;

type FormField = (typeof FORM_FIELDS)[number];

// Para onde o foco vai depois da próxima pintura (os campos já reabilitados e a linha nova já no DOM).
type FocusRequest =
  | { type: "field"; field: FormField }
  // Depois de escolher ou remover um item: "Adicionar item" ou, se ele ficou desabilitado, a quantidade da
  // linha que entrou.
  | { type: "picker"; lineKey: number | null };

// Linha de item no estado do cliente; `key` é só para o React e não vai no payload.
type ItemLine = RequestItemInput & { key: number };

const NO_SECTOR_CHOICES: SectorFormChoices = {
  stockItems: [],
  defaultDestinationId: null,
};

/** O que o diálogo pede ao formulário: fechar a lista de escolha no Esc. */
export type RequestFormHandle = {
  /** true se havia lista aberta (e então o Esc fica nela). */
  dismissPicker: () => boolean;
};

// O rodapé fixo cobre o fim do painel, e o navegador não rola ao focar um campo que já aparece em parte: a
// rolagem é pedida aqui. Vai o grupo inteiro (rótulo, campo e a mensagem embaixo dele), e o `scroll-margin` dos
// campos reserva a altura do rodapé.
function revealField(target: HTMLElement) {
  const field = target.closest<HTMLElement>('[data-slot="field"]') ?? target;
  // O jsdom não tem `scrollIntoView`.
  field.scrollIntoView?.({ block: "nearest" });
}

// Formulário de nova solicitação (F4-9). O MESMO na tela de solicitações e na
// passagem. Nunca começa em branco: o destino já vem escolhido (o mais usado
// do setor) e cada item entra com quantidade 1. Valida com o schema do
// servidor antes de chamar a action; o erro do servidor vai para o campo certo
// e nada do que foi digitado se perde. Não tem "Voltar": quem fecha é o diálogo.
export function RequestForm({
  ref,
  sectors,
  initialSectorId,
  choices,
  originRef,
  onCreated,
  onPendingChange,
}: {
  ref?: Ref<RequestFormHandle>;
  sectors: readonly SectorChoice[] | null;
  initialSectorId: string;
  choices: RequestFormChoices;
  originRef: HandoverRef | null;
  onCreated: (id: string) => void;
  onPendingChange?: (pending: boolean) => void;
}) {
  const uid = useId();
  const { pending, run } = useAdminAction();
  const [sectorId, setSectorId] = useState(initialSectorId);
  const [destinationId, setDestinationId] = useState<string>(
    () =>
      choices.bySector[initialSectorId]?.defaultDestinationId ??
      DESTINATION_OTHER,
  );
  const [destinationOther, setDestinationOther] = useState("");
  const [description, setDescription] = useState("");
  const [items, setItems] = useState<ItemLine[]>([]);
  const nextLineKey = useRef(0);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [focusRequest, setFocusRequest] = useState<FocusRequest | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const fieldsRef = useRef<HTMLDivElement>(null);
  const addButtonRef = useRef<HTMLButtonElement>(null);
  const scrollToEnd = useRef(false);

  const sectorChoices = choices.bySector[sectorId] ?? NO_SECTOR_CHOICES;
  const stockById = new Map<string, StockItemChoice>(
    sectorChoices.stockItems.map((stock) => [stock.id, stock]),
  );
  const chosenIds = new Set(items.map((line) => line.itemId));
  const freeItems = sectorChoices.stockItems.filter(
    (stock) => !chosenIds.has(stock.id),
  );
  const full = freeItems.length === 0 || items.length >= REQUEST_ITEMS_MAX;
  const isOther = destinationId === DESTINATION_OTHER;
  const destinationOptions = [
    ...choices.destinations.map((option) => ({
      value: option.id,
      label: option.name,
    })),
    { value: DESTINATION_OTHER, label: "Outro" },
  ];

  useImperativeHandle(
    ref,
    () => ({
      dismissPicker() {
        if (!pickerOpen) return false;
        setPickerOpen(false);
        addButtonRef.current?.focus();
        return true;
      },
    }),
    [pickerOpen],
  );

  // O foco só depois de o envio acabar: durante ele os campos estão desabilitados.
  useEffect(() => {
    const form = formRef.current;
    if (!focusRequest || pending || !form) return;
    const byId = (suffix: string) =>
      form.querySelector<HTMLElement>(`[id="${uid}-${suffix}"]`);
    const addButton = addButtonRef.current;
    const enabledAddButton = addButton?.disabled ? null : addButton;
    let target: HTMLElement | null;
    if (focusRequest.type === "picker") {
      target =
        enabledAddButton ??
        form.querySelector<HTMLElement>(
          `[data-line="${focusRequest.lineKey}"] input`,
        );
    } else if (focusRequest.field === "sectorId") {
      target = form.querySelector<HTMLElement>(
        '[role="radio"][aria-checked="true"]',
      );
    } else if (focusRequest.field === "destinationId") {
      target = byId("destination");
    } else if (focusRequest.field === "destinationOther") {
      target = byId("other");
    } else if (focusRequest.field === "description") {
      target = byId("description");
    } else {
      target =
        enabledAddButton ??
        form.querySelector<HTMLElement>("[data-line] input");
    }
    if (target) {
      target.focus();
      revealField(target);
    }
    setFocusRequest(null);
  }, [focusRequest, pending, uid]);

  // Abrir a lista ou acrescentar um item rola o painel até o fim, para o resultado ficar à vista. Declarado
  // depois do efeito do foco: a rolagem vale por último.
  useEffect(() => {
    if (!scrollToEnd.current) return;
    scrollToEnd.current = false;
    const panel = formRef.current?.closest('[data-slot="dialog-content"]');
    if (panel) panel.scrollTop = panel.scrollHeight;
  });

  // O erro some quando a pessoa edita o campo (só o dele).
  function clearError(...fields: FormField[]) {
    setFieldErrors((current) => {
      if (!fields.some((field) => current[field])) return current;
      const next = { ...current };
      for (const field of fields) delete next[field];
      return next;
    });
  }

  function showErrors(errors: FieldErrors, message: string | null) {
    setFieldErrors(errors);
    // O campo Setor não existe para quem não escolhe setor: o erro dele vai para o pé.
    const first = FORM_FIELDS.find(
      (field) => errors[field] && (field !== "sectorId" || sectors !== null),
    );
    if (first) {
      setFocusRequest({ type: "field", field: first });
      return;
    }
    setFormError(message ?? Object.values(errors)[0] ?? null);
  }

  function changeSector(next: string) {
    // Os itens são do setor: trocar de setor limpa a lista, fecha a escolha e mantém o destino.
    setSectorId(next);
    setItems([]);
    setPickerOpen(false);
    clearError("sectorId", "items");
  }

  function changeDestination(next: string) {
    setDestinationId(next);
    clearError("destinationId", "destinationOther");
  }

  // Só os campos (o rodapé é fixo) e só com o foco visível (teclado, ou um campo de texto): o clique num botão
  // que aparece em parte não pode tirá-lo de baixo do ponteiro antes de o clique terminar.
  function handleFocus(event: FocusEvent<HTMLFormElement>) {
    const target: HTMLElement = event.target;
    if (
      fieldsRef.current?.contains(target) &&
      target.matches(":focus-visible")
    ) {
      revealField(target);
    }
  }

  function togglePicker() {
    if (!pickerOpen) scrollToEnd.current = true;
    setPickerOpen(!pickerOpen);
  }

  function addItem(itemId: string) {
    const key = nextLineKey.current++;
    setItems((current) => [
      ...current,
      { key, itemId, quantity: REQUEST_ITEM_MIN_QUANTITY },
    ]);
    setPickerOpen(false);
    clearError("items");
    scrollToEnd.current = true;
    setFocusRequest({ type: "picker", lineKey: key });
  }

  function setQuantity(key: number, quantity: number) {
    setItems((current) =>
      current.map((line) => (line.key === key ? { ...line, quantity } : line)),
    );
    clearError("items");
  }

  function removeItem(key: number) {
    setItems((current) => current.filter((line) => line.key !== key));
    clearError("items");
    setFocusRequest({ type: "picker", lineKey: null });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setFieldErrors({});
    setFormError(null);

    const payload = {
      sectorId,
      destinationId: isOther ? null : destinationId,
      destinationOther: isOther ? destinationOther : "",
      description,
      items: items.map(({ itemId, quantity }) => ({ itemId, quantity })),
      originRef,
    };
    const parsed = createRequestSchema.safeParse(payload);
    if (!parsed.success) {
      showErrors(firstFieldErrors(parsed.error), null);
      return;
    }

    onPendingChange?.(true);
    const result = await run(() => createRequestAction(payload), {
      showError: false,
      success: "Solicitação criada.",
    });
    onPendingChange?.(false);
    if (result.ok) {
      onCreated(result.id);
      return;
    }
    showErrors(result.fieldErrors ?? {}, result.message);
  }

  const sectorErrorId = `${uid}-sector-error`;
  const descriptionId = `${uid}-description`;
  const itemsErrorId = `${uid}-items-error`;

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      onFocus={handleFocus}
      noValidate
      className="flex flex-col gap-[22px]"
    >
      <div
        ref={fieldsRef}
        className={cn(
          "flex flex-col gap-[22px]",
          // O campo em foco não pode parar atrás do rodapé fixo (ver `revealField`).
          "[&_:is(input,textarea,button,[data-slot=field])]:scroll-mb-28",
          // Uma só opacidade para o bloco: a dos campos desabilitados não se soma a ela.
          pending &&
            "opacity-55 [&_:is(:disabled,[data-disabled])]:opacity-100!",
        )}
      >
        {sectors !== null && (
          <Field
            data-invalid={fieldErrors.sectorId ? true : undefined}
            className={DIALOG_FIELD_CLASS}
          >
            <span className={DIALOG_LABEL_CLASS}>Setor</span>
            <ChipGroup
              label="Setor"
              value={sectorId}
              options={sectors.map((sector) => ({
                value: sector.id,
                label: sector.name,
                color: sector.color,
              }))}
              onChange={changeSector}
              disabled={pending}
              invalid={Boolean(fieldErrors.sectorId)}
              describedBy={fieldErrors.sectorId ? sectorErrorId : undefined}
            />
            {fieldErrors.sectorId && (
              <DialogFieldError id={sectorErrorId}>
                {fieldErrors.sectorId}
              </DialogFieldError>
            )}
          </Field>
        )}

        <div className="flex flex-col gap-3">
          <SelectField
            id={`${uid}-destination`}
            label="Destino"
            layout="dialog"
            picker="popup"
            value={destinationId}
            onValueChange={changeDestination}
            options={destinationOptions}
            error={fieldErrors.destinationId}
            disabled={pending}
          />

          {isOther && (
            <Field
              data-invalid={fieldErrors.destinationOther ? true : undefined}
              className={DIALOG_FIELD_CLASS}
            >
              <FieldLabel
                htmlFor={`${uid}-other`}
                className={DIALOG_LABEL_CLASS}
              >
                Qual destino?
              </FieldLabel>
              <Input
                id={`${uid}-other`}
                type="text"
                variant="surface"
                autoComplete="off"
                placeholder="Ex.: Doca 3"
                className={DIALOG_INPUT_CLASS}
                maxLength={DESTINATION_OTHER_MAX_LENGTH}
                value={destinationOther}
                disabled={pending}
                aria-invalid={fieldErrors.destinationOther ? true : undefined}
                aria-describedby={
                  fieldErrors.destinationOther
                    ? `${uid}-other-error`
                    : undefined
                }
                onChange={(event) => {
                  setDestinationOther(event.target.value);
                  clearError("destinationOther");
                }}
              />
              {fieldErrors.destinationOther && (
                <DialogFieldError id={`${uid}-other-error`}>
                  {fieldErrors.destinationOther}
                </DialogFieldError>
              )}
            </Field>
          )}
        </div>

        <Field
          data-invalid={fieldErrors.description ? true : undefined}
          className={DIALOG_FIELD_CLASS}
        >
          <FieldLabel htmlFor={descriptionId} className={DIALOG_LABEL_CLASS}>
            Descrição
          </FieldLabel>
          <Textarea
            id={descriptionId}
            variant="surface"
            rows={3}
            placeholder="Ex.: Levar 10 cintas azuis para a doca até as 20h"
            className="min-h-[104px] rounded-[16px] text-base leading-[1.45] aria-invalid:inset-ring-2 aria-invalid:inset-ring-danger-foreground md:text-base"
            maxLength={DESCRIPTION_MAX_LENGTH}
            value={description}
            disabled={pending}
            aria-invalid={fieldErrors.description ? true : undefined}
            aria-describedby={`${descriptionId}-${
              fieldErrors.description ? "error" : "help"
            } ${descriptionId}-count`}
            onChange={(event) => {
              setDescription(event.target.value);
              clearError("description");
            }}
          />
          <div className="flex items-start justify-between gap-2.5">
            <div className="min-w-0 flex-1">
              {fieldErrors.description ? (
                <DialogFieldError id={`${descriptionId}-error`}>
                  {fieldErrors.description}
                </DialogFieldError>
              ) : (
                <p id={`${descriptionId}-help`} className={DIALOG_HINT_CLASS}>
                  Obrigatória. O que precisa e para quando.
                </p>
              )}
            </div>
            <div
              id={`${descriptionId}-count`}
              className="flex-none font-mono text-[12px] leading-[normal] font-medium text-muted-foreground tabular-nums"
            >
              {`${codePointLength(description)}/${DESCRIPTION_MAX_LENGTH}`}
            </div>
          </div>
        </Field>

        <fieldset className="flex min-w-0 flex-col">
          <legend className={cn(DIALOG_LABEL_CLASS, "mb-2")}>
            Itens{" "}
            <span className="font-normal text-muted-foreground">
              (opcional)
            </span>
          </legend>
          {items.length > 0 && (
            <ul className="mb-3 flex flex-col rounded-[22px] bg-accent py-0.5">
              {items.map((line) => {
                const stock = stockById.get(line.itemId);
                return (
                  <RequestItemLine
                    key={line.key}
                    lineKey={line.key}
                    name={stock?.name ?? "Item"}
                    unit={stock?.unit ?? ""}
                    quantity={line.quantity}
                    disabled={pending}
                    onQuantityChange={(quantity) =>
                      setQuantity(line.key, quantity)
                    }
                    onRemove={() => removeItem(line.key)}
                  />
                );
              })}
            </ul>
          )}
          {sectorChoices.stockItems.length === 0 ? (
            <p className={DIALOG_HINT_CLASS}>
              Nenhum item de estoque neste setor.
            </p>
          ) : (
            <RequestItemPicker
              buttonRef={addButtonRef}
              listId={`${uid}-picker`}
              open={pickerOpen}
              disabled={pending}
              full={full}
              options={freeItems}
              describedBy={fieldErrors.items ? itemsErrorId : undefined}
              onToggle={togglePicker}
              onChoose={addItem}
            />
          )}
          {fieldErrors.items && (
            <div className="mt-2">
              <DialogFieldError id={itemsErrorId}>
                {fieldErrors.items}
              </DialogFieldError>
            </div>
          )}
        </fieldset>
      </div>

      {/* Fica à vista enquanto os campos rolam: o diálogo rola o painel inteiro, então o rodapé é `sticky`
          aqui dentro. O `-bottom-6` compensa o padding de 24 do painel. */}
      <div className="sticky -bottom-6 z-10 -mx-6 -mb-6 flex flex-col gap-3 border-t border-border bg-card px-6 pt-[18px] pb-6">
        {formError && <DialogFieldError>{formError}</DialogFieldError>}
        <Button
          type="submit"
          size="pill-lg"
          className="w-full disabled:opacity-70"
          disabled={pending}
        >
          {pending ? "Criando…" : "Criar solicitação"}
        </Button>
      </div>
    </form>
  );
}
