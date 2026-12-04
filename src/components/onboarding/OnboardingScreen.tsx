"use client";

import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CloudCheck,
  Info,
  LoaderCircle,
  X,
} from "lucide-react";
import { unstable_rethrow, useRouter } from "next/navigation";
import {
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
  useTransition,
} from "react";
import { setDestinationActiveAction } from "@/app/(app)/admin/destinos/actions";
import { setItemActiveAction } from "@/app/(app)/admin/itens/actions";
import { setSectorActiveAction } from "@/app/(app)/admin/setores/actions";
import { setShiftActiveAction } from "@/app/(app)/admin/turnos/actions";
import { DialogFieldError } from "@/components/admin/dialogField";
import { ThemeSwitch } from "@/components/app-shell/ThemeSwitch";
import { ToastOffsetMarker } from "@/components/app-shell/ToastOffsetMarker";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { INTERNAL_ERROR_MESSAGE } from "@/features/admin/result";
import { completeTourAction, skipTourAction } from "@/features/demo/actions";
import {
  cancelInviteAction,
  completeSetupAction,
  deleteDestinationAction,
  deleteItemAction,
  deleteSectorAction,
  deleteShiftAction,
} from "@/features/onboarding/actions";
import type {
  SetupInvite,
  SetupSnapshot,
} from "@/features/onboarding/snapshot";
import type { InactiveCatalog } from "@/features/onboarding/tourInactive";
import {
  pendingsByStep,
  SETUP_STEP_LABELS,
  SETUP_STEPS,
  type SetupPending,
  type SetupStep,
  validateStep,
} from "@/features/onboarding/validation";
import { cn } from "@/lib/utils";

import { OnboardingStepper } from "./OnboardingStepper";
import {
  EditDialog,
  type EntryTarget,
  SetupConfirmDialog,
} from "./SetupDialogs";
import { SetupUserCard } from "./SetupUserCard";
import { StepDestinations } from "./StepDestinations";
import { type InviteLink, StepInvites } from "./StepInvites";
import { StepItems } from "./StepItems";
import { StepReview } from "./StepReview";
import { StepSectors } from "./StepSectors";
import { StepShifts } from "./StepShifts";
import { firstSectorToFill, pickSectorTab } from "./setupRules";
import {
  CANCEL_INVITE_DESCRIPTION,
  cancelInviteTitle,
  completeDescription,
  ENTRY_DELETE_DESCRIPTION,
  REVIEW_CONFIRM_BUSY_LABEL,
  REVIEW_CONFIRM_LABEL,
  SAVE_NOTE,
  SAVE_NOTE_INVITES,
  SIDEBAR_INTRO,
  STEP_SUBTITLES,
  STEPS_SHEET_TITLE,
  sectorDeleteDescription,
} from "./stepCopy";
import {
  buildStepper,
  type SegmentTone,
  segmentTone,
  stepAnnouncement,
  stepIndex,
} from "./stepperModel";
import { TourInvites } from "./TourInvites";
import { type ReactivateTarget, TourProvider } from "./tourContext";
import {
  DEACTIVATED_TOAST,
  deactivateCopy,
  REACTIVATED_TOAST,
  TOUR_COMPLETE_BUSY_LABEL,
  TOUR_COMPLETE_LABEL,
  TOUR_NOTICE,
  TOUR_SIDEBAR_INTRO,
  TOUR_SKIP_BUSY_LABEL,
  TOUR_SKIP_LABEL,
  TOUR_STEP_SUBTITLES,
} from "./tourCopy";
import { useLastValue } from "./useLastValue";
import { useSetupRunner } from "./useSetupRunner";

export type OnboardingUser = {
  name: string;
  email: string;
  avatarSrc: string;
};

type OnboardingScreenProps = {
  /** Tudo que a tela mostra, lido no servidor; muda a cada `router.refresh()` depois de uma ação. */
  snapshot: SetupSnapshot;
  /** A etapa em que a tela abre (do `?etapa=` e do que já está feito). Depois disso, quem manda é a tela. */
  initialStep: SetupStep;
  user: OnboardingUser;
  /** O perfil de quem configura ainda está por completar: o "Concluir" leva a ele (e o modal diz isso). */
  profilePending: boolean;
} & (
  | { mode?: "setup"; inactive?: undefined }
  // O tour da demonstração: a mesma tela, com a configuração já concluída (ver `OnboardingScreen`).
  | { mode: "tour"; inactive: InactiveCatalog }
);

