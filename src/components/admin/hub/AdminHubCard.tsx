import { ArrowUpRight, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";
import { HUB_WIDE_CLASS } from "./hubGrid";

type AdminHubCardProps = {
  href: string;
  title: string;
  description: string;
  icon: LucideIcon;
  // O número grande e a unidade ao lado ("pessoas ativas", "ativos"): a unidade já vem no plural certo.
  count: number;
  unit: string;
  // Acrescenta ao nome acessível depois do número ("2 convites pendentes" na Equipe).
  nameSuffix?: string;
  // O selo de estado no lugar da seta (primeiro acesso). Escrito como frase; a caixa alta é visual.
  tag?: string;
  // O cartão invertido (fundo `primary`): o "Comece aqui" do primeiro acesso. Não muda no hover.
  inverted?: boolean;
  // Ocupa 2 colunas da grade (a Equipe).
  wide?: boolean;
  // À direita da base do cartão (a pilha de avatares, as bolinhas dos setores).
  children?: ReactNode;
};

// Um cadastro no hub de /admin: o cartão inteiro é o link. O nome acessível é "{Título}: {N} {unidade}" (e o
// sufixo, quando há); a descrição e o selo de estado vão em `aria-describedby`, porque o `aria-label` esconde o
// conteúdo de dentro. Topo: o ícone redondo e a seta (ou o selo). Base: o número, a unidade, o título e a
// descrição, com o `children` à direita (ele desce para baixo do texto no celular). Servidor: só desenha.
export function AdminHubCard({
  href,
  title,
  description,
  icon: Icon,
  count,
  unit,
  nameSuffix,
  tag,
  inverted = false,
  wide = false,
  children,
}: AdminHubCardProps) {
  // Os ids saem do destino (um por cartão, estáveis do servidor para o cliente): sem `useId`.
  const id = `hub${href.replaceAll("/", "-")}`;
  const descriptionId = `${id}-descricao`;
  const tagId = `${id}-estado`;
  const name = `${title}: ${count} ${unit}${nameSuffix ? `, ${nameSuffix}` : ""}`;

  return (
    <li className={cn("flex", wide && HUB_WIDE_CLASS)}>
      <Link
        href={href}
        aria-label={name}
        aria-describedby={tag ? `${descriptionId} ${tagId}` : descriptionId}
        className={cn(
          "group/hub flex min-h-[230px] flex-1 flex-col gap-7 rounded-[30px] p-6 outline-none focus-visible:outline-solid focus-visible:ring-3 focus-visible:ring-ring/50 max-md:min-h-0",
          inverted
            ? "bg-primary text-primary-foreground"
            : "bg-card text-card-foreground transition-colors duration-150 hover:bg-accent motion-reduce:transition-none",
        )}
      >
        <div className="flex items-start justify-between gap-3">
          <span
            aria-hidden="true"
            className={cn(
              "grid size-12 flex-none place-items-center rounded-full",
              inverted ? "bg-primary-foreground/15" : "bg-accent",
            )}
          >
            <Icon className="size-5" strokeWidth={2.2} />
          </span>
          {tag ? (
            <span
              id={tagId}
              className={cn(
                "inline-flex h-7 items-center rounded-full px-3 font-mono text-[11.5px] leading-[normal] font-medium tracking-[0.04em] whitespace-nowrap uppercase",
                inverted
                  ? "bg-background text-foreground"
                  : "bg-accent text-muted-foreground",
              )}
            >
              {tag}
            </span>
          ) : (
            <ArrowUpRight
              aria-hidden="true"
              className="size-5 opacity-55"
              strokeWidth={2.2}
            />
          )}
        </div>

        <div className="mt-auto flex flex-wrap items-end justify-between gap-[18px]">
          <div className="flex min-w-0 flex-[1_1_200px] flex-col gap-1.5">
            <div className="flex items-baseline gap-2">
              <span className="font-heading text-[52px] leading-none font-black tracking-[-0.04em] tabular-nums">
                {count}
              </span>
              <span className="text-[15px] leading-[normal] opacity-70">
                {unit}
              </span>
            </div>
            <h2 className="mt-1.5 font-heading text-2xl leading-[normal] font-black tracking-[-0.02em]">
              {title}
            </h2>
            <p
              id={descriptionId}
              className="text-[14.5px] leading-[1.45] text-pretty opacity-72"
            >
              {description}
            </p>
          </div>
          {children}
        </div>
      </Link>
    </li>
  );
}
