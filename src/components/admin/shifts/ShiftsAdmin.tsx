import Link from "next/link";

import { CadastroEmpty } from "@/components/admin/CadastroEmpty";
import { Pagination } from "@/components/admin/Pagination";
import { SectorSwitcher } from "@/components/admin/SectorSwitcher";
import { PageHero } from "@/components/app-shell/PageHero";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { db } from "@/db";
import { parsePage } from "@/features/admin/pagination";
import {
  listActiveSectors,
  resolveSectorFilter,
} from "@/features/admin/sectors";
import { getShiftFormDefaults, listShifts } from "@/features/admin/shifts";
import { requireAdmin } from "@/lib/auth/session";

import { ShiftCreateDialog } from "./ShiftCreateDialog";
import { ShiftListRow } from "./ShiftListRow";

type ShiftsAdminProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const TITLE = "Turnos";
const DESCRIPTION =
  "Horários de cada setor. Um turno pode passar da meia-noite.";
// O hero tem menos respiro embaixo do que o dos outros cadastros: as abas de setor vêm logo depois dele.
const HERO_CLASS = "pb-6 max-md:pb-5";

export async function ShiftsAdmin({ searchParams }: ShiftsAdminProps) {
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
          description="Cadastre ou reative um setor para criar turnos."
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

  const [page, defaults] = await Promise.all([
    listShifts(db, { sectorId: selected.id, page: parsePage(params.pagina) }),
    getShiftFormDefaults(db, selected.id),
  ]);

  return (
    <div className="flex flex-col">
      <PageHero
        title={TITLE}
        subtitle={DESCRIPTION}
        backHref="/admin"
        backLabel="Administração"
        action={
          <ShiftCreateDialog
            sectorId={selected.id}
            sectorName={selected.name}
            defaults={defaults}
          />
        }
        className={HERO_CLASS}
      >
        <ShiftCreateDialog
          sectorId={selected.id}
          sectorName={selected.name}
          defaults={defaults}
          trigger="hero-mobile"
        />
      </PageHero>
      <SectorSwitcher
        sectors={sectors}
        selectedId={selected.id}
        pathname="/admin/turnos"
      />

      <div className="mt-9 flex flex-col gap-6 max-md:mt-8">
        {page.rows.length === 0 ? (
          <CadastroEmpty
            title={`Nenhum turno em ${selected.name}.`}
            description="Crie o primeiro turno. A passagem de turno usa esses horários."
            action={
              <ShiftCreateDialog
                sectorId={selected.id}
                sectorName={selected.name}
                defaults={defaults}
                trigger="empty"
              />
            }
          />
        ) : (
          <Card variant="panel" className="py-1.5 max-md:py-1">
            <ul
              aria-label={`Turnos de ${selected.name}`}
              className="flex flex-col"
            >
              {page.rows.map((shift) => (
                <ShiftListRow key={shift.id} shift={shift} />
              ))}
            </ul>
          </Card>
        )}

        <Pagination
          page={page.page}
          pageCount={page.pageCount}
          pathname="/admin/turnos"
          params={{ setor: selected.id }}
        />
      </div>
    </div>
  );
}