// No tour nada é cobrado (a operação já está montada e a pessoa só passeia): as etapas não têm pendência.
const NO_PENDINGS: Record<SetupStep, SetupPending[]> = {
  setores: [],
  turnos: [],
  itens: [],
  destinos: [],
  revisao: [],
  convites: [],
};

type LeaveKind = "complete" | "skip";

const SEGMENT_TONE_CLASS: Record<SegmentTone, string> = {
  ink: "bg-foreground",
  danger: "bg-danger-foreground",
  idle: "bg-accent",
};

type Tabs = { shifts: string | null; items: string | null };

// A tela da Configuração inicial: a barra lateral com o stepper, o cabeçalho, a etapa atual e o rodapé fixo.
// Não guarda cópia dos dados: o `snapshot` vem do servidor e cada ação, ao dar certo, pede os dados de novo
// (`router.refresh()`). O que mora aqui é só o que é da tela: a etapa, até onde a pessoa já chegou, em quais
// etapas ela tentou seguir com pendência, a aba de setor, os links dos convites criados e os modais abertos.
// Os dois layouts (barra lateral no desktop, resumo e folha no celular) ficam no DOM e o CSS escolhe.
//
// O modo `tour` (só na demonstração) abre a mesma tela com a configuração JÁ concluída: as etapas mostram a operação
// de exemplo, a navegação é livre (sem validação), criar e editar valem como sempre, "Excluir" vira "Desativar" (com o
// "Reativar" dos desativados), os convites dão lugar a uma explicação e o fim é "Concluir" ou "Pular para o Início"
// (as actions do tour, nunca `completeSetupAction`).
export function OnboardingScreen(props: OnboardingScreenProps) {
  const { snapshot, initialStep, user, profilePending } = props;
  const tourCatalog = props.mode === "tour" ? props.inactive : null;
  const tour = tourCatalog !== null;
  const router = useRouter();
  const { run, busy, failures } = useSetupRunner();

  const [step, setStep] = useState<SetupStep>(initialStep);
  const [furthest, setFurthest] = useState<SetupStep>(
    tour ? "convites" : initialStep,
  );
  // As etapas em que a pessoa tentou seguir com pendência e, ao chegar na Revisão, ela própria: é o que faz
  // as pendências aparecerem no stepper (antes disso a etapa ainda não foi cobrada).
  const [tried, setTried] = useState<ReadonlySet<SetupStep>>(
    () => new Set(initialStep === "revisao" ? ["revisao"] : []),
  );
  // A etapa cujo rodapé mostra a mensagem do "Continuar" travado.
  const [footerStep, setFooterStep] = useState<SetupStep | null>(null);
  const [tabs, setTabs] = useState<Tabs>(() => ({
    shifts: firstSectorToFill(snapshot.sectors, "shifts"),
    items: firstSectorToFill(snapshot.sectors, "items"),
  }));
  const [links, setLinks] = useState<Record<string, InviteLink>>({});
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<EntryTarget | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<EntryTarget | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [cancelTarget, setCancelTarget] = useState<SetupInvite | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [completeOpen, setCompleteOpen] = useState(false);
  // O tour: o que a pessoa escolheu para sair (a ação em andamento ou já feita: a tela não deixa clicar de novo) e a
  // mensagem de quando a ação falhou.
  const [leaving, setLeaving] = useState<LeaveKind | null>(null);
  const [leaveError, setLeaveError] = useState<string | null>(null);
  // O "Continuar" clicado enquanto uma ação ainda gravava: espera os dados novos para validar o que vale.
  const [queued, setQueued] = useState(false);
  // Quantas ações já tinham falhado quando o "Continuar" entrou na fila: se o número cresceu, a ação que ele
  // esperou falhou, e a etapa não avança (o erro segue no formulário).
  const failuresWhenQueued = useRef(0);
  const [, startComplete] = useTransition();

  const headingRef = useRef<HTMLHeadingElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const moved = useRef(false);
  // A exclusão (ou o cancelamento do convite) deu certo: ao fechar o modal, o foco vai ao começo da etapa.
  const removedRef = useRef(false);

  const editShown = useLastValue(editTarget);
  const deleteShown = useLastValue(deleteTarget);
  const cancelShown = useLastValue(cancelTarget);

  const pendings = useMemo(
    () => (tour ? NO_PENDINGS : pendingsByStep(snapshot)),
    [snapshot, tour],
  );
  const counts = useMemo(
    () => ({
      sectors: snapshot.sectors.length,
      shifts: snapshot.sectors.reduce((sum, s) => sum + s.shiftCount, 0),
      items: snapshot.sectors.reduce((sum, s) => sum + s.itemCount, 0),
      destinations: snapshot.destinationCount,
      invites: snapshot.inviteCount,
    }),
    [snapshot],
  );
  const tourValue = useMemo(
    () =>
      tourCatalog
        ? {
            inactive: tourCatalog,
            reactivate: async (target: ReactivateTarget) => {
              const result = await run(() => activateAction(target), {
                success: REACTIVATED_TOAST,
              });
              return result.ok;
            },
          }
        : null,
    [tourCatalog, run],
  );
  const items = buildStepper({
    current: step,
    furthest,
    pendings,
    tried,
    counts,
  });
  const index = stepIndex(step);
  const sectorTab = {
    shifts: pickSectorTab(snapshot.sectors, "shifts", tabs.shifts),
    items: pickSectorTab(snapshot.sectors, "items", tabs.items),
  };

  // Depois de trocar de etapa, o foco vai para o título: o leitor de tela lê onde a pessoa chegou e o teclado
  // segue dali. Não roda na carga (o foco da página é do navegador).
  // biome-ignore lint/correctness/useExhaustiveDependencies: `step` é o gatilho do efeito (ele roda a cada troca de etapa), não um valor lido dentro dele.
  useEffect(() => {
    if (moved.current && headingRef.current) headingRef.current.focus();
  }, [step]);

  function go(target: SetupStep, sectorId?: string | null) {
    moved.current = true;
    setStep(target);
    setFurthest((current) =>
      stepIndex(target) > stepIndex(current) ? target : current,
    );
    setFooterStep(null);
    setSheetOpen(false);
    if (target === "revisao")
      setTried((current) => new Set(current).add(target));
    if (target === "turnos") {
      setTabs((current) => ({
        ...current,
        shifts: sectorId ?? firstSectorToFill(snapshot.sectors, "shifts"),
      }));
    }
    if (target === "itens") {
      setTabs((current) => ({
        ...current,
        items: sectorId ?? firstSectorToFill(snapshot.sectors, "items"),
      }));
    }
    // A URL acompanha a etapa (recarregar volta para ela); replaceState não navega nem refaz o servidor.
    window.history.replaceState(null, "", `?etapa=${target}`);
  }

  function advance() {
    if (tour) {
      // Sem validação: a pessoa passeia por onde quiser. No fim, "Concluir" sai do tour.
      if (step === "convites") {
        void leave("complete");
        return;
      }
      const following = SETUP_STEPS[index + 1];
      if (following) go(following);
      return;
    }
    if (step === "convites") {
      setCompleteOpen(true);
      return;
    }
    const validation = validateStep(step, snapshot);
    if (!validation.ok) {
      setTried((current) => new Set(current).add(step));
      setFooterStep(step);
      const sectorId = validation.pendings[0]?.sectorIds[0];
      if (sectorId && step === "turnos") {
        setTabs((current) => ({ ...current, shifts: sectorId }));
      }
      if (sectorId && step === "itens") {
        setTabs((current) => ({ ...current, items: sectorId }));
      }
      return;
    }
    const next = SETUP_STEPS[index + 1];
    if (next) go(next);
  }

  const advanceQueued = useEffectEvent(() => {
    setQueued(false);
    if (failures.current > failuresWhenQueued.current) return;
    advance();
  });
  useEffect(() => {
    if (queued && !busy) advanceQueued();
  }, [queued, busy]);

  function onContinue() {
    if (queued || leaving) return;
    if (busy) {
      failuresWhenQueued.current = failures.current;
      setQueued(true);
      return;
    }
    advance();
  }

  // O campo "Nome" do formulário de adicionar da etapa (a primeira entrada de texto dele) ou, onde não há
  // formulário (a Revisão), o título. É para onde o foco vai depois de excluir: o botão que abriu o modal
  // some junto com a linha, e sem isto o foco cairia no `body`.
  function stepStart(): HTMLElement | null {
    const field = mainRef.current?.querySelector<HTMLElement>(
      '[data-slot="setup-add-form"] input[type="text"]',
    );
    return field ?? headingRef.current;
  }

  function finalFocusAfterRemoval(): HTMLElement | null {
    if (!removedRef.current) return null;
    removedRef.current = false;
    return stepStart();
  }

  function onBack() {
    const previous = SETUP_STEPS[index - 1];
    if (previous) go(previous);
  }

  function goToPending(pending: SetupPending) {
    go(pending.step, pending.sectorIds[0]);
  }

  function openEdit(target: EntryTarget) {
    setEditTarget(target);
    setEditOpen(true);
  }
  function openDelete(target: EntryTarget) {
    removedRef.current = false;
    setDeleteTarget(target);
    setDeleteOpen(true);
  }
  function openCancel(invite: SetupInvite) {
    removedRef.current = false;
    setCancelTarget(invite);
    setCancelOpen(true);
  }

  // Concluir e pular fazem a mesma coisa no servidor (o tour não volta nesta sessão) e levam ao destino que ele devolve.
  // Falha (ou exceção de rede) fica no rodapé e destrava a tela; o sucesso mantém tudo travado até a navegação.
  async function leave(kind: LeaveKind) {
    if (leaving) return;
    setLeaving(kind);
    setLeaveError(null);
    try {
      const result = await (kind === "complete"
        ? completeTourAction()
        : skipTourAction());
      if (result.ok) {
        router.push(result.destination);
        router.refresh();
        return;
      }
      setLeaveError(result.message);
    } catch (error) {
      unstable_rethrow(error);
      setLeaveError(INTERNAL_ERROR_MESSAGE);
    }
    setLeaving(null);
  }

  async function confirmDelete(): Promise<string | null> {
    const target = deleteTarget;
    if (!target) return null;
    const result = await run(
      () => (tour ? deactivateAction(target) : deleteAction(target)),
      {
        showError: false,
        success: tour
          ? DEACTIVATED_TOAST
          : target.kind === "sector"
            ? "Setor excluído."
            : "Excluído.",
      },
    );
    if (!result.ok) return result.message;
    removedRef.current = true;
    return null;
  }

  async function confirmCancel(): Promise<string | null> {
    const target = cancelTarget;
    if (!target) return null;
    const result = await run(() => cancelInviteAction({ id: target.id }), {
      showError: false,
      success: "Convite cancelado.",
    });
    if (!result.ok) return result.message;
    removedRef.current = true;
    setLinks((current) => {
      const { [target.id]: _removed, ...rest } = current;
      return rest;
    });
    return null;
  }

  // "Concluir" termina em `redirect` no servidor. No cliente isso chega como um erro que o Next trata sozinho:
  // por isso o `catch` o devolve (`unstable_rethrow`) em vez de engolir, e a ação roda numa transição (um erro
  // de uma transição assíncrona vai ao limite do Next, que navega). Se a ação voltar `ok` sem redirecionar
  // (a configuração já estava concluída em outra aba), vai ao Início, de onde o portão leva ao que falta.
  function confirmComplete(): Promise<string | null> {
    return new Promise((resolve) => {
      startComplete(async () => {
        try {
          const result = await completeSetupAction();
          if (result.ok) {
            router.replace("/");
            resolve(null);
          } else {
            resolve(result.message);
          }
        } catch (error) {
          unstable_rethrow(error);
          resolve(INTERNAL_ERROR_MESSAGE);
        }
      });
    });
  }

  const footerMessage = (() => {
    if (tour) return leaveError;
    if (footerStep !== step) return null;
    const validation = validateStep(step, snapshot);
    return validation.ok ? null : validation.message;
  })();

  const saveNote = step === "convites" ? SAVE_NOTE_INVITES : SAVE_NOTE;
  const subtitle =
    (tour ? TOUR_STEP_SUBTITLES[step] : undefined) ?? STEP_SUBTITLES[step];
  const stepper = (
    <OnboardingStepper items={items} onGo={(target) => go(target)} />
  );

  // Os convites que ainda não tiveram o link copiado: o link só existe na tela da criação (o banco guarda só
  // o hash), então depois de concluir esses só dá para cancelar e criar de novo. Conta o que a tela não sabe
  // que foi copiado (inclui os que vieram do servidor e os que estão além do teto da lista).
  const copiedInvites = snapshot.invites.filter(
    (invite) => links[invite.id]?.copied === true,
  ).length;
  const uncopiedInvites = Math.max(0, snapshot.inviteCount - copiedInvites);

  const completing = leaving === "complete";
  const primaryLabel = tour
    ? step === "convites"
      ? completing
        ? TOUR_COMPLETE_BUSY_LABEL
        : TOUR_COMPLETE_LABEL
      : "Continuar"
    : step === "revisao"
      ? queued
        ? REVIEW_CONFIRM_BUSY_LABEL
        : REVIEW_CONFIRM_LABEL
      : step === "convites"
        ? "Concluir"
        : "Continuar";
  // O botão principal gira enquanto espera: o "Continuar" na fila (Configuração) ou o "Concluir" do tour a caminho.
  const primaryBusy = queued || completing;

  const screen = (
    <div data-slot="onboarding" className="flex h-full min-h-0">
      <aside
        aria-label="Configuração inicial"
        className="flex w-[340px] flex-none flex-col justify-between gap-6 px-4 pt-[22px] pb-4 max-md:hidden"
      >
        <div className="flex min-h-0 flex-col gap-6 overflow-y-auto">
          <div className="flex flex-col gap-3.5 px-2">
            <span className="font-heading text-[28px] leading-none font-black tracking-[-0.03em]">
              Closery
            </span>
            <p className="font-heading text-[26px] leading-[1.1] font-black tracking-[-0.02em]">
              Configuração inicial
            </p>
            <p className="text-[14.5px] leading-normal text-muted-foreground">
              {tour ? TOUR_SIDEBAR_INTRO : SIDEBAR_INTRO}
            </p>
          </div>
          <div className="rounded-[28px] bg-card py-[22px] pr-5 pl-[18px]">
            {stepper}
          </div>
        </div>
        <SetupUserCard
          name={user.name}
          email={user.email}
          avatarSrc={user.avatarSrc}
        />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-[76px] flex-none items-center justify-between gap-3 px-10 max-md:px-4">
          <span className="font-heading text-[26px] leading-none font-black tracking-[-0.03em] md:hidden">
            Closery
          </span>
          {tour ? (
            <span />
          ) : (
            <p className="flex items-center gap-2 text-[13.5px] leading-normal text-muted-foreground max-md:hidden">
              <CloudCheck
                aria-hidden="true"
                strokeWidth={2}
                className="size-4"
              />
              {saveNote}
            </p>
          )}
          <ThemeSwitch />
        </header>

        <main
          ref={mainRef}
          className="flex min-h-0 flex-1 flex-col overflow-y-auto"
        >
          {/* `@container/setup`: os formulários de adicionar escolhem grade ou coluna pela largura da área útil (o
              contêiner), não pela da tela: de 860 a 1239 a tela tem a barra lateral e a área útil é estreita. */}
          <div className="mx-auto w-full max-w-[880px] @container/setup px-10 pb-12 max-md:px-4">
            {tour && (
              <TourBanner leaving={leaving} onSkip={() => void leave("skip")} />
            )}
            <StepsSummary
              items={items}
              index={index}
              onOpen={() => setSheetOpen(true)}
            />
            <section className="flex flex-col items-start gap-3.5 pt-5 pb-7 max-md:pt-1 max-md:pb-5">
              <p
                data-slot="onboarding-eyebrow"
                className="inline-flex h-7 items-center rounded-full bg-card px-3 font-mono text-xs font-medium tracking-[0.06em] max-md:hidden"
              >
                {`ETAPA ${index + 1} DE ${SETUP_STEPS.length}`}
              </p>
              <h1
                ref={headingRef}
                tabIndex={-1}
                className="font-heading text-[68px] leading-[0.95] font-black tracking-[-0.04em] break-words outline-none max-[1239px]:text-[56px] max-[859px]:text-[44px]"
              >
                {SETUP_STEP_LABELS[step]}
              </h1>
              <p className="max-w-[620px] text-[17px] leading-normal text-muted-foreground text-pretty">
                {subtitle}
              </p>
            </section>

            {step === "setores" && (
              <StepSectors
                sectors={snapshot.sectors}
                suggestedColor={snapshot.suggestedColor}
                run={run}
                onEdit={(sector) => openEdit({ kind: "sector", sector })}
                onDelete={(sector) => openDelete({ kind: "sector", sector })}
              />
            )}
            {step === "turnos" && (
              <StepShifts
                sectors={snapshot.sectors}
                shifts={snapshot.shifts}
                truncated={snapshot.truncated.shifts}
                selectedId={sectorTab.shifts}
                onSelectSector={(id) =>
                  setTabs((current) => ({ ...current, shifts: id }))
                }
                run={run}
                onEdit={(shift, sector) =>
                  openEdit({ kind: "shift", shift, sector })
                }
                onDelete={(shift, sector) =>
                  openDelete({ kind: "shift", shift, sector })
                }
              />
            )}
            {step === "itens" && (
              <StepItems
                sectors={snapshot.sectors}
                items={snapshot.items}
                truncated={snapshot.truncated.items}
                selectedId={sectorTab.items}
                onSelectSector={(id) =>
                  setTabs((current) => ({ ...current, items: id }))
                }
                run={run}
                onEdit={(item, sector) =>
                  openEdit({ kind: "item", item, sector })
                }
                onDelete={(item, sector) =>
                  openDelete({ kind: "item", item, sector })
                }
              />
            )}
            {step === "destinos" && (
              <StepDestinations
                destinations={snapshot.destinations}
                total={snapshot.destinationCount}
                run={run}
                onEdit={(destination) =>
                  openEdit({ kind: "destination", destination })
                }
                onDelete={(destination) =>
                  openDelete({ kind: "destination", destination })
                }
              />
            )}
            {step === "revisao" && (
              <StepReview
                snapshot={snapshot}
                pendings={pendings.revisao}
                onGoTo={goToPending}
                onEdit={openEdit}
                onDelete={openDelete}
              />
            )}
            {step === "convites" && tour && <TourInvites />}
            {step === "convites" && !tour && (
              <StepInvites
                sectors={snapshot.sectors}
                invites={snapshot.invites}
                total={snapshot.inviteCount}
                links={links}
                onLinkCreated={(id, url) =>
                  setLinks((current) => ({
                    ...current,
                    [id]: { url, copied: false },
                  }))
                }
                onLinkCopied={(id) =>
                  setLinks((current) => {
                    const link = current[id];
                    return link
                      ? { ...current, [id]: { ...link, copied: true } }
                      : current;
                  })
                }
                onCancel={openCancel}
                run={run}
              />
            )}
          </div>
        </main>

        <footer
          data-slot="onboarding-footer"
          className="flex-none border-t border-border bg-background"
        >
          <ToastOffsetMarker />
          <div className="mx-auto flex w-full max-w-[880px] flex-col gap-2.5 px-10 py-4 max-md:px-4 max-md:pt-3 max-md:pb-4">
            {footerMessage && (
              <DialogFieldError>{footerMessage}</DialogFieldError>
            )}
            <div className="flex items-center justify-between gap-3">
              {index > 0 ? (
                <Button
                  type="button"
                  variant="surface"
                  size="pill-md"
                  onClick={onBack}
                  className="max-md:flex-1"
                >
                  <ChevronLeft aria-hidden="true" strokeWidth={2.4} />
                  Voltar
                </Button>
              ) : (
                <span />
              )}
              <Button
                type="button"
                size="pill-md"
                aria-disabled={
                  primaryBusy || leaving !== null ? true : undefined
                }
                onClick={onContinue}
                className={cn("max-md:flex-1", index === 0 && "max-md:w-full")}
              >
                {primaryBusy && (
                  <LoaderCircle
                    aria-hidden="true"
                    strokeWidth={2.4}
                    className="animate-spin motion-reduce:animate-none"
                  />
                )}
                {primaryLabel}
                {!primaryBusy && index < 4 && (
                  <ChevronRight aria-hidden="true" strokeWidth={2.4} />
                )}
              </Button>
            </div>
          </div>
        </footer>
      </div>

      {/* Quem fala "Etapa N de 6: nome" ao leitor de tela a cada troca. Fora da barra lateral, que no
          celular fica escondida (e o que está escondido não é anunciado). */}
      <output aria-live="polite" className="sr-only">
        {stepAnnouncement(step)}
      </output>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent
          side="bottom"
          motionKind="drawer"
          showCloseButton={false}
          overlayClassName="bg-scrim supports-backdrop-filter:backdrop-blur-none"
          aria-label={STEPS_SHEET_TITLE}
          className="max-h-[86%] gap-0 rounded-t-[32px] border-0 bg-card p-0 shadow-sheet data-[side=bottom]:border-t-0"
        >
          <div className="flex justify-center pt-2.5 pb-0.5">
            <span
              aria-hidden="true"
              className="h-[5px] w-10 rounded-[9px] bg-muted-foreground/45"
            />
          </div>
          <div className="flex items-center justify-between px-5 pt-1.5 pb-2.5">
            <span className="font-heading text-[26px] leading-[normal] font-black tracking-[-0.02em]">
              {STEPS_SHEET_TITLE}
            </span>
            <Tooltip>
              <TooltipTrigger
                render={
                  <button
                    type="button"
                    aria-label="Fechar etapas"
                    onClick={() => setSheetOpen(false)}
                    className="-my-0.5 -mr-0.5 flex size-11 items-center justify-center rounded-full outline-none focus-visible:outline-solid focus-visible:ring-2 focus-visible:ring-ring"
                  />
                }
              >
                <span className="flex size-10 items-center justify-center rounded-full bg-accent">
                  <X aria-hidden="true" className="size-4" />
                </span>
              </TooltipTrigger>
              <TooltipContent side="bottom">Fechar etapas</TooltipContent>
            </Tooltip>
          </div>
          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 pt-2 pb-5">
            {stepper}
            {!tour && (
              <p className="flex items-start gap-2 text-[13.5px] leading-normal text-muted-foreground">
                <CloudCheck
                  aria-hidden="true"
                  strokeWidth={2}
                  className="mt-px size-4 flex-none"
                />
                {saveNote}
              </p>
            )}
            {/* No celular a barra lateral some: sem este cartão, quem entrou com a conta errada ficaria sem o
                "Sair". Do desktop em diante o da barra lateral é o único (esconder aqui evita lê-lo duas vezes). */}
            <div className="md:hidden">
              <SetupUserCard
                name={user.name}
                email={user.email}
                avatarSrc={user.avatarSrc}
                className="bg-accent"
              />
            </div>
          </div>
        </SheetContent>
      </Sheet>

      <EditDialog
        open={editOpen}
        target={editShown}
        shifts={snapshot.shifts}
        run={run}
        onClose={() => {
          setEditOpen(false);
          setEditTarget(null);
        }}
      />

      <SetupConfirmDialog
        open={deleteOpen}
        onOpenChange={(open) => {
          setDeleteOpen(open);
          if (!open) setDeleteTarget(null);
        }}
        {...(tour ? deactivateCopy(deleteShown) : deleteCopy(deleteShown))}
        tone={tour ? "primary" : "danger"}
        onConfirm={confirmDelete}
        finalFocus={finalFocusAfterRemoval}
      />

      <SetupConfirmDialog
        open={cancelOpen}
        onOpenChange={(open) => {
          setCancelOpen(open);
          if (!open) setCancelTarget(null);
        }}
        title={cancelInviteTitle(cancelShown?.inviteeLabel ?? null)}
        description={CANCEL_INVITE_DESCRIPTION}
        confirmLabel="Cancelar convite"
        tone="danger"
        onConfirm={confirmCancel}
        finalFocus={finalFocusAfterRemoval}
      />

      {!tour && (
        <SetupConfirmDialog
          open={completeOpen}
          onOpenChange={setCompleteOpen}
          title="Concluir a configuração?"
          description={completeDescription(
            snapshot.inviteCount,
            profilePending,
            uncopiedInvites,
          )}
          confirmLabel="Concluir"
          tone="primary"
          onConfirm={confirmComplete}
        />
      )}
    </div>
  );

  return tourValue ? (
    <TourProvider value={tourValue}>{screen}</TourProvider>
  ) : (
    screen
  );
}

