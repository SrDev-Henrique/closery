"use client";

import { Copy, Pencil, Plus } from "lucide-react";
import { type FormEvent, type RefObject, useId, useRef, useState } from "react";

import {
  DIALOG_HINT_CLASS,
  DialogFieldError,
} from "@/components/admin/dialogField";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  DEFAULT_UNIT,
  ITEM_KIND_HELP,
  ITEM_KIND_LABELS,
  type UnitChoice,
} from "@/features/admin/itemOptions";
import { normalizeName } from "@/features/admin/names";
import {
  copyItemsAction,
  createItemAction,
} from "@/features/onboarding/actions";
import type { SetupItem, SetupSector } from "@/features/onboarding/snapshot";
import type { ItemKind } from "@/lib/itemKinds";
import { pluralize } from "@/lib/plural";
import { cn } from "@/lib/utils";

import { KindField, LabeledInput, UnitField } from "./setupFields";
import { copySourceFor, formatUnit } from "./setupRules";
import {
  RemoveRowButton,
  RowIconButton,
  SectorTabs,
  SetupEmpty,
} from "./setupUi";
import {
  copiedMessage,
  itemNameTakenMessage,
  REQUIRED_MESSAGES,
} from "./stepCopy";
import { InactiveItems } from "./TourInactive";
import { useTour } from "./tourContext";
import type { SetupRun } from "./useSetupRunner";

type StepItemsProps = {
  sectors: readonly SetupSector[];
  items: readonly SetupItem[];
  truncated: boolean;
  selectedId: string | null;
  onSelectSector: (sectorId: string) => void;
  run: SetupRun;
  onEdit: (item: SetupItem, sector: SetupSector) => void;
  onDelete: (item: SetupItem, sector: SetupSector) => void;
};

// O chip do tipo: Controle em `info`, Estoque em `success` (o texto diz tudo; a cor é reforço).
const KIND_CHIP: Record<ItemKind, string> = {
  control: "bg-info text-info-foreground",
  stock: "bg-success text-success-foreground",
};

// Etapa 3: abas de setor e, no painel do setor escolhido, o formulário de item novo (nome, tipo e unidade), a
// lista e, se o setor não tem nenhum, o vazio com a cópia dos itens de outro setor.
export function StepItems({
  sectors,
  items,
  truncated,
  selectedId,
  onSelectSector,
  run,
  onEdit,
  onDelete,
}: StepItemsProps) {
  const sector = sectors.find((candidate) => candidate.id === selectedId);
  const total = sectors.reduce((sum, item) => sum + item.itemCount, 0);

  if (!sector) return <SetupEmpty>Cadastre um setor para começar.</SetupEmpty>;

  return (
    <div className="flex flex-col gap-4">
      <SectorTabs
        sectors={sectors}
        selectedId={sector.id}
        onSelect={onSelectSector}
        countOf={(item) => item.itemCount}
        countLabel={(count) => pluralize(count, "item", "itens")}
        label="Setores"
      >
        <ItemsPanel
          key={sector.id}
          sector={sector}
          sectors={sectors}
          items={items.filter((item) => item.sectorId === sector.id)}
          run={run}
          onEdit={(item) => onEdit(item, sector)}
          onDelete={(item) => onDelete(item, sector)}
        />
      </SectorTabs>
      {truncated && (
        <p className="text-[13.5px] text-muted-foreground">
          Mostrando {items.length} de {total} itens.
        </p>
      )}
    </div>
  );
}

