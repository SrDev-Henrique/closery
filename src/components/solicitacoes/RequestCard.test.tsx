import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import { avatarTilt } from "@/features/handovers/historyPresentation";
import {
  MotionTree,
  recordStyle,
  scaleOf,
  stubReducedMotion,
} from "../../../test/motion";
import { requestListItem } from "../../../test/requestCards";
import { RequestCard } from "./RequestCard";

vi.mock("next/link", () => ({
  default: ({
    href,
    scroll,
    children,
    ...rest
  }: {
    href: string;
    scroll?: boolean;
    children: ReactNode;
  }) => (
    <a href={href} data-scroll={String(scroll)} {...rest}>
      {children}
    </a>
  ),
}));

const ANA_ID = "11111111-1111-4111-8111-111111111111";

function card(overrides = {}) {
  return { ...requestListItem(overrides), pending: false };
}

function tree(
  request: ReturnType<typeof card>,
  props: Partial<Parameters<typeof RequestCard>[0]> = {},
) {
  return (
    <MotionTree>
      <TooltipProvider>
        <RequestCard request={request} showSector={false} {...props} />
      </TooltipProvider>
    </MotionTree>
  );
}

function setup(
  props: Partial<Parameters<typeof RequestCard>[0]> = {},
  request = card(),
) {
  const view = render(tree(request, props));
  return {
    request,
    container: view.container,
    rerender: (next: ReturnType<typeof card>) =>
      view.rerender(tree(next, props)),
    // A Task 15 usa este para ligar e desligar `dragging` no mesmo cartão.
    rerenderWith: (next: Partial<Parameters<typeof RequestCard>[0]>) =>
      view.rerender(tree(request, { ...props, ...next })),
  };
}

let restoreMedia: () => void;

beforeEach(() => {
  restoreMedia = stubReducedMotion(false);
});
afterEach(() => {
  restoreMedia();
});

