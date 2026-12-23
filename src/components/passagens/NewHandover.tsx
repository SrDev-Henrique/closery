import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  EMPTY_CARD_ACTION_CLASS,
  EMPTY_CARD_ACTION_ON_PASTEL_CLASS,
  EmptyCard,
} from "@/components/app-shell/EmptyCard";
import { PageHero } from "@/components/app-shell/PageHero";
import { NewRequestDialog } from "@/components/solicitacoes/NewRequestDialog";
import { OpenRequestsNowSection } from "@/components/solicitacoes/OpenRequestsNowSection";
import { db } from "@/db";
import { getHandoverFormState } from "@/features/handovers/formState";
import { MAX_DAYS_BACK } from "@/features/handovers/limits";
import { loadSector } from "@/features/handovers/loaders";
import { addDays, todayInSaoPaulo } from "@/features/handovers/saoPaulo";
import { resolveScreenSector } from "@/features/handovers/screenSector";
import { resolveHandoverTarget } from "@/features/handovers/shiftSuggestion";
import { listActiveShifts } from "@/features/handovers/targets";
import { handoverHref } from "@/features/handovers/urls";
import { getRequestFormChoices } from "@/features/requests/choices";
import { listOpenRequests } from "@/features/requests/open";
import { requestsHref } from "@/features/requests/urls";
import { requireUser } from "@/lib/auth/session";
import { avatarUrl } from "@/lib/avatarUrl";
import type { SearchParams } from "@/lib/searchParams";

import { HandoverForm } from "./HandoverForm";
import { SectorPicker } from "./SectorPicker";

type NewHandoverProps = {
  searchParams: Promise<SearchParams>;
};

// "+ Nova solicitação" do cartão "Solicitações abertas": pílula de 44px em `--accent` (o `ghost` é a base
// sem fundo). `h-11` e `font-bold` vencem o tamanho padrão (twMerge); o hover repete o `dark:` do `ghost`.
const NEW_REQUEST_TRIGGER_CLASS =
  "h-11 gap-2 border-0 bg-accent pr-[18px] pl-3.5 font-heading text-[15px] leading-[normal] font-bold text-foreground hover:bg-accent hover:brightness-95 dark:hover:bg-accent dark:hover:brightness-110";

function PageTitle({
  children,
  className,
}: {
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <PageHero
      title="Passagem de turno"
      subtitle="Registre o que aconteceu no turno. Tudo é salvo sozinho."
      className={className}
    >
      {children}
    </PageHero>
  );
}

