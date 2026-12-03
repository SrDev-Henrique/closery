import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import type { RequestListItem } from "@/features/requests/types";
import { SECTOR_COLOR_BG, SECTOR_COLORS } from "@/features/sectors/colors";
import {
  MotionTree,
  recordStyle,
  stubReducedMotion,
} from "../../../test/motion";
import { requestListItem } from "../../../test/requestCards";
import { RequestListRow } from "./RequestListRow";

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

// avatarTilt(ROW_ID) = "3.9deg" (a inclinação vem do id da solicitação, nunca do acaso).
const ROW_ID = "33333333-3333-4333-8333-333333333333";
const CREATOR_ID = "11111111-1111-4111-8111-111111111111";

type Row = RequestListItem & { pending: boolean };

function row(overrides: Partial<RequestListItem> = {}, pending = false): Row {
  return {
    ...requestListItem({ id: ROW_ID, createdById: CREATOR_ID, ...overrides }),
    pending,
  };
}

function tree(
  request: Row,
  props: Partial<Parameters<typeof RequestListRow>[0]> = {},
): ReactNode {
  return (
    <MotionTree>
      <TooltipProvider>
        <ul>
          <RequestListRow request={request} showSector={false} {...props} />
        </ul>
      </TooltipProvider>
    </MotionTree>
  );
}

function setup(
  request: Row = row(),
  props: Partial<Parameters<typeof RequestListRow>[0]> = {},
) {
  return { request, ...render(tree(request, props)) };
}