// O que o "Excluir" vira no tour (a configuração está concluída e as actions de excluir recusam): desativar. As
// actions são as do painel de Administração, as mesmas que o administrador usa depois de configurar.
function deactivateAction(target: EntryTarget) {
  switch (target.kind) {
    case "sector":
      return setSectorActiveAction({ id: target.sector.id, active: false });
    case "shift":
      return setShiftActiveAction({ id: target.shift.id, active: false });
    case "item":
      return setItemActiveAction({ id: target.item.id, active: false });
    case "destination":
      return setDestinationActiveAction({
        id: target.destination.id,
        active: false,
      });
  }
}

function activateAction(target: ReactivateTarget) {
  switch (target.kind) {
    case "sector":
      return setSectorActiveAction({ id: target.id, active: true });
    case "shift":
      return setShiftActiveAction({ id: target.id, active: true });
    case "item":
      return setItemActiveAction({ id: target.id, active: true });
    case "destination":
      return setDestinationActiveAction({ id: target.id, active: true });
  }
}

function deleteAction(target: EntryTarget) {
  switch (target.kind) {
    case "sector":
      return deleteSectorAction({ id: target.sector.id });
    case "shift":
      return deleteShiftAction({ id: target.shift.id });
    case "item":
      return deleteItemAction({ id: target.item.id });
    case "destination":
      return deleteDestinationAction({ id: target.destination.id });
  }
}

