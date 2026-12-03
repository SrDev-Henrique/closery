import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import {
  MotionTree,
  stubReducedMotion,
  styleOnInsert,
  translateOf,
} from "../../../test/motion";
import {
  Dialog,
  DialogCloseButton,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "./dialog";

// A casca global (SF-E15). O Vitest roda no jsdom, sem o CSS do Tailwind: aqui se prova o que o componente
// decide (as classes são o contrato da casca, o X e o tooltip, o rodapé, o movimento). Raio, sombra, a
// posição e a rolagem por estilo calculado: e2e/solicitacoes.spec.ts e e2e/cadastros.spec.ts.

const POPUP = '[data-slot="dialog-content"]';
const OVERLAY = '[data-slot="dialog-overlay"]';

function element(selector: string): HTMLElement {
  const found = document.querySelector<HTMLElement>(selector);
  if (!found) throw new Error(`${selector} ausente`);
  return found;
}

function hover(target: HTMLElement) {
  fireEvent.pointerEnter(target, { pointerType: "mouse" });
  fireEvent.mouseEnter(target);
  fireEvent.pointerMove(target, { pointerType: "mouse" });
  fireEvent.mouseMove(target);
}

function view({
  onOpenChange,
  showCloseButton,
  size,
  className,
  children,
  footer,
}: {
  onOpenChange?: (open: boolean) => void;
  showCloseButton?: boolean;
  size?: "default" | "lg";
  className?: string;
  children?: ReactNode;
  footer?: ReactNode;
} = {}) {
  return render(
    <MotionTree>
      <TooltipProvider>
        <Dialog open onOpenChange={onOpenChange}>
          <DialogContent
            showCloseButton={showCloseButton}
            size={size}
            className={className}
          >
            <DialogHeader>
              <DialogTitle>Cancelar solicitação</DialogTitle>
              <DialogDescription>
                O motivo fica na linha do tempo e nos comentários.
              </DialogDescription>
            </DialogHeader>
            {children}
            {footer}
          </DialogContent>
        </Dialog>
      </TooltipProvider>
    </MotionTree>,
  );
}

describe("DialogContent — a casca", () => {
  it("painel em --card, raio 32, padding 24, gap 18, a sombra do token e o anel de 1px (o escuro fica a 1,28:1 do véu)", () => {
    view();

    const popup = element(POPUP);
    expect(popup).toHaveClass(
      "bg-card",
      "rounded-[32px]",
      "p-6",
      "gap-[18px]",
      "shadow-dialog",
      "ring-1",
      "ring-foreground/10",
    );
    expect(popup.className).not.toMatch(
      /\bbg-popover\b|\brounded-xl\b|animate-in|zoom-in|fade-in/,
    );
  });

  it("480 centrado de 860 em diante; abaixo, preso a 12px das bordas, embaixo", () => {
    view();

    const popup = element(POPUP);
    expect(popup).toHaveClass("fixed", "inset-x-3", "bottom-3");
    expect(popup).toHaveClass(
      "md:w-[480px]",
      "md:top-1/2",
      "md:left-1/2",
      "md:inset-x-auto",
      "md:bottom-auto",
      "md:-translate-x-1/2",
      "md:-translate-y-1/2",
    );
  });

  it("altura máxima de 100dvh menos 24 e rolagem interna; a coluna não cresce com texto sem espaço", () => {
    view({
      children: Array.from({ length: 60 }, (_, index) => (
        <p key={index}>{`Linha ${index + 1} do formulário`}</p>
      )),
    });

    const popup = element(POPUP);
    expect(popup).toHaveClass(
      "max-h-[calc(100dvh-24px)]",
      "overflow-y-auto",
      "overscroll-contain",
      "grid-cols-[minmax(0,1fr)]",
    );
    expect(popup.className).not.toMatch(/(?:^|\s)max-h-\[calc\(100vh/);
    expect(screen.getByText("Linha 1 do formulário")).toBeInTheDocument();
    expect(screen.getByText("Linha 60 do formulário")).toBeInTheDocument();
  });

  it("o className de quem usa vence a base (um só w no md, sem duplicar)", () => {
    view({ className: "md:w-[560px]" });

    const popup = element(POPUP);
    expect(popup).toHaveClass("md:w-[560px]");
    expect(popup).not.toHaveClass("md:w-[480px]");
  });

  it("título Satoshi 900 de 26, descrição de 15 em muted-foreground e o cabeçalho com gap 6", () => {
    view();

    const title = screen.getByText("Cancelar solicitação");
    expect(title).toHaveAttribute("data-slot", "dialog-title");
    expect(title).toHaveClass(
      "font-heading",
      "text-[26px]",
      "leading-[normal]",
      "font-black",
      "tracking-[-0.02em]",
      "break-words",
    );
    expect(title.className.indexOf("text-[26px]")).toBeLessThan(
      title.className.indexOf("leading-[normal]"),
    );
    const description = screen.getByText(
      "O motivo fica na linha do tempo e nos comentários.",
    );
    expect(description).toHaveClass(
      "text-[15px]",
      "leading-[1.5]",
      "text-muted-foreground",
      "break-words",
    );
    expect(description.parentElement).toHaveAttribute(
      "data-slot",
      "dialog-header",
    );
    expect(description.parentElement).toHaveClass("flex-col", "gap-1.5");
  });

  it("o título e a descrição nomeiam o diálogo (role=dialog)", () => {
    view();

    const dialog = screen.getByRole("dialog", { name: "Cancelar solicitação" });
    expect(dialog).toHaveAccessibleDescription(
      "O motivo fica na linha do tempo e nos comentários.",
    );
  });
});

describe("DialogOverlay — o véu", () => {
  it("é o bg-scrim, sem o preto a 10% e sem desfoque", () => {
    view();

    const classes = element(OVERLAY).className.split(" ");
    expect(classes).toContain("bg-scrim");
    expect(classes).toContain("supports-backdrop-filter:backdrop-blur-none");
    expect(classes).not.toContain("bg-black/10");
    expect(classes).not.toContain("supports-backdrop-filter:backdrop-blur-xs");
    expect(classes.some((name) => /^backdrop-blur-(?!none)/.test(name))).toBe(
      false,
    );
  });
});

describe("DialogContent — o X (P47)", () => {
  it("existe por padrão com o nome 'Fechar' e o alvo de 44px abaixo de 860", () => {
    view();

    const close = screen.getByRole("button", { name: "Fechar" });
    expect(close).toHaveAttribute("aria-label", "Fechar");
    expect(close.className).toContain("max-md:size-11");
    expect(close.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("ganha o tooltip 'Fechar' ao passar o mouse (e não o mostra antes)", async () => {
    view();
    const close = screen.getByRole("button", { name: "Fechar" });
    expect(
      document.querySelector('[data-slot="tooltip-content"]'),
    ).not.toBeInTheDocument();

    hover(close);

    await waitFor(() =>
      expect(
        document.querySelector('[data-slot="tooltip-content"]'),
      ).toHaveTextContent("Fechar"),
    );
  });

  it("focar o X pelo teclado mostra o tooltip 'Fechar'", async () => {
    view();
    const close = screen.getByRole("button", { name: "Fechar" });

    await userEvent.tab();
    await userEvent.tab();
    if (document.activeElement !== close) act(() => close.focus());

    await waitFor(() =>
      expect(
        document.querySelector('[data-slot="tooltip-content"]'),
      ).toHaveTextContent("Fechar"),
    );
  });

  it("clicar fecha: onOpenChange(false)", async () => {
    const onOpenChange = vi.fn();
    view({ onOpenChange });

    await userEvent.click(screen.getByRole("button", { name: "Fechar" }));

    expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything());
  });

  it("o cabeçalho reserva espaço para o X quando ele existe (título longo não passa por baixo)", () => {
    view();

    expect(element(POPUP)).toHaveClass("[&_[data-slot=dialog-header]]:pr-10");
  });

  it("showCloseButton={false} tira o X e a reserva do cabeçalho", () => {
    view({ showCloseButton: false });

    expect(
      screen.queryByRole("button", { name: "Fechar" }),
    ).not.toBeInTheDocument();
    expect(element(POPUP)).not.toHaveClass(
      "[&_[data-slot=dialog-header]]:pr-10",
    );
  });

  it("Esc fecha (com um campo no painel, o foco inicial dele: o X focado abriria o tooltip e o primeiro Esc só o fecharia)", async () => {
    const onOpenChange = vi.fn();
    view({ onOpenChange, children: <input aria-label="Motivo" /> });

    await userEvent.keyboard("{Escape}");

    await waitFor(() =>
      expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything()),
    );
  });
});

describe("DialogFooter — sem faixa", () => {
  it("botões à direita com gap 8 e nenhum fundo, borda nem sangria (P83: a faixa sai)", () => {
    view({
      footer: (
        <DialogFooter>
          <button type="button">Voltar</button>
          <button type="button">Cancelar solicitação</button>
        </DialogFooter>
      ),
    });

    const footer = screen.getByText("Voltar").parentElement as HTMLElement;
    expect(footer).toHaveAttribute("data-slot", "dialog-footer");
    expect(footer).toHaveClass("flex", "flex-wrap", "justify-end", "gap-2");
    expect(footer.className).not.toMatch(
      /bg-accent|bg-muted|border-t|-mx-4|-mb-4|rounded-b|\bp-4\b|flex-col-reverse/,
    );
  });

  it("showCloseButton acrescenta um 'Fechar' que fecha o diálogo", async () => {
    const onOpenChange = vi.fn();
    view({
      onOpenChange,
      showCloseButton: false,
      footer: <DialogFooter showCloseButton>Ações</DialogFooter>,
    });

    await userEvent.click(screen.getByRole("button", { name: "Fechar" }));

    expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything());
  });
});

describe("Dialog — o toast fica acima do véu e do painel (risco 7)", () => {
  afterEach(() => {
    act(() => {
      toast.dismiss();
    });
  });

  it("a lista de toasts declara um z-index maior que o do véu e o do painel", async () => {
    render(
      <MotionTree>
        <Dialog open>
          <DialogContent>
            <DialogTitle>Cancelar solicitação</DialogTitle>
            <DialogDescription>
              O motivo fica na linha do tempo.
            </DialogDescription>
          </DialogContent>
        </Dialog>
        <Toaster />
      </MotionTree>,
    );
    act(() => {
      toast.error("Não foi possível cancelar.");
    });
    await waitFor(() =>
      expect(document.querySelector("[data-sonner-toaster]")).not.toBeNull(),
    );

    const z = (selector: string): number => {
      const match = /(?:^|\s)z-(\d+)!?(?=\s|$)/.exec(
        element(selector).getAttribute("class") ?? "",
      );
      if (!match) throw new Error(`${selector} sem z-index declarado`);
      return Number(match[1]);
    };
    expect(z("[data-sonner-toaster]")).toBeGreaterThan(z(OVERLAY));
    expect(z("[data-sonner-toaster]")).toBeGreaterThan(z(POPUP));
  });
});

describe("DialogContent — entrada (Motion)", () => {
  let restoreMedia: () => void = () => {};

  afterEach(() => {
    restoreMedia();
    restoreMedia = () => {};
  });

  it("o painel sobe 8px com fade e para no lugar", async () => {
    restoreMedia = stubReducedMotion(false);
    const first = styleOnInsert(POPUP, ["transform", "opacity"]);
    view();

    const start = await first;
    expect(translateOf(start.transform ?? "", "Y")).toEqual({
      value: 8,
      unit: "px",
    });
    expect(start.opacity).toBe("0");
    await waitFor(() => {
      expect(element(POPUP).style.transform).toBe("none");
      expect(element(POPUP).style.opacity).toBe("1");
    });
  });

  it("o véu entra em fade", async () => {
    restoreMedia = stubReducedMotion(false);
    const first = styleOnInsert(OVERLAY, ["opacity"]);
    view();

    expect((await first).opacity).toBe("0");
    await waitFor(() => expect(element(OVERLAY).style.opacity).toBe("1"));
  });

  it("com movimento reduzido: só o fade, sem deslocamento (painel e véu)", async () => {
    restoreMedia = stubReducedMotion(true);
    const first = styleOnInsert(POPUP, ["transform", "opacity"]);
    view();

    expect(await first).toEqual({ transform: "", opacity: "0" });
    await waitFor(() => expect(element(POPUP).style.opacity).toBe("1"));
    expect(element(POPUP).style.transform).toBe("");
    await waitFor(() => expect(element(OVERLAY).style.opacity).toBe("1"));
  });
});

describe("DialogContent: a variante lg (o editor da Conta)", () => {
  it("o painel declara o tamanho; o padrão continua o formulário curto", () => {
    const { unmount } = view();
    expect(element(POPUP)).toHaveAttribute("data-size", "default");
    expect(element(POPUP)).toHaveClass("md:w-[480px]", "p-6");
    unmount();

    view({ size: "lg" });
    expect(element(POPUP)).toHaveAttribute("data-size", "lg");
  });

  it("de 860 em diante: 960 por 680, nunca mais que a janela menos 48; abaixo, a tela inteira", () => {
    view({ size: "lg" });

    const popup = element(POPUP);
    expect(popup).toHaveClass(
      "md:h-[min(680px,calc(100dvh-48px))]",
      "md:w-[min(960px,calc(100%-48px))]",
      "max-md:inset-0",
      "max-md:h-dvh",
      "max-md:rounded-none",
    );
    expect(popup).not.toHaveClass("md:w-[480px]");
  });

  it("sem padding nem gap próprios, em coluna, no fundo da página e sem rolagem do painel", () => {
    view({ size: "lg" });

    const popup = element(POPUP);
    expect(popup).toHaveClass(
      "flex",
      "flex-col",
      "gap-0",
      "p-0",
      "bg-background",
      "overflow-hidden",
    );
    // Os da casca curta saem: o `cn` (tailwind-merge) deixa só os do editor.
    for (const dropped of ["bg-card", "p-6", "gap-[18px]", "overflow-y-auto"]) {
      expect(popup).not.toHaveClass(dropped);
    }
  });

  it("o className de quem usa ainda vence a variante", () => {
    view({ size: "lg", className: "md:w-[720px]" });

    const popup = element(POPUP);
    expect(popup).toHaveClass("md:w-[720px]");
    expect(popup.className).not.toContain("md:w-[min(960px");
  });

  it("o véu, o título e o Esc são os da casca: Esc fecha", async () => {
    const onOpenChange = vi.fn();
    view({ size: "lg", onOpenChange, showCloseButton: false });
    expect(
      screen.getByRole("dialog", { name: "Cancelar solicitação" }),
    ).toBeInTheDocument();

    await userEvent.keyboard("{Escape}");

    await waitFor(() =>
      expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything()),
    );
  });
});

describe("DialogCloseButton", () => {
  function closeButton(props: { onOpenChange?: (open: boolean) => void } = {}) {
    return render(
      <TooltipProvider>
        <Dialog open onOpenChange={props.onOpenChange}>
          <DialogContent showCloseButton={false}>
            <DialogTitle>Editar avatar</DialogTitle>
            <DialogDescription>Descrição</DialogDescription>
            <DialogCloseButton variant="surface" size="icon-pill" />
          </DialogContent>
        </Dialog>
      </TooltipProvider>,
    );
  }

  it("é um botão só de ícone com o nome 'Fechar', o ícone escondido e o tooltip ao passar o mouse", async () => {
    closeButton();

    const close = screen.getByRole("button", { name: "Fechar" });
    expect(close.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    hover(close);
    await waitFor(() =>
      expect(
        document.querySelector('[data-slot="tooltip-content"]'),
      ).toHaveTextContent("Fechar"),
    );
  });

  it("clicar fecha o diálogo", async () => {
    const onOpenChange = vi.fn();
    closeButton({ onOpenChange });

    await userEvent.click(screen.getByRole("button", { name: "Fechar" }));

    expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything());
  });

  it("as props de quem usa chegam ao botão: desabilitado, não fecha", async () => {
    const onOpenChange = vi.fn();
    render(
      <Dialog open onOpenChange={onOpenChange}>
        <DialogContent showCloseButton={false}>
          <DialogTitle>Editar avatar</DialogTitle>
          <DialogDescription>Descrição</DialogDescription>
          <DialogCloseButton disabled />
        </DialogContent>
      </Dialog>,
    );

    const close = screen.getByRole("button", { name: "Fechar" });
    expect(close).toBeDisabled();
    await userEvent.click(close);

    expect(onOpenChange).not.toHaveBeenCalled();
  });
});
