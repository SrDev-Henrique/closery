import { formatQuantity } from "@/features/handovers/quantity";
import { itemCountLabel } from "@/features/requests/text";
import type { RequestDetailView } from "@/features/requests/types";

import { PanelSection } from "./RequestDetailBody";

// Itens da solicitação, nas duas peles (a da página, em cartão `panel`, e a do
// preview, em bloco). O texto "{qtd} {unidade}" fica num nó acessível só: o E2E
// procura "12 rolo". Classes inteiras e estáticas.
export function RequestItems({
  items,
  layout,
}: {
  items: RequestDetailView["items"];
  layout: "page" | "sheet";
}) {
  if (layout === "sheet") {
    return (
      <section className="flex min-w-0 flex-col gap-3">
        <h3 className="font-heading text-[19px] leading-[normal] font-bold tracking-[-0.01em]">
          Itens
        </h3>
        {items.length === 0 ? (
          <p className="text-[14.5px] leading-[normal] text-muted-foreground">
            Nenhum item.
          </p>
        ) : (
          <ul className="flex flex-col rounded-[22px] bg-accent py-1">
            {items.map((line) => (
              <li
                key={line.itemId}
                className="mx-4 flex items-center justify-between gap-3 border-t border-border py-3 text-[14.5px] leading-[normal] first:border-t-0"
              >
                <span className="min-w-0 break-words">{line.name}</span>
                <span className="flex-none font-heading font-bold tabular-nums">
                  {formatQuantity(line.quantity)} {line.unit}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    );
  }

  return (
    <PanelSection
      id="request-items-title"
      title="Itens"
      size="main"
      aside={
        // Sem itens o protótipo não mostra a contagem: só "Nenhum item." embaixo.
        items.length === 0 ? undefined : (
          <span className="font-mono text-[13px] leading-[normal] font-medium text-muted-foreground">
            {itemCountLabel(items.length)}
          </span>
        )
      }
    >
      {items.length === 0 ? (
        <p className="text-[15px] leading-[normal] text-muted-foreground">
          Nenhum item.
        </p>
      ) : (
        <ul className="flex flex-col rounded-[22px] bg-accent py-1">
          {items.map((line) => (
            <li
              key={line.itemId}
              className="mx-[18px] flex items-center justify-between gap-4 border-t border-border py-3.5 first:border-t-0"
            >
              <span className="min-w-0 text-[15.5px] leading-[1.35] break-words">
                {line.name}
              </span>
              <span className="flex flex-none items-baseline gap-1.5">
                <span className="font-heading text-[20px] leading-[normal] font-black tabular-nums">
                  {formatQuantity(line.quantity)}
                </span>{" "}
                <span className="font-mono text-[12px] leading-[normal] font-medium text-muted-foreground">
                  {line.unit}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </PanelSection>
  );
}
