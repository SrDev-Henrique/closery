"use client";

import { Popover } from "@base-ui/react/popover";
import { cn } from "cn";
import {
  ChevronDown,
  ChevronRight,
  Copy,
  ExternalLink,
  Moon,
  SlidersHorizontal,
  Sun,
} from "lucide-react";
import type { HTMLMotionProps } from "motion/react";
import * as m from "motion/react-m";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Segmented, type SegmentedOption } from "@/components/ui/segmented";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { popupMotion } from "@/lib/motion";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";
import { useTheme } from "@/lib/useTheme";

// O painel de Tweaks do app visual (só existe para a Ana, no banco visual: ver VisualTweaksGate). Um botão
// flutuante abre um painel não modal; as telas vêm em pastas (o manifesto do processo local, buscado ao
// abrir) e escolher um estado pede ao processo local (`bun run visual:tweaks`, porta 3203) que o aplique no
// banco visual; com o caminho que ele devolve, o app navega para lá. Cliente fino: só fala HTTP, nenhum
// código de seed passa por aqui. O conteúdo só monta com o painel aberto (nada de id gerado no cliente em
// página já hidratada). O botão e o painel levam `data-visual-tweaks`: as ferramentas de captura (pares,
// auditoria) podem esconder `[data-visual-tweaks]` para o painel não entrar nas imagens.

type TweakState = { id: string; label: string; seed: string };
type TweakScreen = { id: string; label: string; states: TweakState[] };
type TweakLink = { label: string; path: string; note: string | null };
type TweakGroup = {
  id: string;
  label: string;
  screens: TweakScreen[];
  links: TweakLink[];
};

// O que a pessoa lê quando algo dá errado: o servidor fora do ar (rede) ou a resposta curta dele.
type Problem = { kind: "offline" } | { kind: "message"; text: string };

const OFFLINE: Problem = { kind: "offline" };
const OFFLINE_TEXT =
  "O processo de tweaks não responde. Rode bun run visual:tweaks.";
const MAX_MESSAGE = 160;

// Prazo de cada pedido: um servidor travado não pode deixar o painel em "Aplicando…" para sempre. O apply
// roda o seed numa transação (segundos); o manifesto é só leitura. Estourar o prazo é "não responde".
const MANIFEST_TIMEOUT_MS = 15_000;
const APPLY_TIMEOUT_MS = 60_000;

const THEME_OPTIONS: readonly SegmentedOption[] = [
  { id: "light", name: "Tema claro", label: "Claro", icon: Sun },
  { id: "dark", name: "Tema escuro", label: "Escuro", icon: Moon },
];

// ----- A resposta do processo local, lida com desconfiança (ela é só dado) -----

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function text(value: unknown): string | null {
  return typeof value === "string" && value !== "" ? value : null;
}

// Só caminho do próprio app: começa com uma barra e não vira outro endereço (`//host`, `/\host`).
function isAppPath(value: unknown): value is string {
  return typeof value === "string" && /^\/(?![/\\])\S*$/.test(value);
}

function parseState(value: unknown): TweakState | null {
  if (!isRecord(value)) return null;
  const id = text(value.id);
  const label = text(value.label);
  const seed = text(value.seed);
  return id && label && seed ? { id, label, seed } : null;
}

function parseScreen(value: unknown): TweakScreen | null {
  if (!isRecord(value)) return null;
  const id = text(value.id);
  const label = text(value.label);
  if (!id || !label || !Array.isArray(value.states)) return null;
  const states = value.states.flatMap((entry) => parseState(entry) ?? []);
  return { id, label, states };
}

function parseLink(value: unknown): TweakLink | null {
  if (!isRecord(value)) return null;
  const label = text(value.label);
  if (!label || !isAppPath(value.path)) return null;
  return { label, path: value.path, note: text(value.note) };
}