describe("RequestListRow", () => {
  let restoreMedia: () => void = () => {};

  afterEach(() => {
    restoreMedia();
    restoreMedia = () => {};
  });

  it("a descrição é um link para o detalhe rápido, sem rolar e sem arrastar a URL", () => {
    setup(row({ description: "Rolos para a doca" }));

    const link = screen.getByRole("link", { name: "Rolos para a doca" });
    expect(link).toHaveAttribute("href", `/solicitacoes/${ROW_ID}`);
    expect(link).toHaveAttribute("data-scroll", "false");
    expect(link).toHaveAttribute("draggable", "false");
    expect(link.className).toContain("after:absolute");
    expect(link.className).toContain("after:inset-0");
  });

  it("o ↗ é um <a> para a página completa, com nome, tooltip e sem arrastar", async () => {
    setup(row({ description: "Rolos para a doca" }));

    const open = screen.getByRole("link", {
      name: "Abrir página completa de Rolos para a doca",
    });
    expect(open).toHaveAttribute("href", `/solicitacoes/${ROW_ID}`);
    expect(open).not.toHaveAttribute("data-scroll");
    expect(open).toHaveAttribute("draggable", "false");
    expect(open.className).toContain("max-md:size-11");

    fireEvent.pointerEnter(open, { pointerType: "mouse" });
    fireEvent.mouseEnter(open);
    fireEvent.pointerMove(open, { pointerType: "mouse" });
    fireEvent.mouseMove(open);
    await waitFor(() =>
      expect(screen.getByText("Abrir página completa")).toBeInTheDocument(),
    );
  });

  it("descrição de 500 caracteres corta em duas linhas e quebra em qualquer ponto", () => {
    setup(row({ description: "x".repeat(500) }));

    const link = screen.getByRole("link", { name: "x".repeat(500) });
    expect(link.className).toContain("line-clamp-2");
    expect(link.className).toContain("break-words");
  });

  it("o avatar é o de quem criou, pela rota de avatares, com a inclinação do id da solicitação", () => {
    setup(row());

    const frame = document.querySelector<HTMLElement>(
      '[data-slot="user-avatar"]',
    );
    const image = frame?.querySelector("img");
    expect(image).toHaveAttribute("src", `/api/avatar/v2/${CREATOR_ID}`);
    expect(image).toHaveAttribute("alt", "");
    expect(frame?.className).toContain("size-[44px]");
    expect(frame?.style.transform).toBe("rotate(3.9deg)");
  });

  it("a meta diz o destino, quem criou e a data em São Paulo, sem destacar o nome", () => {
    setup(row({ destinationName: "Doca 3", createdByName: "Ana Teste" }));

    expect(screen.getByText("Para Doca 3")).toHaveClass("font-medium");
    const created = screen.getByText("Criada por Ana Teste em 20/11/2026");
    expect(created.children).toHaveLength(0);
  });

  it("destino de 80 caracteres quebra dentro da linha, sem estourar", () => {
    const name = "d".repeat(80);
    setup(row({ destinationName: name }));

    expect(screen.getByText(`Para ${name}`).className).toContain("break-words");
  });

  it("o setor só aparece com showSector, e o chip leva o nome inteiro", () => {
    const { rerender } = setup(row({ sectorName: "Setor Teste" }));
    expect(screen.queryByText("Setor Teste")).toBeNull();

    rerender(tree(row({ sectorName: "Setor Teste" }), { showSector: true }));
    expect(screen.getByText("Setor Teste")).toBeInTheDocument();
  });

  it.each(
    SECTOR_COLORS,
  )("com showSector, a bolinha do chip tem a cor do setor (%s)", (color) => {
    setup(row({ sectorName: "Setor Teste", sectorColor: color }), {
      showSector: true,
    });

    expect(screen.getByText("Setor Teste").previousElementSibling).toHaveClass(
      SECTOR_COLOR_BG[color],
    );
  });

  it("itens: 0 some, 1 é singular e 99 é plural", () => {
    const { rerender } = setup(row({ itemCount: 0 }));
    expect(screen.queryByText(/item/)).toBeNull();

    rerender(tree(row({ itemCount: 1 })));
    expect(screen.getByText("1 item")).toBeInTheDocument();

    rerender(tree(row({ itemCount: 99 })));
    expect(screen.getByText("99 itens")).toBeInTheDocument();
  });

  it("comentários: 0 some e, com algum, o número é visual e o texto é para leitor de tela", () => {
    const { rerender } = setup(row({ commentCount: 0 }));
    expect(screen.queryByText(/comentário/)).toBeNull();

    rerender(tree(row({ commentCount: 1 })));
    expect(screen.getByText("1 comentário")).toHaveClass("sr-only");

    rerender(tree(row({ commentCount: 99 })));
    expect(screen.getByText("99 comentários")).toHaveClass("sr-only");
    expect(screen.getByText("99")).toHaveAttribute("aria-hidden", "true");
  });

  it("parada ganha o selo de 26px abaixo da meta; sem parada, nada", () => {
    const { rerender } = setup(row({ stale: true, daysInStatus: 5 }));
    expect(screen.getByText("Parada há 5 dias")).toHaveClass("h-[26px]");

    rerender(tree(row({ stale: false, daysInStatus: 5 })));
    expect(screen.queryByText(/Parada há/)).toBeNull();
  });

  it("Mover para…: só o próximo passo, de 42px (44 no celular), e chama onMove com o destino", async () => {
    const onMove = vi.fn();
    setup(row({ status: "requested" }), { onMove });

    const button = screen.getByRole("button", {
      name: "Mover para Em separação / Trânsito",
    });
    expect(button).toHaveClass("h-[42px]", "max-md:h-11");
    await userEvent.click(button);

    expect(onMove).toHaveBeenCalledExactlyOnceWith("in_transit");
  });

  it.each([
    "delivered",
    "cancelled",
  ] as const)("%s não tem próximo passo: sem botão", (status) => {
    setup(row({ status }), { onMove: vi.fn() });

    expect(screen.queryByRole("button")).toBeNull();
  });

  it("sem onMove (quem não pode mover) não há botão nenhum", () => {
    setup(row({ status: "requested" }));

    expect(screen.queryByRole("button")).toBeNull();
  });

  it("com o movimento em voo o botão fica desativado e não dispara", async () => {
    const onMove = vi.fn();
    setup(row({ status: "requested" }, true), { onMove });

    const button = screen.getByRole("button", {
      name: "Mover para Em separação / Trânsito",
    });
    expect(button).toBeDisabled();
    await userEvent.click(button);
    expect(onMove).not.toHaveBeenCalled();
  });

  it("no HTML do servidor a linha está opaca e sem marca de pendente (nada anima na carga)", () => {
    const html = renderToString(tree(row()));

    expect(html).toContain("opacity:1");
    expect(html).not.toContain("data-pending");
  });

  it("pendente: a linha vai de 1 a .55 passando por um valor no meio e volta ao terminar", async () => {
    restoreMedia = stubReducedMotion(false);
    const { rerender } = setup(row());
    const item = screen.getByRole("listitem");
    expect(item.style.opacity).toBe("1");
    expect(item).not.toHaveAttribute("data-pending");

    const seen = await recordStyle(item, "opacity", 500, () =>
      rerender(tree(row({}, true))),
    );

    expect(item).toHaveAttribute("data-pending");
    expect(seen[0]).toBe("1");
    expect(seen.at(-1)).toBe("0.55");
    expect(
      seen.filter((value) => value !== "1" && value !== "0.55").length,
    ).toBeGreaterThan(0);

    rerender(tree(row()));
    await waitFor(() => expect(item.style.opacity).toBe("1"));
  });

  it("com movimento reduzido a opacidade troca na hora: só o primeiro e o último valor", async () => {
    restoreMedia = stubReducedMotion(true);
    const { rerender } = setup(row());
    const item = screen.getByRole("listitem");

    const seen = await recordStyle(item, "opacity", 300, () =>
      rerender(tree(row({}, true))),
    );

    expect(seen[0]).toBe("1");
    expect(seen.at(-1)).toBe("0.55");
    expect(seen.every((value) => value === "1" || value === "0.55")).toBe(true);
  });
});
