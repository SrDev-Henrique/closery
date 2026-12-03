import Link from "next/link";

import { SINGLE_BAR_CLASS } from "@/components/dashboard/chartColors";
import { Card } from "@/components/ui/card";
import { barPercent } from "@/features/dashboard/format";

export type BarListRow = {
  key: string;
  label: string;
  context?: string | null;
  value: number;
  valueText: string;
  // Só a lista numerada (sem `bars`) usa: a unidade vai ao lado do número, em mono.
  unit?: string;
  detail: string;
  href: string;
};

// Padding do cartão do dashboard: 22px (o README), no `--card-spacing` do `panel`
// (o do celular, 20px, continua o da variante). `h-full`: em duas colunas a linha da grade estica o cartão
// mais baixo até a altura do outro.
const CARD_CLASS =
  "h-full gap-1 [--card-spacing:--spacing(5.5)] max-md:[--card-spacing:--spacing(5.5)]";

// O `bg-card` explícito na linha é o repouso real (a linha mora num cartão) e é o que o guarda de
// contraste (`themeContrast.test.ts`) mede contra o hover accent.
const ROW_CLASS =
  "-mx-2.5 flex rounded-2xl bg-card px-2.5 text-card-foreground outline-none transition-colors hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none";

function RowLabel({
  label,
  context,
}: {
  label: string;
  context?: string | null;
}) {
  return (
    <span className="text-[15px] leading-[normal] font-semibold">
      {label}
      {context && (
        <>
          {" "}
          <span className="font-normal text-muted-foreground">
            {`· ${context}`}
          </span>
        </>
      )}
    </span>
  );
}

// O cartão do dashboard: título (o `label`, que também nomeia a lista) e, abaixo, as linhas.
// Com `bars`, o valor fica escrito ao lado do nome e uma barra proporcional ao maior valor
// mostrado vai embaixo; sem `bars`, uma lista numerada (rank, nome, quantidade com unidade).
// Cada linha é um link.
export function BarList({
  label,
  description,
  rows,
  bars,
  emptyText,
  moreText,
}: {
  label: string;
  description?: string;
  rows: readonly BarListRow[];
  bars: boolean;
  emptyText: string;
  moreText: string | null;
}) {
  const max = Math.max(0, ...rows.map((row) => row.value));
  return (
    <Card variant="panel" className={CARD_CLASS}>
      <div className="flex flex-col gap-1 pb-2">
        <h3 className="font-heading text-[19px] leading-[normal] font-bold">
          {label}
        </h3>
        {description && (
          <p className="text-[13.5px] leading-[normal] text-muted-foreground">
            {description}
          </p>
        )}
      </div>
      {rows.length === 0 && (
        <p className="text-[14.5px] leading-[normal] text-muted-foreground">
          {emptyText}
        </p>
      )}
      {rows.length > 0 && bars && (
        <ul aria-label={label} className="flex flex-col">
          {rows.map((row) => (
            <li key={row.key}>
              <Link
                href={row.href}
                className={`group/bar-row min-h-11 flex-col gap-2 py-3 ${ROW_CLASS}`}
              >
                <span className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                  <RowLabel label={row.label} context={row.context} />{" "}
                  <span className="flex items-baseline gap-2 whitespace-nowrap">
                    <span className="font-heading text-[15px] leading-[normal] font-bold tabular-nums">
                      {row.valueText}
                    </span>{" "}
                    <span className="text-[12.5px] leading-[normal] text-muted-foreground">
                      {row.detail}
                    </span>
                  </span>
                </span>
                <span
                  aria-hidden="true"
                  // accent, não muted: na paleta nova muted = card e o trilho sumia.
                  // No hover a linha vira accent e o trilho troca para card: as
                  // duas cores trocam de lugar e a razão fica a do repouso, nos
                  // dois temas. Sem a troca o trilho sumia no hover (P109; o
                  // guarda é o themeContrast.test.ts).
                  className="h-2 w-full overflow-hidden rounded-full bg-accent transition-colors group-hover/bar-row:bg-card motion-reduce:transition-none"
                >
                  <span
                    className={`block h-full rounded-full ${SINGLE_BAR_CLASS}`}
                    style={{ width: `${barPercent(row.value, max)}%` }}
                  />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {rows.length > 0 && !bars && (
        <ol aria-label={label} className="flex flex-col">
          {rows.map((row, index) => (
            <li key={row.key} className={index > 0 ? "border-t" : undefined}>
              <Link
                href={row.href}
                className={`min-h-14 items-center gap-3.5 py-1.5 ${ROW_CLASS}`}
              >
                <span className="w-[26px] flex-none font-mono text-xs leading-[normal] font-medium text-muted-foreground tabular-nums">
                  {String(index + 1).padStart(2, "0")}
                </span>{" "}
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <RowLabel label={row.label} context={row.context} />{" "}
                  <span className="text-[12.5px] leading-[normal] text-muted-foreground">
                    {row.detail}
                  </span>
                </span>{" "}
                <span className="flex flex-none items-baseline gap-1.5">
                  <span className="font-heading text-xl leading-[normal] font-black tabular-nums">
                    {row.valueText}
                  </span>
                  {row.unit && (
                    <>
                      {" "}
                      <span className="font-mono text-xs leading-[normal] font-medium text-muted-foreground">
                        {row.unit}
                      </span>
                    </>
                  )}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
      {moreText && (
        <p className="pt-2 text-[12.5px] leading-[normal] text-muted-foreground">
          {moreText}
        </p>
      )}
    </Card>
  );
}