/** `null` quando o corpo não tem a forma do manifesto; entradas malformadas só ficam de fora. */
function parseManifest(body: unknown): TweakGroup[] | null {
  if (!isRecord(body) || !Array.isArray(body.groups)) return null;
  return body.groups.flatMap((entry): TweakGroup[] => {
    if (!isRecord(entry)) return [];
    const id = text(entry.id);
    const label = text(entry.label);
    if (!id || !label) return [];
    const screens = Array.isArray(entry.screens)
      ? entry.screens.flatMap((screen) => parseScreen(screen) ?? [])
      : [];
    const links = Array.isArray(entry.links)
      ? entry.links.flatMap((link) => parseLink(link) ?? [])
      : [];
    return [{ id, label, screens, links }];
  });
}

function messageOf(body: unknown, fallback: string): Problem {
  const error = isRecord(body) ? text(body.error) : null;
  return { kind: "message", text: (error ?? fallback).slice(0, MAX_MESSAGE) };
}

/** A mensagem curta do problema, em texto puro (o toast usa a mesma do alerta). */
function problemText(problem: Problem): string {
  return problem.kind === "offline" ? OFFLINE_TEXT : problem.text;
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

// Sem cookie para o processo local (o cookie do app não é isolado por porta) e sem cache.
function tweaksFetch(
  url: string,
  token: string,
  route: "/manifest" | "/apply",
  init: { body?: string; signal?: AbortSignal },
): Promise<Response> {
  return fetch(`${url}${route}`, {
    method: init.body === undefined ? "GET" : "POST",
    headers: {
      "x-tweaks-token": token,
      ...(init.body === undefined
        ? {}
        : { "content-type": "application/json" }),
    },
    body: init.body,
    signal: init.signal,
    cache: "no-store",
    credentials: "omit",
  });
}

type ManifestResult =
  | { kind: "groups"; groups: TweakGroup[] }
  | { kind: "problem"; problem: Problem };

type ApplyResult =
  | { kind: "applied"; path: string }
  | { kind: "problem"; problem: Problem };

// Os dois pedidos nunca lançam: rede fora do ar vira o problema "offline" e a resposta do servidor, a
// mensagem curta dele. (Ficam fora do componente: o React Compiler não compila `try` com `finally`.)
async function requestManifest(
  url: string,
  token: string,
  signal: AbortSignal,
): Promise<ManifestResult> {
  try {
    const response = await tweaksFetch(url, token, "/manifest", {
      signal: AbortSignal.any([
        signal,
        AbortSignal.timeout(MANIFEST_TIMEOUT_MS),
      ]),
    });
    const body = await readJson(response);
    if (!response.ok) {
      return {
        kind: "problem",
        problem: messageOf(body, "O processo de tweaks recusou o pedido."),
      };
    }
    const groups = parseManifest(body);
    if (groups === null) {
      return {
        kind: "problem",
        problem: messageOf(null, "Resposta inesperada do processo de tweaks."),
      };
    }
    return { kind: "groups", groups };
  } catch {
    return { kind: "problem", problem: OFFLINE };
  }
}

async function requestApply(
  url: string,
  token: string,
  seed: string,
): Promise<ApplyResult> {
  try {
    const response = await tweaksFetch(url, token, "/apply", {
      body: JSON.stringify({ seed }),
      signal: AbortSignal.timeout(APPLY_TIMEOUT_MS),
    });
    const body = await readJson(response);
    const path = isRecord(body) ? body.path : undefined;
    if (response.ok && isRecord(body) && body.ok === true && isAppPath(path)) {
      return { kind: "applied", path };
    }
    return {
      kind: "problem",
      problem: messageOf(body, "O processo de tweaks não aplicou o estado."),
    };
  } catch {
    return { kind: "problem", problem: OFFLINE };
  }
}

// ----- As peças do painel -----

function ProblemAlert({ problem }: { problem: Problem }) {
  return (
    <p
      role="alert"
      className="rounded-[14px] bg-danger px-3.5 py-2.5 font-heading text-sm leading-[normal] font-bold text-danger-foreground"
    >
      {problem.kind === "offline" ? (
        <>
          O processo de tweaks não responde. Rode{" "}
          <code className="font-mono text-[13px]">bun run visual:tweaks</code>.
        </>
      ) : (
        problem.text
      )}
    </p>
  );
}

function StateButton({
  state,
  applying,
  onApply,
}: {
  state: TweakState;
  /** O id do estado que está sendo aplicado (ou `null`). */
  applying: string | null;
  onApply: (state: TweakState) => void;
}) {
  const busy = applying === state.id;
  return (
    <Button
      type="button"
      variant="surface"
      size="pill-sm"
      aria-disabled={applying !== null || undefined}
      aria-busy={busy || undefined}
      onClick={() => onApply(state)}
      className={cn(
        "h-auto min-h-11 w-full justify-start py-2 text-left whitespace-normal",
        applying !== null && !busy && "opacity-60",
      )}
    >
      {busy ? "Aplicando…" : state.label}
    </Button>
  );
}

function PublicLink({ link }: { link: TweakLink }) {
  async function copy() {
    try {
      const address = new URL(link.path, window.location.origin).toString();
      await navigator.clipboard.writeText(address);
      toast.success("Endereço copiado.");
    } catch {
      toast.error("Não foi possível copiar o endereço.");
    }
  }

  return (
    <li className="flex items-center gap-2">
      <a
        href={link.path}
        target="_blank"
        rel="noopener"
        className="flex min-h-11 min-w-0 flex-1 flex-col justify-center rounded-[14px] bg-card px-3.5 py-1.5 font-heading text-sm leading-[normal] font-bold outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <span className="flex items-center gap-1.5">
          {link.label}
          <ExternalLink aria-hidden="true" className="size-3.5 flex-none" />
          <span className="sr-only">(abre em outra aba)</span>
        </span>
        {link.note !== null && (
          <span className="font-sans text-xs leading-snug font-normal text-muted-foreground">
            {link.note}
          </span>
        )}
      </a>
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              type="button"
              variant="surface"
              size="icon-pill"
              aria-label={`Copiar endereço de ${link.label}`}
              onClick={copy}
            />
          }
        >
          <Copy aria-hidden="true" />
        </TooltipTrigger>
        <TooltipContent>Copiar endereço</TooltipContent>
      </Tooltip>
    </li>
  );
}

