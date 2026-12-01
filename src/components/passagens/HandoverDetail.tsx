import { cn } from "cn";
import { PencilLine } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { ReactNode } from "react";

import { PageHero } from "@/components/app-shell/PageHero";
import { RailLayout } from "@/components/app-shell/RailLayout";
import { OpenRequestsAtDeliverySection } from "@/components/solicitacoes/OpenRequestsAtDeliverySection";
import { buttonVariants } from "@/components/ui/button";
import { db } from "@/db";
import { idSchema } from "@/features/admin/schemas";
import { isAdmin } from "@/features/authz/authz";
import { getHandoverFormStateById } from "@/features/handovers/formState";
import { MAX_DAYS_BACK } from "@/features/handovers/limits";
import {
  addDays,
  formatDateBR,
  todayInSaoPaulo,
} from "@/features/handovers/saoPaulo";
import {
  getHandoverSummary,
  type HandoverSummary,
} from "@/features/handovers/summary";
import { handoverHref, newHandoverHref } from "@/features/handovers/urls";
import { listOpenRequestsAtDelivery } from "@/features/requests/open";
import { requestsHref } from "@/features/requests/urls";
import { requireUser } from "@/lib/auth/session";
import { avatarUrl } from "@/lib/avatarUrl";

import { ConfirmReceiptForm } from "./ConfirmReceiptForm";
import { CorrectionForm } from "./CorrectionForm";
import { CorrectionsTimeline } from "./CorrectionsTimeline";
import { DeliveryTimeline, type TimelinePerson } from "./DeliveryTimeline";
import { HandoverForm } from "./HandoverForm";
import { HandoverSummaryCard } from "./HandoverSummaryCard";
import { ReadOnlySectorNotice } from "./ReadOnlySectorNotice";
import { SummaryItemList } from "./SummaryItemList";
import { ZeroedItems } from "./ZeroedItems";

