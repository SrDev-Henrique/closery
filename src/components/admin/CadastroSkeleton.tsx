import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

// O esqueleto das telas de cadastro do admin, com a mesma grade da tela real para o título não pular quando
// ela chega: o hero (voltar, `h1`, botão "Novo …" e descrição) e o cartão `panel` com as linhas. As duas
// partes são separadas porque Turnos e Itens põem as abas de setor entre elas. Servidor: só desenha.

// O hero do `PageHero` com ação: `pt-6` (12 no celular), gap de 14, voltar de 36, `h1` de 72 (60 com a área
// útil abaixo de 900 e 44 no celular, vezes 0,95) e o botão de 52 à direita; 44 de respiro embaixo (32 no
// celular). No celular o botão desce para a largura toda embaixo da descrição (que ocupa duas linhas), como o
// `hero-mobile` da tela real. `className` troca o respiro de baixo quando a tela real também o troca (Turnos e
// Itens, com as abas logo abaixo).
export function CadastroHeroSkeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "flex flex-col items-start gap-3.5 pt-6 pb-11 max-md:pt-3 max-md:pb-8",
        className,
      )}
    >
      <Skeleton className="h-9 w-[141px] rounded-full" />
      <div className="flex w-full items-center justify-between gap-3">
        <Skeleton className="h-[68px] w-72 max-w-full rounded-2xl max-md:h-[42px] max-md:w-44 md:@max-[899px]/main:h-[57px]" />
        <Skeleton className="h-[52px] w-40 flex-none rounded-full max-md:hidden" />
      </div>
      <Skeleton className="h-[26px] w-full max-w-lg max-md:h-[52px]" />
      <Skeleton className="hidden h-[52px] w-full rounded-full max-md:block" />
    </div>
  );
}

// As abas de setor (`SectorSwitcher`): pílulas de 44 com a mesma linha rolável, de ponta a ponta no celular. Só
// a linha, sem o espaço até a lista: quem monta a página o põe como a tela real.
const TABS = [
  { key: "aba-1", width: "w-24" },
  { key: "aba-2", width: "w-28" },
  { key: "aba-3", width: "w-36" },
  { key: "aba-4", width: "w-28" },
];

export function SectorTabsSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="-mx-1 -my-1 flex gap-2 overflow-hidden px-1 py-1 max-md:-mx-4 max-md:px-4"
    >
      {TABS.map((tab) => (
        <Skeleton
          key={tab.key}
          className={cn("h-11 flex-none rounded-full", tab.width)}
        />
      ))}
    </div>
  );
}

// O cartão da lista: linhas de 76 com o tile redondo, o nome e as duas ações (no celular as ações descem para
// baixo do nome, como na lista real).
export function CadastroListSkeleton({ rows = 4 }: { rows?: number }) {
  const keys = Array.from({ length: rows }, (_, index) => `linha-${index}`);

  return (
    <Card variant="panel" className="py-1.5 max-md:py-1">
      <ul aria-busy="true" aria-label="Carregando" className="flex flex-col">
        {keys.map((key) => (
          <li
            key={key}
            className="flex min-h-[76px] flex-wrap items-center gap-x-4 gap-y-3 border-t border-border py-3.5 first:border-t-0"
          >
            <Skeleton className="size-11 flex-none rounded-full" />
            <Skeleton className="h-5 w-40 max-w-full flex-1 basis-[180px]" />
            <div className="flex gap-2 max-md:ml-15">
              <Skeleton className="h-10 w-[70px] rounded-full max-md:h-11" />
              <Skeleton className="h-10 w-[93px] rounded-full max-md:h-11" />
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}
