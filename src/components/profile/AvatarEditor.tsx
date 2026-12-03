"use client";

import { cn } from "cn";
import { Check, CircleAlert, Dices, Lock, Plus } from "lucide-react";
import { type KeyboardEvent, useEffect, useId, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  type AvatarCombo,
  isTaken,
  randomCombo,
  type StoredAvatar,
  startingCombo,
} from "@/lib/avatarParts";

import {
  AVATAR_TABS,
  type AvatarOption,
  type AvatarTab,
  avatarHint,
  avatarOptions,
  tabLabel,
} from "./avatarOptions";
import { rovingTarget } from "./roving";
import type { AvatarRendererState } from "./useAvatarRenderer";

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

const TILE_BASE =
  "relative aspect-square rounded-[20px] bg-background p-1 outline-none transition-[box-shadow,translate] focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none";

// O cartão "Avatar" da tela de Configurar perfil e do "Editar perfil" da Conta. Controlado: o rascunho
// mora em quem usa (a prévia ao lado o acompanha em tempo real); aqui só ficam a aba aberta e a
// navegação. Sem avatar mostra o convite para criar; com rascunho, as abas das partes e a grade.
export function AvatarEditor({
  draft,
  onChange,
  taken,
  teamHasAvatars,
  renderer,
}: AvatarEditorProps) {
  const titleId = useId();
  const panelId = useId();
  const [tab, setTab] = useState<AvatarTab>("hair");
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const createRef = useRef<HTMLButtonElement>(null);
  // Criar e Remover trocam o convite pelas abas (e vice-versa): o botão apertado desmonta e o foco cairia
  // no <body>. Quem apertou deixa aqui para onde o foco vai assim que a troca chega à tela.
  const focusAfterSwap = useRef<"tab" | "create" | null>(null);

  const empty = draft === null;
  const draftTaken = draft !== null && isTaken(draft, taken);
  const options = draft === null ? [] : avatarOptions(tab, draft, taken);
  const blockedCount = options.filter((option) => option.taken).length;

  // Só a troca entre "sem avatar" e "com avatar" move o foco; escolher uma opção não passa por aqui.
  useEffect(() => {
    const target = focusAfterSwap.current;
    focusAfterSwap.current = null;
    if (target === "tab" && !empty) {
      const index = AVATAR_TABS.findIndex(({ key }) => key === "hair");
      tabRefs.current[index]?.focus();
    } else if (target === "create" && empty) {
      createRef.current?.focus();
    }
  }, [empty]);

  function create() {
    setTab("hair");
    focusAfterSwap.current = "tab";
    onChange(startingCombo(Math.random, taken));
  }

  function remove() {
    focusAfterSwap.current = "create";
    onChange(null);
  }

  function moveTab(event: KeyboardEvent, index: number) {
    const target = rovingTarget(
      event.key,
      index,
      AVATAR_TABS.map(() => false),
      "horizontal",
    );
    if (target === null) return;
    event.preventDefault();
    const next = AVATAR_TABS[target];
    if (next) setTab(next.key);
    tabRefs.current[target]?.focus();
  }

  function moveOption(event: KeyboardEvent, index: number) {
    const target = rovingTarget(
      event.key,
      index,
      options.map((option) => option.taken),
    );
    if (target === null) return;
    event.preventDefault();
    const next = options[target];
    if (next) onChange(next.combo);
    optionRefs.current[target]?.focus();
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
              <output
                data-state={draftTaken ? "taken" : "available"}
                className={cn(
                  "inline-flex h-[30px] items-center gap-[7px] rounded-full pr-[13px] pl-2.5 text-[13.5px] font-semibold whitespace-nowrap",
                  draftTaken
                    ? "bg-danger text-danger-foreground"
                    : "bg-success text-success-foreground",
                )}
              >
                {draftTaken ? (
                  <Lock
                    aria-hidden="true"
                    strokeWidth={2.4}
                    className="size-[15px]"
                  />
                ) : (
                  <Check
                    aria-hidden="true"
                    strokeWidth={2.4}
                    className="size-[15px]"
                  />
                )}
                {draftTaken
                  ? "Rosto em uso: troque o fundo"
                  : "Combinação disponível"}
              </output>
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
              ref={createRef}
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
          <div className="flex flex-col gap-3.5">
            <div
              role="tablist"
              aria-label="Partes do avatar"
              className="-mx-1 -my-1 flex flex-wrap gap-1.5 px-1 py-1 max-md:flex-nowrap max-md:overflow-x-auto [scrollbar-width:none]"
            >
              {AVATAR_TABS.map(({ key, label }, index) => {
                const selected = key === tab;
                return (
                  <button
                    key={key}
                    ref={(element) => {
                      tabRefs.current[index] = element;
                    }}
                    type="button"
                    role="tab"
                    id={`${panelId}-tab-${key}`}
                    aria-selected={selected}
                    aria-controls={`${panelId}-panel`}
                    data-attention={key === "bg" && draftTaken ? "" : undefined}
                    tabIndex={selected ? 0 : -1}
                    onClick={() => setTab(key)}
                    onKeyDown={(event) => moveTab(event, index)}
                    className={cn(
                      "inline-flex h-10 flex-none items-center gap-[7px] rounded-full px-[15px] font-heading text-sm font-bold whitespace-nowrap outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 max-md:h-11 motion-reduce:transition-none",
                      selected
                        ? "bg-primary text-primary-foreground"
                        : "bg-accent text-foreground",
                    )}
                  >
                    {label}
                    {key === "bg" && draftTaken ? (
                      <>
                        <span
                          aria-hidden="true"
                          className="size-2 rounded-full bg-danger-foreground"
                        />
                        <span className="sr-only">, precisa de atenção</span>
                      </>
                    ) : null}
                  </button>
                );
              })}
            </div>

            <div
              role="tabpanel"
              id={`${panelId}-panel`}
              aria-labelledby={`${panelId}-tab-${tab}`}
            >
              <div
                role="radiogroup"
                aria-label={tabLabel(tab)}
                className="grid grid-cols-[repeat(auto-fill,minmax(84px,1fr))] gap-2.5 max-md:grid-cols-[repeat(auto-fill,minmax(72px,1fr))]"
              >
                {options.map((option, index) => (
                  // biome-ignore lint/a11y/useSemanticElements: o tile é um botão com a prévia do avatar dentro (e o selo "EM USO"); um <input type="radio"> não comporta conteúdo
                  <button
                    key={option.id}
                    ref={(element) => {
                      optionRefs.current[index] = element;
                    }}
                    type="button"
                    role="radio"
                    aria-checked={option.checked}
                    aria-disabled={option.taken}
                    aria-label={option.label}
                    tabIndex={option.checked ? 0 : -1}
                    onClick={() => {
                      if (!option.taken) onChange(option.combo);
                    }}
                    onKeyDown={(event) => moveOption(event, index)}
                    className={cn(
                      TILE_BASE,
                      option.taken && "cursor-not-allowed",
                      option.checked
                        ? "bg-accent ring-2 ring-foreground ring-inset focus-visible:ring-foreground"
                        : !option.taken &&
                            "hover:-translate-y-px hover:ring-2 hover:ring-border hover:ring-inset motion-reduce:hover:translate-y-0",
                    )}
                  >
                    <Tile option={option} tab={tab} renderer={renderer} />
                    {option.taken ? (
                      <span
                        data-slot="avatar-tile-taken"
                        className="absolute inset-0 flex flex-col items-center justify-center gap-1 rounded-[20px] text-foreground"
                      >
                        <span className="grid size-[30px] place-items-center rounded-full bg-background">
                          <Lock
                            aria-hidden="true"
                            strokeWidth={2.4}
                            className="size-3.5"
                          />
                        </span>
                        <span className="inline-flex h-[18px] items-center rounded-full bg-background px-[7px] font-mono text-[10px] font-medium tracking-[0.03em] whitespace-nowrap">
                          EM USO
                        </span>
                      </span>
                    ) : null}
                    {option.none && !option.taken ? (
                      <span className="absolute top-2 left-1/2 inline-flex h-5 -translate-x-1/2 items-center rounded-full bg-card px-2 font-mono text-[10.5px] font-medium whitespace-nowrap">
                        Sem
                      </span>
                    ) : null}
                    {option.checked ? (
                      <span className="absolute -top-1 -right-1 grid size-6 place-items-center rounded-full bg-primary text-primary-foreground ring-[3px] ring-card">
                        <Check
                          aria-hidden="true"
                          strokeWidth={3}
                          className="size-[13px]"
                        />
                      </span>
                    ) : null}
                  </button>
                ))}
              </div>
            </div>

            {renderer.status === "error" ? (
              <p
                role="alert"
                className="flex items-start gap-2 text-sm leading-[1.45] text-danger-foreground"
              >
                <CircleAlert
                  aria-hidden="true"
                  strokeWidth={2.4}
                  className="mt-0.5 size-4 shrink-0"
                />
                Não foi possível carregar as imagens do avatar. Recarregue a
                página.
              </p>
            ) : null}

            <p
              data-slot="avatar-hint"
              className="text-[13px] leading-normal text-muted-foreground"
            >
              {avatarHint(tab, blockedCount)}
            </p>
          </div>
        )}
      </Card>
    </section>
  );
}

// O desenho de dentro do tile: a cor sólida (fundo) ou o avatar inteiro com aquela variante. O avatar é
// desenhado depois da hidratação (o DiceBear vem num pedaço à parte), então até lá fica o esqueleto.
function Tile({
  option,
  tab,
  renderer,
}: {
  option: AvatarOption;
  tab: AvatarTab;
  renderer: AvatarRendererState;
}) {
  const dim = option.taken ? "opacity-[.32] grayscale" : "";
  if (tab === "bg") {
    return (
      <span
        aria-hidden="true"
        className={cn("block size-full rounded-2xl", dim)}
        style={{ backgroundColor: `#${option.combo.bg}` }}
      />
    );
  }
  if (renderer.status !== "ready") {
    return <Skeleton aria-hidden="true" className="size-full rounded-2xl" />;
  }
  return (
    // biome-ignore lint/performance/noImgElement: data URI de SVG desenhado no cliente; next/image não otimiza SVG
    <img
      src={renderer.render(option.combo)}
      alt=""
      draggable={false}
      className={cn("block size-full rounded-2xl", dim)}
    />
  );
}