function Folder({
  group,
  open,
  onOpenChange,
  applying,
  onApply,
}: {
  group: TweakGroup;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  applying: string | null;
  onApply: (state: TweakState) => void;
}) {
  return (
    <details
      open={open}
      onToggle={(event) => onOpenChange(event.currentTarget.open)}
      className="group rounded-[18px] bg-accent"
    >
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-[18px] px-4 font-heading text-[15px] leading-[normal] font-bold outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
        {group.label}
        <ChevronRight
          aria-hidden="true"
          className="size-4 flex-none group-open:hidden"
        />
        <ChevronDown
          aria-hidden="true"
          className="hidden size-4 flex-none group-open:block"
        />
      </summary>
      <div className="flex flex-col gap-3.5 px-2.5 pt-1 pb-3">
        {group.screens.map((screen) => (
          <fieldset
            key={screen.id}
            className="m-0 flex min-w-0 flex-col gap-1.5 border-0 p-0"
          >
            <legend className="mb-1.5 px-1.5 font-mono text-[11px] leading-[normal] font-medium tracking-[0.66px] text-muted-foreground uppercase">
              {screen.label}
            </legend>
            {screen.states.map((state) => (
              <StateButton
                key={state.id}
                state={state}
                applying={applying}
                onApply={onApply}
              />
            ))}
          </fieldset>
        ))}
        {group.links.length > 0 && (
          <ul className="flex flex-col gap-1.5">
            {group.links.map((link) => (
              <PublicLink key={link.path} link={link} />
            ))}
          </ul>
        )}
      </div>
    </details>
  );
}

// ----- O painel -----

