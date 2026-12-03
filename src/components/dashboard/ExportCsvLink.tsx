import { cn } from "cn";
import { Download } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

const LABEL = "Exportar CSV";

// Pílula de 48 em `surface` (Satoshi 15/700, ícone de 18) e, abaixo de 860, um círculo de 48 só com o
// ícone: o texto vira `sr-only` e o nome acessível continua um só, "Exportar CSV".
const LINK_CLASS = cn(
  buttonVariants({ variant: "surface", size: "pill" }),
  "text-[15px] max-md:size-12 max-md:gap-0 max-md:p-0",
);

// Download, não navegação: um <a download> comum (nunca next/link, que
// tentaria carregar o CSV como página e prefetch). O tooltip é do círculo do
// celular; com o texto visível (md+) ele repetiria o rótulo.
export function ExportCsvLink({ href }: { href: string }) {
  const link = (
    <a href={href} download aria-label={LABEL} className={LINK_CLASS}>
      <Download aria-hidden="true" />
      <span className="max-md:sr-only">{LABEL}</span>
    </a>
  );
  return (
    <Tooltip>
      <TooltipTrigger render={link} />
      <TooltipContent className="md:hidden">{LABEL}</TooltipContent>
    </Tooltip>
  );
}