// O texto do modal de exclusão de cada tipo de registro (o do setor cita o que sai junto).
function deleteCopy(target: EntryTarget | null): {
  title: string;
  description: string;
  confirmLabel: string;
} {
  if (!target) {
    return { title: "Excluir?", description: "", confirmLabel: "Excluir" };
  }
  switch (target.kind) {
    case "sector":
      return {
        title: `Excluir ${target.sector.name}?`,
        description: sectorDeleteDescription(target.sector),
        confirmLabel: "Excluir setor",
      };
    case "shift":
      return {
        title: `Excluir ${target.shift.name} de ${target.sector.name}?`,
        description: ENTRY_DELETE_DESCRIPTION,
        confirmLabel: "Excluir",
      };
    case "item":
      return {
        title: `Excluir ${target.item.name} de ${target.sector.name}?`,
        description: ENTRY_DELETE_DESCRIPTION,
        confirmLabel: "Excluir",
      };
    case "destination":
      return {
        title: `Excluir ${target.destination.name}?`,
        description: ENTRY_DELETE_DESCRIPTION,
        confirmLabel: "Excluir",
      };
  }
}

// O aviso do topo do tour: o que a tela é e que o que a pessoa mexer volta ao original, com o "Pular para o Início"
// (em toda etapa: quem só quer ver o app não precisa passar por todas).
function TourBanner({
  leaving,
  onSkip,
}: {
  leaving: LeaveKind | null;
  onSkip: () => void;
}) {
  return (
    <div
      role="note"
      data-slot="tour-banner"
      className="mt-1 flex flex-wrap items-center justify-between gap-x-4 gap-y-3 rounded-3xl bg-info p-4 text-info-foreground"
    >
      <p className="flex min-w-0 flex-1 basis-72 items-start gap-2.5 text-[14.5px] leading-normal">
        <Info
          aria-hidden="true"
          strokeWidth={2.2}
          className="mt-0.5 size-4 flex-none"
        />
        {TOUR_NOTICE}
      </p>
      <Button
        type="button"
        variant="accent"
        size="pill-sm"
        aria-disabled={leaving !== null ? true : undefined}
        onClick={onSkip}
        className="bg-foreground/10 text-info-foreground"
      >
        {leaving === "skip" && (
          <LoaderCircle
            aria-hidden="true"
            strokeWidth={2.4}
            className="animate-spin motion-reduce:animate-none"
          />
        )}
        {leaving === "skip" ? TOUR_SKIP_BUSY_LABEL : TOUR_SKIP_LABEL}
      </Button>
    </div>
  );
}