export function VisualTweaks({ url, token }: { url: string; token: string }) {
  const reduce = usePrefersReducedMotion();
  const popup = popupMotion(reduce);
  const { theme, setTheme } = useTheme();

  const [open, setOpen] = useState(false);
  const [groups, setGroups] = useState<TweakGroup[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [applying, setApplying] = useState<string | null>(null);
  const [folder, setFolder] = useState<string | null>(null);
  // Segura o clique repetido no mesmo instante (o estado só muda no próximo render).
  const applyingRef = useRef(false);
  const manifestRequest = useRef<AbortController | null>(null);

  useEffect(() => () => manifestRequest.current?.abort(), []);

  // O alerta fica no topo do painel, que rola: o toast garante que o erro não passe despercebido.
  function fail(next: Problem) {
    setProblem(next);
    toast.error(problemText(next));
  }

  async function loadManifest() {
    manifestRequest.current?.abort();
    const controller = new AbortController();
    manifestRequest.current = controller;
    setLoading(true);
    setProblem(null);
    const result = await requestManifest(url, token, controller.signal);
    if (controller.signal.aborted) return;
    setLoading(false);
    if (result.kind === "problem") fail(result.problem);
    else setGroups(result.groups);
  }

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (next) void loadManifest();
  }

  async function apply(state: TweakState) {
    if (applyingRef.current) return;
    applyingRef.current = true;
    setApplying(state.id);
    setProblem(null);
    const result = await requestApply(url, token, state.seed);
    applyingRef.current = false;
    setApplying(null);
    if (result.kind === "problem") {
      fail(result.problem);
      return;
    }
    setOpen(false);
    // Navegação de DOCUMENTO, como o `page.goto` das ferramentas de captura: o estado novo sai do banco e
    // o cliente não guarda nada do anterior (a navegação do Next reaproveitaria o estado de cliente, e a
    // rota interceptada de uma solicitação abriria o Sheet em vez da página). No mesmo endereço, recarrega.
    const here = `${window.location.pathname}${window.location.search}`;
    if (result.path === here) window.location.reload();
    else window.location.assign(result.path);
  }

  return (
    <Popover.Root open={open} onOpenChange={handleOpenChange}>
      <Popover.Trigger
        render={
          <Button
            variant="default"
            size="pill-sm"
            data-visual-tweaks="trigger"
            className="fixed right-4 bottom-[var(--toast-offset,16px)] z-40 shadow-menu"
          />
        }
      >
        <SlidersHorizontal aria-hidden="true" />
        Tweaks
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner
          side="top"
          align="end"
          sideOffset={8}
          collisionPadding={8}
          className="z-50"
        >
          <Popover.Popup
            data-slot="visual-tweaks-panel"
            data-visual-tweaks="panel"
            className="flex max-h-[min(640px,var(--available-height))] w-[360px] max-w-[calc(100vw-16px)] origin-[var(--transform-origin)] flex-col gap-3.5 overflow-y-auto overscroll-contain rounded-[22px] bg-menu p-4 text-foreground shadow-menu outline-none"
            render={(popupProps) => (
              <m.div
                {...(popupProps as HTMLMotionProps<"div">)}
                initial={popup.initial}
                animate={open ? popup.open : popup.closed}
              />
            )}
          >
            <div className="flex flex-col gap-1">
              <Popover.Title className="font-heading text-lg leading-[normal] font-black">
                Tweaks
              </Popover.Title>
              <Popover.Description className="text-[13px] leading-snug text-muted-foreground">
                Escolha a tela e o estado: o app visual vai para lá com os dados
                dele. Só aparecem estados da Ana; para ver o colega, entre como
                Diego.
              </Popover.Description>
            </div>

            <Segmented
              label="Tema"
              size="sm"
              options={THEME_OPTIONS}
              value={theme}
              onValueChange={(id) =>
                setTheme(id === "light" ? "light" : "dark")
              }
              className="w-full bg-accent"
            />

            {problem !== null && <ProblemAlert problem={problem} />}

            {groups === null && loading && (
              <output className="px-1 text-sm leading-[normal] text-muted-foreground">
                Carregando as telas…
              </output>
            )}

            {groups?.length === 0 && (
              <p className="px-1 text-sm leading-[normal] text-muted-foreground">
                O processo de tweaks não tem telas para mostrar.
              </p>
            )}

            {groups !== null && groups.length > 0 && (
              <div className="flex flex-col gap-2">
                {groups.map((group) => (
                  <Folder
                    key={group.id}
                    group={group}
                    open={folder === group.id}
                    onOpenChange={(next) =>
                      setFolder((current) =>
                        next ? group.id : current === group.id ? null : current,
                      )
                    }
                    applying={applying}
                    onApply={apply}
                  />
                ))}
              </div>
            )}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
