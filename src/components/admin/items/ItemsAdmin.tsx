import { ArrowUpDown } from "lucide-react";
import Link from "next/link";

import { CadastroEmpty } from "@/components/admin/CadastroEmpty";
import { Pagination } from "@/components/admin/Pagination";
import { SectorSwitcher } from "@/components/admin/SectorSwitcher";
import { PageHero } from "@/components/app-shell/PageHero";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { db } from "@/db";
import { listItems } from "@/features/admin/items";
import { parsePage } from "@/features/admin/pagination";
import {
  listActiveSectors,
  resolveSectorFilter,
} from "@/features/admin/sectors";
import { requireAdmin } from "@/lib/auth/session";
import { cn } from "@/lib/utils";
import { ItemCreateDialog } from "./ItemCreateDialog";
import { ItemListRow } from "./ItemListRow";
import { ITEM_COLUMNS_CLASS } from "./itemGrid";

type ItemsAdminProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const TITLE = "Itens";
const DESCRIPTION = "O que se conta na passagem de cada setor.";
// O hero tem menos respiro embaixo do que o dos outros cadastros: as abas de setor vêm logo depois dele.
const HERO_CLASS = "pb-6 max-md:pb-5";

// Os rótulos das colunas da tabela, só com a área útil de 960px ou mais (abaixo disso a linha empilha e o
// cabeçalho some). Enfeite: `aria-hidden`, cada linha já se descreve sozinha.
const COLUMN_LABELS = ["Ordem", "Item", "Unidade", "Tipo", "Ações"] as const;

export async function ItemsAdmin({ searchParams }: ItemsAdminProps) {
  await requireAdmin();
  const params = await searchParams;
  const sectors = await listActiveSectors(db);
  const selected = resolveSectorFilter(sectors, params.setor);

  if (!selected) {
    return (
      <div className="flex flex-col">
        <PageHero
          title={TITLE}
          subtitle={DESCRIPTION}
          backHref="/admin"
          backLabel="Administração"
          className="pb-11 max-md:pb-8"
        />
        <CadastroEmpty
          title="Nenhum setor ativo."
          description="Cadastre ou reative um setor para criar itens."
          action={
            <Link
              href="/admin/setores"
              className={buttonVariants({ size: "pill-dialog" })}
            >
              Ir para Setores
            </Link>
          }
        />
      </div>
    );
  }

  const page = await listItems(db, {
    sectorId: selected.id,
    page: parsePage(params.pagina),
  });
  // A posição de cada linha conta a lista inteira do setor, não a página: a segunda página começa onde a primeira
  // terminou.
  const offset = (page.page - 1) * page.pageSize;

  return (
    <div className="flex flex-col">
      <PageHero
        title={TITLE}
        subtitle={DESCRIPTION}
        backHref="/admin"
        backLabel="Administração"
        action={
          <ItemCreateDialog sectorId={selected.id} sectorName={selected.name} />
        }
        className={HERO_CLASS}
      >
        <ItemCreateDialog
          sectorId={selected.id}
          sectorName={selected.name}
          trigger="hero-mobile"
        />
      </PageHero>
      <SectorSwitcher
        sectors={sectors}
        selectedId={selected.id}
        pathname="/admin/itens"
      />

      <div className="mt-9 flex flex-col gap-6 max-md:mt-8">
        {page.rows.length === 0 ? (
          <CadastroEmpty
            title={`Nenhum item em ${selected.name}.`}
            description="Crie o primeiro item. É o que o operador conta na passagem."
            action={
              <ItemCreateDialog
                sectorId={selected.id}
                sectorName={selected.name}
                trigger="empty"
              />
            }
          />
        ) : (
          <div className="flex flex-col gap-3">
            <p className="flex items-center gap-2 text-sm leading-[normal] text-muted-foreground">
              <ArrowUpDown
                aria-hidden="true"
                strokeWidth={2.2}
                className="size-4 flex-none"
              />
              A ordem da lista é a ordem da passagem de turno.
            </p>
            <Card variant="panel" className="gap-0 py-2 max-md:py-1">
              <div
                aria-hidden="true"
                className={cn(
                  "hidden border-b border-border pt-3 pb-2.5 font-mono text-[11px] leading-[normal] font-medium tracking-[0.08em] text-muted-foreground uppercase @min-[960px]/main:grid",
                  ITEM_COLUMNS_CLASS,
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
              <ol
                start={offset + 1}
                aria-label={`Itens de ${selected.name}`}
                className="flex flex-col"
              >
                {page.rows.map((item, index) => (
                  <ItemListRow
                    key={item.id}
                    item={item}
                    position={offset + index + 1}
                  />
                ))}
              </ol>
            </Card>
          </div>
        )}

        <Pagination
          page={page.page}
          pageCount={page.pageCount}
          pathname="/admin/itens"
          params={{ setor: selected.id }}
        />
      </div>
    </div>
  );
}