function ItemsPanel({
  sector,
  sectors,
  items,
  run,
  onEdit,
  onDelete,
}: {
  sector: SetupSector;
  sectors: readonly SetupSector[];
  items: readonly SetupItem[];
  run: SetupRun;
  onEdit: (item: SetupItem) => void;
  onDelete: (item: SetupItem) => void;
}) {
  const nameRef = useRef<HTMLInputElement>(null);
  const [copying, setCopying] = useState(false);
  // No tour da demonstração a cópia entre setores não existe (como excluir, só vale antes de concluir).
  const tour = useTour() !== null;
  const source = tour ? null : copySourceFor(sectors, sector.id, "items");

  async function copy() {
    if (!source || copying) return;
    setCopying(true);
    const result = await run(
      () => copyItemsAction({ fromSectorId: source.id, toSectorId: sector.id }),
      { success: (result) => copiedMessage(result.count, "itens") },
    );
    setCopying(false);
    // O botão de copiar some quando os itens chegam: o foco vai ao campo "Nome" do formulário, não ao body.
    if (result.ok) nameRef.current?.focus();
  }

  return (
    <Card variant="panel" className="gap-5">
      <ItemAddForm sector={sector} run={run} nameRef={nameRef} />
      {items.length === 0 ? (
        <SetupEmpty
          action={
            source ? (
              <Button
                type="button"
                variant="accent"
                size="pill-sm"
                disabled={copying}
                onClick={copy}
              >
                <Copy aria-hidden="true" strokeWidth={2.2} />
                {`Copiar os itens de ${source.name}`}
              </Button>
            ) : undefined
          }
        >
          {`Nenhum item em ${sector.name}.`}
        </SetupEmpty>
      ) : (
        <ul aria-label={`Itens de ${sector.name}`} className="flex flex-col">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex items-center gap-3.5 border-t border-border py-3.5 first:border-t-0"
            >
              <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
                <p className="font-heading text-base leading-[1.3] font-semibold break-words">
                  {item.name}
                </p>
                <span
                  className={cn(
                    "rounded-full px-2.5 py-[3px] font-mono text-[11px] leading-4 font-medium tracking-[0.06em] uppercase",
                    KIND_CHIP[item.kind],
                  )}
                >
                  {ITEM_KIND_LABELS[item.kind]}
                </span>
                <span className="text-[14.5px] text-muted-foreground">
                  {formatUnit(item.unit)}
                </span>
              </div>
              <div className="flex flex-none gap-2">
                <RowIconButton
                  label={`Editar ${item.name}`}
                  icon={Pencil}
                  onClick={() => onEdit(item)}
                />
                <RemoveRowButton
                  name={item.name}
                  onClick={() => onDelete(item)}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
      <InactiveItems sectorId={sector.id} />
    </Card>
  );
}

// O formulário do item: o tipo e a unidade já vêm marcados (Controle e Unidade, os mais comuns) e ficam como
// estão ao adicionar, para quem cadastra vários do mesmo tipo; só o nome volta vazio, com o foco.
function ItemAddForm({
  sector,
  run,
  nameRef,
}: {
  sector: SetupSector;
  run: SetupRun;
  /** O campo "Nome": o painel o guarda para devolver o foco a ele depois de copiar os itens. */
  nameRef: RefObject<HTMLInputElement | null>;
}) {
  const uid = useId();
  const [name, setName] = useState("");
  const [kind, setKind] = useState<ItemKind>("control");
  const [unit, setUnit] = useState<UnitChoice>(DEFAULT_UNIT);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    if (normalizeName(name) === "") {
      setError(REQUIRED_MESSAGES.item);
      nameRef.current?.focus();
      return;
    }
    setError(null);
    setSending(true);
    const result = await run(
      () =>
        createItemAction({
          sectorId: sector.id,
          name,
          unitChoice: unit,
          unitOther: "",
          kind,
        }),
      { showError: false },
    );
    setSending(false);
    if (!result.ok) {
      setError(
        result.code === "NAME_TAKEN"
          ? itemNameTakenMessage(sector.name)
          : (result.fieldErrors?.name ?? result.message),
      );
      nameRef.current?.focus();
      return;
    }
    setName("");
    nameRef.current?.focus();
  }

  const errorId = `${uid}-name-error`;

  return (
    <form
      onSubmit={submit}
      noValidate
      aria-label={`Novo item em ${sector.name}`}
      data-slot="setup-add-form"
      className="flex flex-col gap-3"
    >
      <div className="grid grid-cols-1 items-end gap-3 @min-[780px]/setup:grid-cols-[minmax(0,1.3fr)_auto_minmax(0,0.9fr)_auto]">
        <LabeledInput
          label="Nome do item"
          value={name}
          onChange={(next) => {
            setName(next);
            setError(null);
          }}
          placeholder="Ex.: Redes danificadas"
          inputRef={nameRef}
          error={error}
          errorId={errorId}
          showError={false}
        />
        <KindField value={kind} onChange={setKind} showHelp={false} />
        <UnitField value={unit} onChange={setUnit} />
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
      <p className={DIALOG_HINT_CLASS}>{ITEM_KIND_HELP[kind]}</p>
    </form>
  );
}