// O resumo do stepper no celular: um botão-card com "2/6", o nome da etapa e a seta, e a barra segmentada
// (uma fatia por etapa). Tocar abre a folha com o stepper completo. Só abaixo de 860px.
function StepsSummary({
  items,
  index,
  onOpen,
}: {
  items: ReturnType<typeof buildStepper>;
  index: number;
  onOpen: () => void;
}) {
  const current = items[index];
  return (
    <div
      data-slot="steps-summary"
      className="flex flex-col gap-2.5 pt-1 pb-4 md:hidden"
    >
      <button
        type="button"
        aria-label="Ver etapas da configuração"
        aria-haspopup="dialog"
        onClick={onOpen}
        className="flex min-h-14 w-full items-center gap-3 rounded-3xl bg-card px-4 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <span className="font-mono text-[13px] font-medium tabular-nums">
          {`${index + 1}/${items.length}`}
        </span>
        <span className="min-w-0 flex-1 truncate font-heading text-base font-bold">
          {current?.label}
        </span>
        <ChevronDown
          aria-hidden="true"
          strokeWidth={2.2}
          className="size-[18px]"
        />
      </button>
      <div aria-hidden="true" className="flex gap-1.5">
        {items.map((item) => (
          <span
            key={item.step}
            data-tone={segmentTone(item)}
            className={cn(
              "h-[5px] flex-1 rounded-[9px]",
              SEGMENT_TONE_CLASS[segmentTone(item)],
            )}
          />
        ))}
      </div>
    </div>
  );
}
