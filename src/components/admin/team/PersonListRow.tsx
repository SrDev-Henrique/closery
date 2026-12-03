import { InactiveBadge } from "@/components/admin/InactiveBadge";
import { UserAvatar } from "@/components/app-shell/UserAvatar";
import { Badge } from "@/components/ui/badge";
import type { PersonRow } from "@/features/admin/people";
import type { SectorChoice } from "@/features/admin/sectors";
import { SECTOR_COLOR_BG } from "@/features/sectors/colors";
import { avatarTilt } from "@/lib/avatarTilt";
import { avatarUrl } from "@/lib/avatarUrl";
import { cn } from "@/lib/utils";
import { PasswordResetLinkButton } from "./PasswordResetLinkButton";
import { PersonRowActions } from "./PersonRowActions";
import { ROLE_LABELS } from "./roleOptions";
import { PEOPLE_COLUMNS_CLASS, PERSON_INDENT_CLASS } from "./teamGrid";

// O setor da linha: o nome, com "(inativo)" se o setor foi desativado; sem setor, nada.
function sectorText(person: PersonRow): string | null {
  if (!person.sectorName) return null;
  return person.sectorActive === false
    ? `${person.sectorName} (inativo)`
    : person.sectorName;
}

// A linha de uma pessoa na tabela da Equipe: PESSOA (o avatar de 44 com a inclinação da chave, o nome, o e-mail e os
// selos "Você" e "Inativo"), PAPEL E SETOR (o chip do papel e o setor com a bolinha da cor dele, ou "Todos os
// setores" para o administrador) e AÇÕES. Com a área útil de 1000px ou mais são as três colunas de `teamGrid.ts`;
// abaixo disso a linha empilha e o papel e as ações ficam recuados até o texto ao lado do avatar. A própria conta
// mostra só "Nova senha" e a nota de hoje. A pessoa inativa esmaece o avatar (cinza a 50%) e põe nome, e-mail e
// papel em `muted-foreground`, sem opacidade (o contraste fica). Servidor: só desenha; as ações são clientes.
export function PersonListRow({
  person,
  isSelf,
  sectors,
}: {
  person: PersonRow;
  isSelf: boolean;
  sectors: readonly SectorChoice[];
}) {
  const sector = sectorText(person);
  const mutedText = person.active ? undefined : "text-muted-foreground";

  return (
    <li
      className={cn(
        "grid grid-cols-1 gap-y-3 border-t border-border py-4 first:border-t-0 @min-[1000px]/main:items-center",
        PEOPLE_COLUMNS_CLASS,
      )}
    >
      <div className="flex min-w-0 items-center gap-3.5">
        <UserAvatar
          src={avatarUrl(person.id)}
          size={44}
          tilt={Number.parseFloat(avatarTilt(person.id))}
          className={cn(!person.active && "opacity-50 grayscale")}
        />
        <div className="flex min-w-0 flex-col gap-0.5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span
              className={cn(
                "min-w-0 text-base leading-[normal] font-semibold break-words",
                mutedText,
              )}
            >
              {person.name}
            </span>
            {isSelf && (
              <Badge className="h-[22px] px-2 font-mono text-[10.5px] leading-5 font-medium tracking-[0.06em] uppercase">
                Você
              </Badge>
            )}
            {!person.active && <InactiveBadge />}
          </div>
          <span className="truncate text-[13.5px] leading-[normal] text-muted-foreground">
            {person.email}
          </span>
        </div>
      </div>

      <div
        className={cn(
          "flex flex-wrap items-center gap-x-2.5 gap-y-1.5",
          PERSON_INDENT_CLASS,
        )}
      >
        <span
          className={cn(
            "inline-flex h-[26px] items-center rounded-full bg-accent px-3 font-mono text-[11.5px] leading-[normal] font-medium",
            mutedText,
          )}
        >
          {ROLE_LABELS[person.role]}
        </span>
        {person.role === "admin" ? (
          <span className="text-sm leading-[normal] text-muted-foreground">
            Todos os setores
          </span>
        ) : (
          sector && (
            <span
              className={cn(
                "inline-flex min-w-0 items-center gap-2 text-sm leading-[normal]",
                mutedText,
              )}
            >
              {person.sectorColor && (
                <span
                  aria-hidden="true"
                  className={cn(
                    "size-[9px] flex-none rounded-full",
                    SECTOR_COLOR_BG[person.sectorColor],
                  )}
                />
              )}
              {sector}
            </span>
          )
        )}
      </div>

      <div
        className={cn(
          "flex flex-col items-start gap-2 @min-[1000px]/main:items-end",
          PERSON_INDENT_CLASS,
        )}
      >
        <div className="flex flex-wrap gap-2 @min-[1000px]/main:justify-end">
          {isSelf ? (
            <PasswordResetLinkButton
              personId={person.id}
              personName={person.name}
            />
          ) : (
            <PersonRowActions person={person} sectors={sectors} />
          )}
        </div>
        {isSelf && (
          <p className="text-[13px] leading-[1.4] text-pretty text-muted-foreground @min-[1000px]/main:text-right">
            Peça a outro administrador para mudar a sua conta.
          </p>
        )}
      </div>
    </li>
  );
}