type HandoverDetailProps = {
  id: string;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function EditShell({
  description,
  context,
  backHref,
  children,
}: {
  description: string;
  context: string;
  backHref: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-8 max-md:gap-6">
      <PageHero
        title="Corrigir passagem"
        subtitle={description}
        context={context}
        backHref={backHref}
        backLabel="Resumo"
      />
      {children}
    </div>
  );
}

export async function HandoverDetail({
  id,
  searchParams,
}: HandoverDetailProps) {
  const actor = await requireUser();
  // Id malformado nem chega ao banco (uuid inválido estouraria no Postgres).
  if (!idSchema.safeParse(id).success) notFound();

  // ?editar=1: o modo se decide ANTES do resumo, só pelo estado do formulário (uma
  // leitura da passagem). O formulário só aparece para quem pode (quem entregou e o
  // admin na entregue; só o admin, com motivo, na confirmada). Quem não pode, e o
  // setor inativo, caem no resumo logo abaixo, sem aviso de que a opção existe.
  const params = await searchParams;
  if (params.editar === "1") {
    const editable = await getHandoverFormStateById(db, actor, id);
    if (editable.ok) {
      const { state } = editable;
      // Rascunho não tem resumo: o lugar dele é o formulário daquele turno e dia.
      if (state.mode === "draft") {
        redirect(newHandoverHref(state.ref, state.ref.sectorId));
      }
      const context = `${state.sectorName} · ${state.shiftName} · ${formatDateBR(state.ref.operationalDate)}`;
      const summaryHref = handoverHref(id);
      if (state.mode === "edit") {
        const today = todayInSaoPaulo(new Date());
        return (
          <EditShell
            description="As alterações valem na hora. Quem recebe vê a versão atual."
            context={context}
            backHref={summaryHref}
          >
            <HandoverForm
              key={`${state.ref.shiftId}:${state.ref.operationalDate}`}
              state={{ ...state, mode: state.mode }}
              shifts={[]}
              today={today}
              minDate={addDays(today, -MAX_DAYS_BACK)}
              sectorParam={null}
              canManageCatalog={isAdmin(actor)}
            />
          </EditShell>
        );
      }
      if (state.mode === "correction") {
        return (
          <CorrectionForm
            state={{ ...state, mode: state.mode }}
            hero={{
              subtitle:
                "Esta passagem já foi confirmada. A correção fica registrada com o motivo.",
              context,
            }}
          />
        );
      }
    }
  }

  const result = await getHandoverSummary(db, actor, id);
  if (!result.ok) notFound();
  const { summary } = result;

  // Rascunho não tem resumo: o lugar dele é o formulário daquele turno e dia.
  if (summary.status === "draft") {
    redirect(newHandoverHref(summary.ref, summary.ref.sectorId));
  }

  // Setor inativo é só leitura (P37): nenhuma ação de escrita é oferecida.
  const writable = summary.sectorActive;
  // As abertas NA ENTREGA (D-F4-2): o retrato do instante `delivered_at`, com o
  // status daquele instante calculado pelos eventos. Só aqui (resumo): o
  // formulário de edição e a correção não mostram a seção.
  const openAtDelivery =
    summary.deliveredAt === null
      ? null
      : await listOpenRequestsAtDelivery(db, actor, {
          sectorId: summary.ref.sectorId,
          deliveredAt: summary.deliveredAt,
        });
  const hasHighlighted =
    summary.highlighted.controls.length > 0 ||
    summary.highlighted.stock.length > 0;
  const nextShiftEmpty = summary.nextShiftText === "";
  // O avatar de cada correção é a rota de quem corrigiu (PD-E1): o id vem do `innerJoin` com o
  // usuário, então nunca é nulo aqui.
  const corrections = summary.corrections.map((correction) => ({
    ...correction,
    avatarSrc: avatarUrl(correction.correctedById),
  }));

  return (
    <div className="flex flex-col gap-8 max-md:gap-6">
      <PageHero
        title="Passagem de turno"
        subtitle={`${summary.sectorName} · ${summary.shiftName} · ${formatDateBR(summary.ref.operationalDate)}`}
        backHref="/passagens"
        backLabel="Passagens"
      />
      <RailLayout
        railBelow="stack"
        rail={<DeliveryRail summary={summary} writable={writable} />}
      >
        <div className="flex min-w-0 flex-col gap-4">
          <HandoverSummaryCard summary={summary} />

          {!writable && <ReadOnlySectorNotice />}

          <section
            aria-labelledby="next-shift-heading"
            className="flex flex-col gap-2.5 rounded-[32px] bg-highlight px-8 py-7 text-on-pastel max-md:p-5.5"
          >
            <h2
              id="next-shift-heading"
              className="font-heading text-[26px] leading-none font-black tracking-[-0.025em] max-md:text-[22px]"
            >
              Fica para o próximo turno
            </h2>
            <p
              className={cn(
                "rounded-[22px] bg-on-pastel-soft px-[22px] py-5 text-[16px] leading-[1.55] text-pretty",
                nextShiftEmpty
                  ? "text-on-highlight-soft"
                  : "whitespace-pre-wrap",
              )}
            >
              {nextShiftEmpty
                ? "Nada registrado para o próximo turno."
                : summary.nextShiftText}
            </p>
          </section>

          {openAtDelivery && (
            <OpenRequestsAtDeliverySection
              data={openAtDelivery}
              allHref={requestsHref(
                isAdmin(actor) ? summary.ref.sectorId : null,
              )}
            />
          )}

          <SummaryItemList
            title="Controles"
            items={summary.highlighted.controls}
          />
          <SummaryItemList title="Estoque" items={summary.highlighted.stock} />
          {!hasHighlighted && (
            <p className="px-1 text-muted-foreground">
              Nenhum item com valor ou observação.
            </p>
          )}
          <ZeroedItems
            count={summary.zeroed.count}
            items={summary.zeroed.items}
          />

          <section
            aria-labelledby="occurrences-heading"
            className="flex flex-col gap-2.5 rounded-[32px] bg-card px-8 py-7 max-md:p-5.5"
          >
            <h2
              id="occurrences-heading"
              className="font-heading text-[20px] leading-[normal] font-bold"
            >
              Ocorrências do turno
            </h2>
            {summary.occurrencesText === "" ? (
              <p className="text-[16px] leading-[1.55] text-muted-foreground">
                Nenhuma ocorrência registrada.
              </p>
            ) : (
              <p className="whitespace-pre-wrap text-[16px] leading-[1.55]">
                {summary.occurrencesText}
              </p>
            )}
          </section>

          {corrections.length > 0 && (
            <section
              aria-labelledby="corrections-heading"
              className="flex flex-col gap-4 rounded-[32px] bg-card px-8 py-7 max-md:p-5.5"
            >
              <h2
                id="corrections-heading"
                className="font-heading text-[20px] leading-[normal] font-bold"
              >
                Correções
              </h2>
              <CorrectionsTimeline corrections={corrections} />
            </section>
          )}
        </div>
      </RailLayout>
    </div>
  );
}

// Pílula de 44 em `accent` ("Corrigir", "Corrigir com motivo"). O `surface` traz `bg-card`, que
// no cartão do rail some: o `bg-accent` vem depois. Sem `dark:` na base do `surface`, então o
// `bg-accent` vence nos dois temas.
const ACTION_PILL_CLASS = cn(
  buttonVariants({ variant: "surface", size: "lg" }),
  "gap-2 border-0 bg-accent pr-[18px] pl-3.5 font-heading text-[15px] leading-[normal] font-bold hover:bg-accent hover:brightness-95 dark:hover:brightness-110 [&_svg:not([class*='size-'])]:size-[15px]",
);

// "Ver todas as passagens": texto em `muted-foreground`, 44 de altura, sem fundo. O `ghost` tem
// `dark:hover:bg-accent/50`: o `dark:hover:bg-transparent` repete a variante para vencê-lo.
const TEXT_LINK_CLASS = cn(
  buttonVariants({ variant: "ghost", size: "lg" }),
  "border-0 px-3.5 font-heading text-[15px] leading-[normal] font-bold text-muted-foreground hover:bg-transparent hover:text-foreground dark:hover:bg-transparent",
);

// Id nulo (pessoa removida) nunca vira semente: sem avatar, o marcador é o tile neutro.
function timelinePerson(
  name: string | null,
  id: string | null,
): TimelinePerson {
  return { name: name ?? "—", avatarSrc: id === null ? null : avatarUrl(id) };
}

// O rail "Entrega" (spec §6.3): a linha do tempo, o formulário de confirmar (quem pode) ou o
// aviso de quem entregou, e as ações. Setor inativo: só a linha do tempo e o link de saída.
function DeliveryRail({
  summary,
  writable,
}: {
  summary: HandoverSummary;
  writable: boolean;
}) {
  const { capabilities } = summary;
  return (
    <section
      aria-labelledby="delivery-heading"
      className="flex flex-col gap-4.5 rounded-[28px] bg-card p-6"
    >
      <h2
        id="delivery-heading"
        className="font-heading text-[20px] leading-[normal] font-bold"
      >
        Entrega
      </h2>
      {summary.deliveredAt && (
        <DeliveryTimeline
          deliveredBy={timelinePerson(
            summary.deliveredByName,
            summary.deliveredById,
          )}
          deliveredAt={summary.deliveredAt}
          confirmedBy={
            summary.confirmedAt === null
              ? null
              : timelinePerson(summary.confirmedByName, summary.confirmedById)
          }
          confirmedAt={summary.confirmedAt}
          confirmationNote={summary.confirmationNote}
        />
      )}
      {writable && capabilities.canConfirm && (
        <ConfirmReceiptForm id={summary.id} />
      )}
      {writable &&
        summary.status === "delivered" &&
        !capabilities.canConfirm && (
          <p className="rounded-[16px] bg-info px-3.5 py-3 text-[14px] leading-[1.45] text-info-foreground">
            Você entregou este turno. Outra pessoa do setor confirma o
            recebimento.
          </p>
        )}
      <div className="flex flex-wrap gap-2">
        {writable &&
          summary.status === "delivered" &&
          capabilities.canEditDirectly && (
            <Link
              href={handoverHref(summary.id, { edit: true })}
              className={ACTION_PILL_CLASS}
            >
              <PencilLine aria-hidden="true" strokeWidth={2.4} />
              Corrigir
            </Link>
          )}
        {writable && capabilities.canCorrectWithReason && (
          <Link
            href={handoverHref(summary.id, { edit: true })}
            className={ACTION_PILL_CLASS}
          >
            <PencilLine aria-hidden="true" strokeWidth={2.4} />
            Corrigir com motivo
          </Link>
        )}
        <Link href="/passagens" className={TEXT_LINK_CLASS}>
          Ver todas as passagens
        </Link>
      </div>
    </section>
  );
}
