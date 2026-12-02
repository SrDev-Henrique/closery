import { cn } from "cn";
import Link from "next/link";
import type { ReactNode } from "react";

import { buttonVariants } from "@/components/ui/button";
import type { OpenRequestsNow } from "@/features/requests/types";

import { OpenRequestItem } from "./OpenRequestItem";

// "Ver todas as solicitações": texto de 44px em --muted-foreground que ganha a tinta no hover (o
// protótipo muda só a cor, sem fundo). O `dark:hover:bg-transparent` repete o `dark:` do `ghost`, que
// senão vence o `hover:bg-transparent` no tema escuro.
const ALL_LINK_CLASS = cn(
  buttonVariants({ variant: "ghost", size: "lg" }),
  "border-0 px-4 font-heading text-[15px] leading-[normal] font-bold text-muted-foreground hover:bg-transparent hover:text-foreground dark:hover:bg-transparent",
);

// Seção "Solicitações abertas" do formulário do rascunho, em cartão (raio 32, padding `28 32`, 22 no
// celular, gap 14): as abertas de agora (até 20, as mais antigas no status primeiro) e o atalho para
// criar uma nova ligada a esta passagem. Server-safe: `newRequest` é o botão de cliente.
export function OpenRequestsNowSection({
  data,
  allHref,
  newRequest,
}: {
  data: OpenRequestsNow;
  allHref: string;
  newRequest: ReactNode | null;
}) {
  return (
    <section
      aria-labelledby="open-requests-now-heading"
      className="flex flex-col gap-3.5 rounded-[32px] bg-card px-8 py-7 max-md:p-5.5"
    >
      <div className="flex flex-col gap-1.5">
        <h2
          id="open-requests-now-heading"
          className="font-heading text-[20px] leading-[normal] font-bold"
        >
          Solicitações abertas
        </h2>
        <p className="text-[14px] leading-[normal] text-muted-foreground">
          Do setor, agora. As paradas há mais tempo aparecem primeiro.
        </p>
      </div>
      {data.rows.length === 0 ? (
        <p className="text-muted-foreground">Nenhuma solicitação aberta.</p>
      ) : (
        <ul className="flex flex-col">
          {data.rows.map((request) => (
            <OpenRequestItem
              key={request.id}
              request={request}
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
      <div className="flex flex-wrap items-center gap-2.5">
        {newRequest}
        <Link href={allHref} className={ALL_LINK_CLASS}>
          Ver todas as solicitações
        </Link>
      </div>
    </section>
  );
}