// Lê sessão, URL e cookie: só dentro de <Suspense>. GET nunca escreve: o
// rascunho nasce no primeiro salvamento.
export async function NewHandover({ searchParams }: NewHandoverProps) {
  const actor = await requireUser();
  const params = await searchParams;
  const now = new Date();
  const isAdmin = actor.role === "admin";

  if (!isAdmin && actor.sectorId === null) notFound();

  const screen = await resolveScreenSector(db, actor, {
    url: params.setor,
    allowAll: false,
  });
  if (screen.kind === "missing") notFound();
  if (screen.kind === "inactive") {
    return (
      <div className="flex flex-col gap-6">
        <PageTitle />
        <EmptyCard
          tone="card"
          title="Seu setor está inativo."
          description="Peça a um administrador para reativá-lo."
          avatarSrc={avatarUrl("vazio-lilac")}
        />
      </div>
    );
  }
  if (screen.kind !== "sector") {
    return (
      <div className="flex flex-col gap-6">
        <PageTitle />
        <EmptyCard
          tone="card"
          title="Nenhum setor ativo."
          description="Cadastre ou reative um setor para usar a passagem de turno."
          avatarSrc={avatarUrl("vazio-lilac")}
          action={
            <Link href="/admin/setores" className={EMPTY_CARD_ACTION_CLASS}>
              Ir para Setores
            </Link>
          }
        />
      </div>
    );
  }

  const picker =
    screen.sectorParam === null ? null : (
      <SectorPicker
        sectors={screen.sectors}
        selectedId={screen.sectorParam}
        path="/passagens/nova"
        layout="fit"
      />
    );

  const sector = await loadSector(db, actor, screen.sectorId);
  if (!sector) notFound();

  const shifts = await listActiveShifts(db, sector.id);
  const target = resolveHandoverTarget(shifts, now, {
    shiftId: params.turno,
    date: params.data,
  });
  if (!target) {
    return (
      <div className="flex flex-col">
        <PageTitle className="gap-7 pb-8 max-md:gap-5 max-md:pb-6">
          {picker}
        </PageTitle>
        <EmptyCard
          tone="sector"
          color={sector.color}
          title="Nenhum turno neste setor."
          description={
            isAdmin
              ? "Cadastre os turnos do setor para começar a passagem."
              : "Peça a um administrador para cadastrar os turnos do setor."
          }
          avatarSrc={avatarUrl("vazio-turnos")}
          avatarSize={84}
          action={
            isAdmin ? (
              <Link
                href={`/admin/turnos?setor=${sector.id}`}
                className={EMPTY_CARD_ACTION_ON_PASTEL_CLASS}
              >
                Ir para Turnos
                <ArrowRight aria-hidden className="size-[18px]" />
              </Link>
            ) : undefined
          }
        />
      </div>
    );
  }

  const ref = {
    sectorId: sector.id,
    shiftId: target.shiftId,
    operationalDate: target.operationalDate,
  };
  const result = await getHandoverFormState(db, actor, ref, now);
  if (!result.ok) notFound();
  const { state } = result;

  // Já entregue (ou confirmada): o lugar dela é o resumo.
  if (state.handoverId && state.status && state.status !== "draft") {
    redirect(handoverHref(state.handoverId));
  }
  // Aqui só chega rascunho: a entregue e a confirmada foram para o resumo logo acima, e o tipo do
  // `HandoverForm` separa o rascunho (com `sectorColor`) da edição.
  if (state.mode !== "draft") notFound();

  // Só o rascunho mostra as abertas de agora (a entregue já tem o retrato da
  // entrega no resumo). "Nova solicitação" leva a tripla da passagem: o servidor
  // cria o rascunho junto, se ainda não existir.
  let requestsSection: React.ReactNode;
  if (state.mode === "draft") {
    const [open, choices] = await Promise.all([
      listOpenRequests(db, actor, sector.id, now),
      getRequestFormChoices(db, [sector.id]),
    ]);
    requestsSection = (
      <OpenRequestsNowSection
        data={open}
        allHref={requestsHref(isAdmin ? sector.id : null)}
        newRequest={
          <NewRequestDialog
            sectors={null}
            sector={{ name: sector.name, color: sector.color }}
            initialSectorId={sector.id}
            choices={choices}
            originRef={ref}
            triggerVariant="ghost"
            triggerClassName={NEW_REQUEST_TRIGGER_CLASS}
          />
        }
      />
    );
  }

  const today = todayInSaoPaulo(now);
  // O seletor mora dentro do hero (protótipo: 28 do subtítulo e 32 até o cartão do setor).
  return (
    <div className="flex flex-col">
      <PageTitle className="gap-7 pb-8 max-md:gap-5 max-md:pb-6">
        {picker}
      </PageTitle>
      <HandoverForm
        // Remonta ao trocar turno ou data: cada combinação tem o seu rascunho.
        key={`${ref.shiftId}:${ref.operationalDate}`}
        state={{ ...state, mode: state.mode }}
        shifts={shifts}
        sectorColor={sector.color}
        today={today}
        minDate={addDays(today, -MAX_DAYS_BACK)}
        sectorParam={isAdmin ? sector.id : null}
        canManageCatalog={isAdmin}
        requestsSection={requestsSection}
      />
    </div>
  );
}
