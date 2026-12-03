import { CadastroEmpty } from "@/components/admin/CadastroEmpty";
import { Pagination } from "@/components/admin/Pagination";
import { SectorCard } from "@/components/admin/sectors/SectorCard";
import { SectorCreateDialog } from "@/components/admin/sectors/SectorCreateDialog";
import { SectorInactiveRow } from "@/components/admin/sectors/SectorInactiveRow";
import { SECTOR_GRID_CLASS } from "@/components/admin/sectors/sectorGrid";
import { PageHero } from "@/components/app-shell/PageHero";
import { db } from "@/db";
import { parsePage } from "@/features/admin/pagination";
import {
  listSectors,
  suggestColorForNewSector,
} from "@/features/admin/sectors";
import { requireAdmin } from "@/lib/auth/session";

type SectorsAdminProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

// Lê tudo dentro do <Suspense> da página: o portão (requireAdmin) vem antes de
// qualquer leitura, e o título só aparece para quem passa por ele.
export async function SectorsAdmin({ searchParams }: SectorsAdminProps) {
  await requireAdmin();
  const params = await searchParams;
  const [data, suggestedColor] = await Promise.all([
    listSectors(db, { page: parsePage(params.pagina) }, new Date()),
    suggestColorForNewSector(db),
  ]);

  // A consulta já traz os ativos primeiro; aqui só se separa na hora de desenhar. Na página 1 sem nenhum
  // ativo não existe ativo em lugar nenhum (eles vêm antes): é o vazio, com os inativos (se houver) embaixo.
  const active = data.rows.filter((row) => row.active);
  const inactive = data.rows.filter((row) => !row.active);

  return (
    <div className="flex flex-col">
      <PageHero
        title="Setores"
        subtitle="Onde cada pessoa trabalha. Turnos e itens são cadastrados por setor."
        backHref="/admin"
        backLabel="Administração"
        action={<SectorCreateDialog suggestedColor={suggestedColor} />}
        className="pb-11 max-md:pb-8"
      >
        <SectorCreateDialog
          suggestedColor={suggestedColor}
          trigger="hero-mobile"
        />
      </PageHero>

      <div className="flex flex-col gap-10 max-md:gap-8">
        {active.length > 0 ? (
          <ul aria-label="Setores ativos" className={SECTOR_GRID_CLASS}>
            {active.map((row) => (
              <SectorCard key={row.id} sector={row} />
            ))}
          </ul>
        ) : data.page === 1 ? (
          <CadastroEmpty
            title="Nenhum setor ainda."
            description="Crie o primeiro setor para cadastrar turnos, itens e convidar operadores."
            action={
              <SectorCreateDialog
                suggestedColor={suggestedColor}
                trigger="empty"
              />
            }
          />
        ) : null}

        {inactive.length > 0 ? (
          <section
            aria-labelledby="setores-inativos"
            className="flex flex-col gap-4"
          >
            <div className="flex items-center gap-3">
              <h2
                id="setores-inativos"
                className="font-heading text-[32px] leading-[normal] font-black tracking-[-0.03em] max-md:text-[26px]"
              >
                Inativos
              </h2>
              <span className="grid h-7 min-w-7 place-items-center rounded-full bg-card px-2 font-mono text-[13px] leading-[normal] font-medium tabular-nums">
                {inactive.length}
              </span>
            </div>
            <ul aria-label="Setores inativos" className="flex flex-col gap-3">
              {inactive.map((row) => (
                <SectorInactiveRow key={row.id} sector={row} />
              ))}
            </ul>
          </section>
        ) : null}

        <Pagination
          page={data.page}
          pageCount={data.pageCount}
          pathname="/admin/setores"
          params={{}}
        />
      </div>
    </div>
  );
}
