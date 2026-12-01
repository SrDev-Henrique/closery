import { cn } from "cn";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import {
  formatDateBR,
  formatTimeBR,
  saoPauloParts,
} from "@/features/handovers/saoPaulo";
import type { OpenRequestsAtDelivery } from "@/features/requests/types";

import { OpenRequestItem } from "./OpenRequestItem";

// "Ver todas as solicitações": texto em `muted-foreground`, pílula de 44 sem fundo (handoff #3).
// `dark:hover:bg-transparent` repete o `dark:` do `ghost` (um `dark:hover:bg-*` da base venceria).
const SEE_ALL_CLASS = cn(
  buttonVariants({ variant: "ghost", size: "lg" }),
  "border-0 px-4 font-heading text-[15px] leading-[normal] font-bold text-muted-foreground hover:bg-transparent hover:text-foreground dark:hover:bg-transparent",
);

// Seção "Solicitações abertas" do resumo da passagem, no cartão do handoff #3 (raio 32, padding
// 28/32): como estavam no instante da entrega (status e "parada" daquele instante), com
// "Agora: …" quando o status mudou depois. Só leitura: criar é no formulário e na tela própria.
export function OpenRequestsAtDeliverySection({
  data,
  allHref,
}: {
  data: OpenRequestsAtDelivery;
  allHref: string;
}) {
  const when = `${formatDateBR(saoPauloParts(data.deliveredAt).date)} às ${formatTimeBR(data.deliveredAt)}`;
  return (
    <section
      aria-labelledby="open-requests-delivery-heading"
      className="flex flex-col gap-3.5 rounded-[32px] bg-card px-8 py-7 max-md:p-5.5"
    >
      <div className="flex flex-col gap-1.5">
        <h2
          id="open-requests-delivery-heading"
          className="font-heading text-[20px] leading-[normal] font-bold"
        >
          Solicitações abertas
        </h2>
        <p className="text-sm leading-[normal] text-muted-foreground">
          {`Como estavam na entrega, em ${when}.`}
        </p>
      </div>
      {data.rows.length === 0 ? (
        <p className="text-muted-foreground">
          Nenhuma solicitação aberta na entrega.
        </p>
      ) : (
        <ul className="flex flex-col">
          {data.rows.map((request) => (
            <OpenRequestItem
              key={request.id}
              request={request}
              statusNow={request.statusNow}
              badgeIcons={false}
            />
          ))}
        </ul>
      )}
      {data.total > data.rows.length && (
        <p className="text-sm text-muted-foreground tabular-nums">
          Mostrando {data.rows.length} de {data.total}.
        </p>
      )}
      <div className="flex flex-wrap gap-2.5">
        <Link href={allHref} className={SEE_ALL_CLASS}>
          Ver todas as solicitações
        </Link>
      </div>
    </section>
  );
}