describe("RequestCard", () => {
  it("é um item de lista com o <article> dentro", () => {
    setup();

    const item = screen.getByRole("listitem");
    expect(item.querySelector("article")).toBe(screen.getByRole("article"));
  });

  it("o cartão é o --card de raio 22, com a sombra do token e sem a borda de antes", () => {
    setup();

    const article = screen.getByRole("article");
    expect(article).toHaveClass(
      "rounded-[22px]",
      "bg-card",
      "p-4",
      "shadow-card",
      "gap-2.5",
    );
    expect(article.className).not.toMatch(/(^|\s)border(\s|$)/);
    expect(article.className).toContain(
      "hover:shadow-[0_0_0_2px_var(--border)]",
    );
  });

  it("a transição da sombra tem o ramo de movimento reduzido", () => {
    setup();

    expect(screen.getByRole("article")).toHaveClass(
      "transition-shadow",
      "motion-reduce:transition-none",
    );
  });

  it("a descrição é um link para o detalhe rápido (sem rolar)", () => {
    const request = setup(
      {},
      card({ description: "Rolos para a doca" }),
    ).request;

    const link = screen.getByRole("link", { name: "Rolos para a doca" });
    expect(link).toHaveAttribute("href", `/solicitacoes/${request.id}`);
    expect(link).toHaveAttribute("data-scroll", "false");
  });

  it("os dois links levam draggable=false (o clique abre o preview; o arrasto é do cartão)", () => {
    setup({}, card({ description: "Rolos para a doca" }));

    expect(
      screen.getByRole("link", { name: "Rolos para a doca" }),
    ).toHaveAttribute("draggable", "false");
    expect(
      screen.getByRole("link", {
        name: "Abrir página completa de Rolos para a doca",
      }),
    ).toHaveAttribute("draggable", "false");
  });

  it("o ↗ é um <a> para a página completa, com nome e tooltip", async () => {
    const request = setup(
      {},
      card({ description: "Rolos para a doca" }),
    ).request;

    const open = screen.getByRole("link", {
      name: "Abrir página completa de Rolos para a doca",
    });
    expect(open).toHaveAttribute("href", `/solicitacoes/${request.id}`);
    expect(open).not.toHaveAttribute("data-scroll");

    fireEvent.pointerEnter(open, { pointerType: "mouse" });
    fireEvent.mouseEnter(open);
    fireEvent.pointerMove(open, { pointerType: "mouse" });
    fireEvent.mouseMove(open);
    await waitFor(() =>
      expect(screen.getByText("Abrir página completa")).toBeInTheDocument(),
    );
  });

  it("o ↗ tem 32 de lado e, abaixo de 860, uma área de toque de 44 por um pseudo-elemento", () => {
    setup({}, card({ description: "Rolos" }));

    const open = screen.getByRole("link", {
      name: "Abrir página completa de Rolos",
    });
    expect(open).toHaveClass(
      "size-8",
      "max-md:before:absolute",
      "max-md:before:-inset-1.5",
    );
    expect(open.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("descrição longa corta em duas linhas e quebra em qualquer ponto", () => {
    setup({}, card({ description: "x".repeat(400) }));

    expect(screen.getByRole("link", { name: "x".repeat(400) })).toHaveClass(
      "line-clamp-2",
      "[overflow-wrap:anywhere]",
    );
  });

  it("mostra o destino em destaque e, numa linha à parte, quem criou com o nome em destaque e a data em São Paulo", () => {
    setup({}, card({ destinationName: "Doca 3", createdByName: "Ana Teste" }));

    expect(screen.getByText("Para Doca 3")).toHaveClass(
      "font-medium",
      "text-foreground",
    );
    const name = screen.getByText("Ana Teste");
    expect(name).toHaveClass("font-medium", "text-foreground");
    expect(name.parentElement).toHaveTextContent(
      "Criada por Ana Teste em 20/11/2026",
    );
  });

  it("destino de 80 caracteres corta com reticências (o texto inteiro fica no DOM)", () => {
    const destinationName = "d".repeat(80);
    setup({}, card({ destinationName }));

    const destination = screen.getByText(`Para ${destinationName}`);
    expect(destination).toHaveClass("truncate", "max-w-full");
  });

  it("o avatar de quem criou é o de 26 pela rota, com a inclinação estável da solicitação", () => {
    const request = card({ createdById: ANA_ID });
    const { container } = setup({}, request);

    const frame = container.querySelector<HTMLElement>(
      '[data-slot="user-avatar"]',
    );
    expect(frame).not.toBeNull();
    expect(frame).toHaveClass("size-[26px]");
    expect(frame?.querySelector("img")).toHaveAttribute(
      "src",
      `/api/avatar/v1/${ANA_ID}`,
    );
    const tilt = Number.parseFloat(avatarTilt(request.id));
    expect(frame?.style.transform ?? "").toBe(
      tilt === 0 ? "" : `rotate(${tilt}deg)`,
    );
  });

  it("o setor aparece como chip só com showSector, na cor do setor", () => {
    const { container } = setup(
      { showSector: true },
      card({ sectorName: "Setor Teste", sectorColor: "peach" }),
    );

    expect(screen.getByText("Setor Teste")).toBeInTheDocument();
    expect(container.querySelector(".bg-sector-peach")).not.toBeNull();
  });

  it("sem showSector o setor não aparece", () => {
    setup({}, card({ sectorName: "Setor Teste" }));

    expect(screen.queryByText("Setor Teste")).not.toBeInTheDocument();
  });

  it.each([
    [0, null],
    [1, "1 item"],
    [3, "3 itens"],
  ] as const)("%i itens → %s", (itemCount, text) => {
    setup({}, card({ itemCount }));

    if (text === null) expect(screen.queryByText(/itens?$/)).toBeNull();
    else expect(screen.getByText(text)).toBeInTheDocument();
  });

  it("comentários só aparecem acima de zero, com o número para leitor de tela", () => {
    setup({}, card({ commentCount: 3 }));

    expect(screen.getByText("3 comentários")).toHaveClass("sr-only");
  });

  it("um comentário só diz no singular e 120 mostram o número inteiro", () => {
    const first = setup({}, card({ commentCount: 1 }));
    expect(screen.getByText("1 comentário")).toHaveClass("sr-only");
    first.container.remove();

    setup({}, card({ commentCount: 120 }));
    expect(screen.getByText("120 comentários")).toHaveClass("sr-only");
  });

  it("sem comentários nada é mostrado", () => {
    setup({}, card({ commentCount: 0 }));

    expect(screen.queryByText(/comentários?$/)).toBeNull();
  });

  it("parada mostra o selo grande (26) com os dias", () => {
    setup({}, card({ stale: true, daysInStatus: 5 }));

    expect(screen.getByText("Parada há 5 dias")).toHaveClass("h-[26px]");
    // 9px à esquerda (não 11) para a largura do selo bater com o protótipo.
    expect(screen.getByText("Parada há 5 dias")).toHaveClass("pl-[9px]");
  });

  it("sem parada não há selo", () => {
    setup({}, card({ stale: false }));

    expect(screen.queryByText(/Parada há/)).toBeNull();
  });

  it("Solicitada oferece só o próximo passo e chama onMove com o destino", async () => {
    const onMove = vi.fn();
    setup({ onMove }, card({ status: "requested" }));

    await userEvent.click(
      screen.getByRole("button", {
        name: "Mover para Em separação / Trânsito",
      }),
    );

    expect(onMove).toHaveBeenCalledExactlyOnceWith("in_transit");
    expect(screen.getAllByRole("button")).toHaveLength(1);
  });

  it("o botão do próximo passo é o de 40 (44 abaixo de 860), Satoshi 700 de 13,5, e o ícone de 15", () => {
    setup({ onMove: vi.fn() }, card({ status: "requested" }));

    const button = screen.getByRole("button", {
      name: "Mover para Em separação / Trânsito",
    });
    expect(button).toHaveClass(
      "h-10",
      "max-md:h-11",
      "font-heading",
      "text-[13.5px]",
      "font-bold",
      "pl-3",
      "pr-4",
      "w-fit",
    );
    expect(button.className).toContain("size-[15px]");
    // Sem a borda de 1px do Button base, a largura fica igual à do protótipo.
    expect(button).toHaveClass("border-0");
  });

  it("Em separação / Trânsito oferece Entregue", () => {
    setup({ onMove: vi.fn() }, card({ status: "in_transit" }));

    expect(
      screen.getByRole("button", { name: "Mover para Entregue" }),
    ).toBeEnabled();
  });

  it.each([
    "delivered",
    "cancelled",
  ] as const)("%s não oferece botão de mover", (status) => {
    setup({ onMove: vi.fn() }, card({ status }));

    expect(screen.queryByRole("button")).toBeNull();
  });

  it("sem onMove não há botão", () => {
    setup({}, card({ status: "requested" }));

    expect(screen.queryByRole("button")).toBeNull();
  });

  it("em voo (pending) o botão fica desativado", () => {
    setup(
      { onMove: vi.fn() },
      { ...card({ status: "in_transit" }), pending: true },
    );

    expect(
      screen.getByRole("button", { name: "Mover para Entregue" }),
    ).toBeDisabled();
  });
});

describe("RequestCard: o movimento em voo", () => {
  it("em repouso o cartão está a 1, sem transformação e sem data-pending", () => {
    setup();

    const article = screen.getByRole("article");
    expect(article.style.opacity).toBe("1");
    expect(article.style.transform).toBe("none");
    expect(article).not.toHaveAttribute("data-pending");
  });

  it("em voo: a .55, encolhido para .98 e marcado com data-pending (nada anima na carga)", () => {
    setup({}, { ...card(), pending: true });

    const article = screen.getByRole("article");
    expect(article.style.opacity).toBe("0.55");
    expect(scaleOf(article.style.transform)).toBe(0.98);
    expect(article).toHaveAttribute("data-pending");
  });

  it("de repouso para em voo anima: valores no meio da opacidade e da escala até .55 e .98", async () => {
    const { request, rerender } = setup();
    const article = screen.getByRole("article");

    const opacity = await recordStyle(article, "opacity", 500, () =>
      rerender({ ...request, pending: true }),
    );

    expect(opacity[0]).toBe("1");
    expect(opacity.at(-1)).toBe("0.55");
    expect(
      opacity.filter((value) => value !== "1" && value !== "0.55").length,
    ).toBeGreaterThan(0);
    expect(scaleOf(article.style.transform)).toBe(0.98);
  });

  it("com movimento reduzido a opacidade troca na hora e nada encolhe", async () => {
    restoreMedia();
    restoreMedia = stubReducedMotion(true);
    const { request, rerender } = setup();
    const article = screen.getByRole("article");

    const opacity = await recordStyle(article, "opacity", 300, () =>
      rerender({ ...request, pending: true }),
    );

    expect(opacity[0]).toBe("1");
    expect(opacity.at(-1)).toBe("0.55");
    expect(opacity.every((value) => value === "1" || value === "0.55")).toBe(
      true,
    );
    expect(article.style.transform).toBe("none");
  });
});

describe("RequestCard: arrasto", () => {
  function dragProps() {
    return {
      draggable: true as const,
      onDragStart: vi.fn(),
      onDragEnd: vi.fn(),
    };
  }

  it("com dragProps o <li> é arrastável, ganha o cursor de mão aberta só com ponteiro fino e repassa os eventos", () => {
    const props = dragProps();
    setup({ dragProps: props });

    const item = screen.getByRole("listitem");
    expect(item).toHaveAttribute("draggable", "true");
    expect(item).toHaveClass("pointer-fine:cursor-grab");
    expect(
      screen.getByRole("link", { name: "Solicitação de teste" }),
    ).toHaveClass("pointer-fine:cursor-grab");
    fireEvent.dragStart(item);
    fireEvent.dragEnd(item);
    expect(props.onDragStart).toHaveBeenCalledTimes(1);
    expect(props.onDragEnd).toHaveBeenCalledTimes(1);
  });

  it("sem dragProps o <li> não é arrastável nem tem cursor de mão", () => {
    setup();

    const item = screen.getByRole("listitem");
    expect(item).not.toHaveAttribute("draggable");
    expect(item.className).not.toContain("cursor-grab");
  });

  it("arrastando o cartão fica a .4 (um arrastado não está em voo)", () => {
    setup({ dragProps: dragProps(), dragging: true });

    expect(screen.getByRole("article").style.opacity).toBe("0.4");
  });

  it("em voo vale o .55 mesmo que o cartão ainda conste como arrastado", () => {
    setup({ dragging: true }, { ...card(), pending: true });

    expect(screen.getByRole("article").style.opacity).toBe("0.55");
  });

  it("o arrastado anima de 1 a .4 passando por valores no meio e, com movimento reduzido, troca na hora", async () => {
    const normal = setup({ dragging: false });
    const article = screen.getByRole("article");
    const seen = await recordStyle(article, "opacity", 500, () =>
      normal.rerenderWith({ dragging: true }),
    );
    expect(seen[0]).toBe("1");
    expect(seen.at(-1)).toBe("0.4");
    expect(
      seen.filter((value) => value !== "1" && value !== "0.4").length,
    ).toBeGreaterThan(0);
    normal.container.remove();

    restoreMedia();
    restoreMedia = stubReducedMotion(true);
    const reduced = setup({ dragging: false });
    const node = reduced.container.querySelector("article") as HTMLElement;
    const instant = await recordStyle(node, "opacity", 300, () =>
      reduced.rerenderWith({ dragging: true }),
    );
    expect(instant[0]).toBe("1");
    expect(instant.at(-1)).toBe("0.4");
    expect(instant.every((value) => value === "1" || value === "0.4")).toBe(
      true,
    );
  });
});
