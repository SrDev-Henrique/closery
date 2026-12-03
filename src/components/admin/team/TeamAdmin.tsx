import { CadastroEmpty } from "@/components/admin/CadastroEmpty";
import { Pagination } from "@/components/admin/Pagination";
import { PageHero } from "@/components/app-shell/PageHero";
import { Card } from "@/components/ui/card";
import { db } from "@/db";
import { parsePage } from "@/features/admin/pagination";
import { listPeople } from "@/features/admin/people";
import { listActiveSectors } from "@/features/admin/sectors";
import { listPendingInvites } from "@/features/admin/teamInvites";
import { requireAdmin } from "@/lib/auth/session";
import { cn } from "@/lib/utils";
import { InviteCard } from "./InviteCard";
import { InviteDialog } from "./InviteDialog";
import { PersonListRow } from "./PersonListRow";
import { INVITE_GRID_CLASS, PEOPLE_COLUMNS_CLASS } from "./teamGrid";

type SearchParams = Record<string, string | string[] | undefined>;

function single(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

// Os rótulos das colunas da tabela de pessoas, só com a área útil de 1000px ou mais (abaixo disso a linha empilha
// e o cabeçalho some). Enfeite: `aria-hidden`, cada linha já se descreve sozinha.
const COLUMN_LABELS = ["Pessoa", "Papel e setor", "Ações"] as const;

// O título de uma seção ("Convites pendentes", "Pessoas") com o contador do total (não o da página).
function SectionHeading({
  id,
  title,
  count,
}: {
  id: string;
  title: string;
  count: number;
}) {
  return (
    <div className="flex items-center gap-3">
      <h2
        id={id}
        className="font-heading text-[32px] leading-[normal] font-black tracking-[-0.03em] max-md:text-[26px]"
      >
        {title}
      </h2>
      <span className="grid h-7 min-w-7 place-items-center rounded-full bg-card px-2 font-mono text-[12.5px] leading-[normal] font-medium tabular-nums">
        {count}
      </span>
    </div>
  );
}

export async function TeamAdmin({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const actor = await requireAdmin();
  const params = await searchParams;
  // Depois do portão: a hora só é lida em render dinâmico.
  const now = new Date();
  const [people, invites, sectors] = await Promise.all([
    listPeople(db, { page: parsePage(params.pagina) }),
    listPendingInvites(db, { page: parsePage(params.convites) }, now),
    listActiveSectors(db),
  ]);
  const pageParams = {
    pagina: single(params.pagina),
    convites: single(params.convites),
  };

  return (
    <div className="flex flex-col">
      <PageHero
        title="Equipe"
        subtitle="Pessoas, papéis e convites."
        backHref="/admin"
        backLabel="Administração"
        action={<InviteDialog sectors={sectors} />}
        className="pb-11 max-md:pb-8"
      >
        <InviteDialog sectors={sectors} trigger="hero-mobile" />
      </PageHero>

      <div className="flex flex-col gap-12 max-md:gap-10">
        <section
          className="flex flex-col gap-5"
          aria-labelledby="pending-invites-title"
        >
          <SectionHeading
            id="pending-invites-title"
            title="Convites pendentes"
            count={invites.total}
          />
          {invites.rows.length === 0 ? (
            <CadastroEmpty
              title="Nenhum convite pendente."
              description="Quem você convidar aparece aqui até aceitar o convite."
            />
          ) : (
            <ul className={INVITE_GRID_CLASS}>
              {invites.rows.map((invite) => (
                <InviteCard key={invite.id} invite={invite} />
              ))}
            </ul>
          )}
          <Pagination
            page={invites.page}
            pageCount={invites.pageCount}
            pathname="/admin/equipe"
            params={pageParams}
            param="convites"
            label="Paginação dos convites pendentes"
          />
        </section>

        <section className="flex flex-col gap-5" aria-labelledby="people-title">
          <SectionHeading
            id="people-title"
            title="Pessoas"
            count={people.total}
          />
          <Card variant="panel" className="gap-0 py-2 max-md:py-1">
            <div
              aria-hidden="true"
              className={cn(
                "hidden border-b border-border pt-3 pb-2.5 font-mono text-[11px] leading-[normal] font-medium tracking-[0.08em] text-muted-foreground uppercase @min-[1000px]/main:grid",
                PEOPLE_COLUMNS_CLASS,
              )}
            >
              {COLUMN_LABELS.map((label) => (
                <span
                  key={label}
                  className={label === "Ações" ? "text-right" : undefined}
                >
                  {label}
                </span>
              ))}
            </div>
            <ul className="flex flex-col">
              {people.rows.map((person) => (
                <PersonListRow
                  key={person.id}
                  person={person}
                  isSelf={person.id === actor.userId}
                  sectors={sectors}
                />
              ))}
            </ul>
          </Card>
          <Pagination
            page={people.page}
            pageCount={people.pageCount}
            pathname="/admin/equipe"
            params={pageParams}
            label="Paginação das pessoas"
          />
        </section>
      </div>
    </div>
  );
}
