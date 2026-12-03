"use client";

import { cn } from "cn";
import { Check, CircleAlert, Lock } from "lucide-react";
import { type KeyboardEvent, useEffect, useId, useRef, useState } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import {
  type AvatarCombo,
  isTaken,
  type StoredAvatar,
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

type AvatarPickerProps = {
  /** O avatar em montagem (nunca vazio: sem avatar não há o que escolher). */
  draft: AvatarCombo;
  onChange: (next: AvatarCombo) => void;
  /** As combinações de outras pessoas, já com as que o servidor recusou nesta sessão. */
  taken: readonly StoredAvatar[];
  renderer: AvatarRendererState;
  /**
   * Onde o seletor mora: `card` é o cartão "Avatar" do Configurar perfil (tiles no fundo da página, sobre o
   * cartão); `dialog` é o corpo do diálogo da Conta (tiles em `card`, sobre o fundo da página, com a grade
   * rolando por conta própria no desktop e a página toda rolando no celular).
   */
  layout?: "card" | "dialog";
  /** Leva o foco à primeira aba ao montar: o botão que trouxe o seletor para a tela (Criar avatar) saiu dela. */
  autoFocusTab?: boolean;
};

// As classes de cada lugar onde o seletor mora. O que muda é só a casca: a cor dos tiles e das abas (o
// seletor tem de se separar do fundo onde está), o tamanho da grade e a rolagem. A lógica é uma só.
const LAYOUT = {
  card: {
    root: "flex flex-col gap-3.5",
    tabs: "-mx-1 -my-1 flex flex-wrap gap-1.5 px-1 py-1 max-md:flex-nowrap max-md:overflow-x-auto [scrollbar-width:none]",
    tab: "bg-accent text-foreground",
    body: "flex flex-col gap-3.5",
    grid: "grid-cols-[repeat(auto-fill,minmax(84px,1fr))] max-md:grid-cols-[repeat(auto-fill,minmax(72px,1fr))]",
    tile: "bg-background",
    badge: "ring-card",
    hint: "",
  },
  dialog: {
    root: "flex min-w-0 flex-col md:min-h-0 md:flex-1",
    tabs: "flex flex-none flex-wrap gap-1.5 px-6 pt-5 pb-3 max-md:sticky max-md:top-0 max-md:z-[2] max-md:flex-nowrap max-md:overflow-x-auto max-md:bg-background max-md:px-4 max-md:py-2.5 [scrollbar-width:none]",
    tab: "bg-card text-foreground",
    body: "flex flex-col gap-4 px-6 pt-1.5 pb-6 max-md:px-4 max-md:pt-1 max-md:pb-5 md:min-h-0 md:flex-1 md:overflow-y-auto",
    grid: "grid-cols-[repeat(auto-fill,minmax(92px,1fr))] max-md:grid-cols-[repeat(auto-fill,minmax(82px,1fr))]",
    tile: "bg-card",
    badge: "ring-background",
    hint: "px-0.5",
  },
} as const;

const TILE_BASE =
  "relative aspect-square rounded-[20px] p-1 outline-none transition-[box-shadow,translate] focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none";

// O seletor do avatar: as abas das partes (as oito do rosto e o Fundo) e a grade de opções de cada uma, com as
// cores que outras pessoas já usam bloqueadas ("EM USO"). Controlado: o rascunho mora em quem usa; aqui ficam
// só a aba aberta e a navegação por teclado (tabindex itinerante: cada grupo é uma parada de Tab, as setas
// andam dentro dele). É o miolo comum do `AvatarEditor` (Configurar perfil) e do diálogo da Conta.
export function AvatarPicker({
  draft,
  onChange,
  taken,
  renderer,
  layout = "card",
  autoFocusTab = false,
}: AvatarPickerProps) {
  const panelId = useId();
  const [tab, setTab] = useState<AvatarTab>("hair");
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const classes = LAYOUT[layout];

  const draftTaken = isTaken(draft, taken);
  const options = avatarOptions(tab, draft, taken);
  const blockedCount = options.filter((option) => option.taken).length;

  useEffect(() => {
    if (autoFocusTab) tabRefs.current[0]?.focus();
  }, [autoFocusTab]);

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
    <div
      data-slot="avatar-picker"
      data-layout={layout}
      className={classes.root}
    >
      <div
        role="tablist"
        aria-label="Partes do avatar"
        className={classes.tabs}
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
                selected ? "bg-primary text-primary-foreground" : classes.tab,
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

      <div className={classes.body}>
        <div
          role="tabpanel"
          id={`${panelId}-panel`}
          aria-labelledby={`${panelId}-tab-${tab}`}
        >
          <div
            role="radiogroup"
            aria-label={tabLabel(tab)}
            className={cn("grid gap-2.5", classes.grid)}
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
                  classes.tile,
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
                  <span
                    className={cn(
                      "absolute -top-1 -right-1 grid size-6 place-items-center rounded-full bg-primary text-primary-foreground ring-[3px]",
                      classes.badge,
                    )}
                  >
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
            Não foi possível carregar as imagens do avatar. Recarregue a página.
          </p>
        ) : null}

        <p
          data-slot="avatar-hint"
          className={cn(
            "text-[13px] leading-normal text-muted-foreground",
            classes.hint,
          )}
        >
          {avatarHint(tab, blockedCount)}
        </p>
      </div>
    </div>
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
