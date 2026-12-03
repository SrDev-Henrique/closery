import { cn } from "cn";

import type { InviteDetails } from "@/features/invites/inviteQueries";
import { inviteSentenceParts } from "@/features/invites/inviteSentence";
import { SECTOR_COLOR_BG } from "@/features/sectors/colors";

// A frase do convite ("Ana te convidou para o setor [Carga] como Operador."): o setor vira um chip de 30px
// dentro do texto, com a bolinha na cor dele (a cor é do setor, nunca da ordem). O chip fica sobre o fundo da
// página em `card`, como no protótipo. Quem lê com leitor de tela ouve a frase corrida: a bolinha é
// decorativa. Servidor, sem estado.
type InviteSentenceProps = {
  details: Pick<
    InviteDetails,
    "role" | "sectorName" | "sectorColor" | "inviterName"
  >;
};

export function InviteSentence({ details }: InviteSentenceProps) {
  const { before, sector, after } = inviteSentenceParts(details);
  if (!sector) return <>{before}</>;

  return (
    <>
      {before}{" "}
      <span className="mx-0.5 inline-flex h-[30px] items-center gap-[7px] rounded-full bg-card pr-3 pl-2.5 align-middle font-heading text-[0.85em] leading-none font-bold">
        {details.sectorColor ? (
          <span
            aria-hidden="true"
            className={cn(
              "size-2.5 shrink-0 rounded-full",
              SECTOR_COLOR_BG[details.sectorColor],
            )}
          />
        ) : null}
        {sector}
      </span>{" "}
      {after}
    </>
  );
}
