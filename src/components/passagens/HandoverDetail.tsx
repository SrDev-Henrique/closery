import { cn } from "cn";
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
  formatDateAtTimeBR,
  formatDateBR,
  todayInSaoPaulo,
} from "@/features/handovers/saoPaulo";
import { getHandoverSummary } from "@/features/handovers/summary";
import { handoverHref, newHandoverHref } from "@/features/handovers/urls";
import { listOpenRequestsAtDelivery } from "@/features/requests/open";
import { requestsHref } from "@/features/requests/urls";
import { requireUser } from "@/lib/auth/session";

import { ConfirmReceiptForm } from "./ConfirmReceiptForm";
import { CorrectionForm } from "./CorrectionForm";
import { CorrectionsTimeline } from "./CorrectionsTimeline";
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
  children,
}: {
  description: string;
  context: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">
          Corrigir passagem
        </h1>
        <p className="text-muted-foreground">{description}</p>
        <p className="text-sm text-muted-foreground">{context}</p>
      </header>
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

  const result = await getHandoverSummary(db, actor, id);
  if (!result.ok) notFound();
  const { summary } = result;

  // Rascunho não tem resumo: o lugar dele é o formulário daquele turno e dia.
  if (summary.status === "draft") {
    redirect(newHandoverHref(summary.ref, summary.ref.sectorId));
  }

  // ?editar=1: o formulário só aparece para quem pode (quem entregou e o admin
  // na entregue; só o admin, com motivo, na confirmada). Quem não pode cai no
  // resumo, sem aviso de que a opção existe.
  const params = await searchParams;
  if (params.editar === "1") {
    const editable = await getHandoverFormStateById(db, actor, id);
    if (editable.ok) {
      const { state } = editable;
      const context = `${state.sectorName} · ${state.shiftName} · ${formatDateBR(state.ref.operationalDate)}`;
      if (state.mode === "edit") {
        const today = todayInSaoPaulo(new Date());
        return (
          <EditShell
            description="As alterações valem na hora. Quem recebe vê a versão atual."
            context={context}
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
          <EditShell
            description="Esta passagem já foi confirmada. A correção fica registrada com o motivo."
            context={context}
          >
            <CorrectionForm state={{ ...state, mode: state.mode }} />
          </EditShell>
        );
      }
    }
  }

  // Setor inativo é só leitura (P37): nenhuma ação de escrita é oferecida.
  const writable = summary.sectorActive;
  const { capabilities } = summary;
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

  return (
    <div className="flex flex-col gap-8">
      <PageHero
        title="Passagem de turno"
        subtitle={`${summary.sectorName} · ${summary.shiftName} · ${formatDateBR(summary.ref.operationalDate)}`}
        backHref="/passagens"
        backLabel="Passagens"
      />
      <RailLayout
        railBelow="stack"
        rail={
          <div className="flex flex-col gap-4">
            <section
              aria-labelledby="delivery-heading"
              className="flex flex-col gap-4.5 rounded-[28px] bg-card p-6"
            >
              <h2
                id="delivery-heading"
                className="font-heading text-[20px] leading-none font-bold"
              >
                Entrega
              </h2>
              <ol className="flex flex-col">
                {summary.deliveredAt && (
                  <li className="flex gap-3 pb-4.5">
                    <div className="relative flex w-10 flex-none justify-center">
                      <span className="absolute top-11 bottom-0.5 w-0.5 rounded-sm bg-border" />
                      <span className="size-10 rounded-[14px] border-2 border-dashed border-muted-foreground/60" />
                    </div>
                    <div className="flex flex-col gap-0.75 pt-0.5">
                      <span className="font-mono text-[11px] leading-none font-medium tracking-[0.06em] uppercase text-muted-foreground">
                        Entregue
                      </span>
                      <span className="text-[15px] leading-[1.4]">
                        {`Entregue por ${summary.deliveredByName ?? "—"} em ${formatDateAtTimeBR(summary.deliveredAt)}.`}
                      </span>
                    </div>
                  </li>
                )}
                {summary.confirmedAt && (
                  <li className="flex gap-3">
                    <div className="flex w-10 flex-none justify-center">
                      <span className="size-10 rounded-[14px] bg-on-pastel-success-soft" />
                    </div>
                    <div className="flex min-w-0 flex-col gap-0.75 pt-0.5">
                      <span className="font-mono text-[11px] leading-none font-medium tracking-[0.06em] uppercase text-muted-foreground">
                        Recebimento
                      </span>
                      <span className="text-[15px] leading-[1.4]">
                        {`Recebido por ${summary.confirmedByName ?? "—"} em ${formatDateAtTimeBR(summary.confirmedAt)}.`}
                      </span>
                      {summary.confirmationNote && (
                        <span className="mt-1.5 rounded-[16px] bg-accent p-3.5 text-[14px] leading-[1.45] whitespace-pre-wrap">
                          {`Observação do recebimento: ${summary.confirmationNote}`}
                        </span>
                      )}
                    </div>
                  </li>
                )}
              </ol>
              {writable && capabilities.canConfirm && (
                <ConfirmReceiptForm id={summary.id} />
              )}
              {writable &&
                summary.status === "delivered" &&
                !capabilities.canConfirm && (
                  <p className="text-muted-foreground">
                    Você entregou este turno. Outra pessoa do setor confirma o
                    recebimento.
                  </p>
                )}
            </section>
            <div className="flex flex-wrap gap-3">
              {writable &&
                summary.status === "delivered" &&
                capabilities.canEditDirectly && (
                  <Link
                    href={handoverHref(summary.id, { edit: true })}
                    className={buttonVariants({ variant: "outline" })}
                  >
                    Corrigir
                  </Link>
                )}
              {writable && capabilities.canCorrectWithReason && (
                <Link
                  href={handoverHref(summary.id, { edit: true })}
                  className={buttonVariants({ variant: "outline" })}
                >
                  Corrigir com motivo
                </Link>
              )}
              <Link
                href="/passagens"
                className={buttonVariants({ variant: "ghost" })}
              >
                Ver todas as passagens
              </Link>
            </div>
          </div>
        }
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

          {summary.corrections.length > 0 && (
            <section
              aria-labelledby="corrections-heading"
              className="flex flex-col gap-3"
            >
              <h2 id="corrections-heading" className="text-lg font-semibold">
                Correções
              </h2>
              <CorrectionsTimeline corrections={summary.corrections} />
            </section>
          )}
        </div>
      </RailLayout>
    </div>
  );
}
