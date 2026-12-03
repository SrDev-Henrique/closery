"use client";

import { privacySectionId } from "@/components/privacy/privacyAnchors";

// Índice "Nesta página" da Privacidade: um link por seção, com o número ("01"…) e o título. Só no desktop
// largo (a partir de 1000px de viewport; abaixo disso a página é uma coluna e o índice some, `display: none`,
// fora da árvore de acessibilidade). Cada link é âncora de verdade (`#privacidade-…`): funciona sem
// JavaScript e com clique com modificador (abrir em outra aba).
//
// É ilha de cliente só por causa do clique: o clique simples rola até a seção sem mexer no endereço. Com a
// âncora pura, cada item entrava no histórico e o "Voltar" da página (BackLink) passava a desfazer rolagens em
// vez de levar a pessoa de volta ao convite. A rolagem é suave, e instantânea quando a pessoa pede menos
// movimento; a folga de 24px do topo é o `scroll-mt-6` de cada seção. O número é decorativo (`aria-hidden`):
// o nome do link é o título da seção.
type IndexItem = { id: string; title: string };

function prefersReducedMotion(): boolean {
  return (
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export function PrivacyIndex({ items }: { items: readonly IndexItem[] }) {
  return (
    <nav
      aria-label="Nesta página"
      className="hidden flex-col gap-0.5 rounded-[28px] bg-card p-2 min-[1000px]:flex"
    >
      {items.map((item, index) => (
        <a
          key={item.id}
          href={`#${privacySectionId(item.id)}`}
          onClick={(event) => {
            const modified =
              event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
            if (modified || event.button !== 0) return;
            const target = document.getElementById(privacySectionId(item.id));
            if (!target) return;
            event.preventDefault();
            target.scrollIntoView({
              behavior: prefersReducedMotion() ? "auto" : "smooth",
              block: "start",
            });
          }}
          className="flex min-h-11 items-center gap-3.5 rounded-full px-4 text-[15px] font-medium outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <span
            aria-hidden="true"
            className="font-mono text-xs font-medium tracking-[0.04em] text-muted-foreground"
          >
            {String(index + 1).padStart(2, "0")}
          </span>
          {item.title}
        </a>
      ))}
    </nav>
  );
}
