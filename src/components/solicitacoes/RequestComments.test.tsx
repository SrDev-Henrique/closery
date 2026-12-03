import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type {
  RequestComment,
  RequestCommentsPage,
} from "@/features/requests/types";
import { avatarTilt } from "@/lib/avatarTilt";
import { RequestComments } from "./RequestComments";

vi.mock("@/app/(app)/solicitacoes/actions", () => ({
  addCommentAction: vi.fn(),
  deleteCommentAction: vi.fn(),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const ID = "11111111-1111-4111-8111-111111111111";
// avatarTilt("c1111111-…") = "1.2deg": diferente de zero, para o `rotate` aparecer no estilo.
const TILTED_ID = "c1111111-1111-4111-8111-111111111111";

function comment(overrides: Partial<RequestComment> = {}): RequestComment {
  return {
    id: crypto.randomUUID(),
    authorId: "u-ana",
    authorName: "Ana Teste",
    body: "Separado e na doca",
    createdAt: new Date("2026-11-20T12:00:00Z"),
    isCancelReason: false,
    canDelete: false,
    ...overrides,
  };
}

function page(
  rows: RequestComment[],
  overrides: Partial<RequestCommentsPage> = {},
): RequestCommentsPage {
  return {
    rows,
    total: rows.length,
    hasEarlier: false,
    limit: 50,
    ...overrides,
  };
}

function setup(
  comments: RequestCommentsPage,
  props: Partial<Parameters<typeof RequestComments>[0]> = {},
) {
  return render(
    <RequestComments
      requestId={ID}
      comments={comments}
      canComment
      earlierHref={null}
      layout="page"
      {...props}
    />,
  );
}

describe("RequestComments", () => {
  it("título com a contagem quando há comentários", () => {
    setup(page([comment(), comment()]));

    expect(
      screen.getByRole("heading", { level: 2, name: "Comentários (2)" }),
    ).toBeInTheDocument();
  });

  it("sem comentários: título sem contagem e uma linha", () => {
    setup(page([]));

    expect(
      screen.getByRole("heading", { level: 2, name: "Comentários" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Nenhum comentário ainda.")).toBeInTheDocument();
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("o nível do título segue o layout: h2 na página e h3 no preview", () => {
    const { unmount } = setup(page([comment()]), { layout: "page" });
    expect(
      screen.getByRole("heading", { level: 2, name: "Comentários (1)" }),
    ).toHaveClass("text-[24px]", "font-black", "tabular-nums");
    unmount();

    setup(page([comment()]), { layout: "sheet" });
    expect(
      screen.getByRole("heading", { level: 3, name: "Comentários (1)" }),
    ).toHaveClass("text-[19px]", "font-bold", "tabular-nums");
    expect(screen.queryByRole("heading", { level: 2 })).toBeNull();
  });

  it("só a página tem o id comentarios (a âncora do Ver anteriores)", () => {
    const { container, unmount } = setup(page([comment()]), {
      layout: "page",
    });
    expect(container.querySelector("section#comentarios")).not.toBeNull();
    unmount();

    const sheet = setup(page([comment()]), { layout: "sheet" });
    expect(sheet.container.querySelector("#comentarios")).toBeNull();
  });

  it("mostra autor, data e hora e o texto com as quebras de linha", () => {
    setup(page([comment({ body: "linha 1\nlinha 2" })]));

    const item = screen.getByRole("listitem");
    expect(within(item).getByText("Ana Teste")).toBeInTheDocument();
    expect(within(item).getByText("20/11/2026 às 09:00")).toBeInTheDocument();
    const body = within(item).getByText(/linha 1/);
    expect(body).toHaveTextContent("linha 1 linha 2");
    expect(body.className).toContain("whitespace-pre-wrap");
  });

  it("texto longo sem espaço quebra dentro do bloco", () => {
    setup(page([comment({ body: "x".repeat(2000) })]));

    const body = screen.getByText("x".repeat(2000));
    expect(body).toHaveClass("break-words");
    expect(body.parentElement).toHaveClass("min-w-0");
  });

  describe("avatar do autor", () => {
    it("página: 44, pela rota de avatar com o id do autor e inclinado por comentário", () => {
      const { container } = setup(
        page([comment({ id: TILTED_ID, authorId: "u-bruno" })]),
      );

      const avatar = container.querySelector("[data-slot='user-avatar']");
      expect(avatar).toHaveClass("size-[44px]");
      expect(avatar?.querySelector("img")).toHaveAttribute(
        "src",
        "/api/avatar/v2/u-bruno",
      );
      const angle = Number.parseFloat(avatarTilt(TILTED_ID));
      expect(angle).toBe(1.2);
      expect(avatar).toHaveStyle({ transform: `rotate(${angle}deg)` });
    });

    it("preview: 36", () => {
      const { container } = setup(page([comment({ id: TILTED_ID })]), {
        layout: "sheet",
      });

      expect(container.querySelector("[data-slot='user-avatar']")).toHaveClass(
        "size-[36px]",
      );
    });

    it("a inclinação é estável: o mesmo comentário, o mesmo ângulo em duas renderizações", () => {
      const row = comment({ id: TILTED_ID });
      const first = setup(page([row]));
      const firstStyle = first.container
        .querySelector("[data-slot='user-avatar']")
        ?.getAttribute("style");
      first.unmount();

      const second = setup(page([row]));
      expect(
        second.container
          .querySelector("[data-slot='user-avatar']")
          ?.getAttribute("style"),
      ).toBe(firstStyle);
    });
  });

  describe("Ver comentários anteriores", () => {
    const href = `/solicitacoes/${ID}?comentarios=100#comentarios`;

    it("é um <a> acima da lista, só com href, em pílula accent de 40 (44 no celular)", () => {
      setup(page([comment()], { total: 120, hasEarlier: true }), {
        earlierHref: href,
      });

      const link = screen.getByRole("link", {
        name: "Ver comentários anteriores",
      });
      expect(link).toHaveAttribute("href", href);
      expect(link).toHaveClass("bg-accent", "h-10", "max-md:h-11", "w-fit");
      expect(link.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
      const list = screen.getByRole("list");
      expect(
        link.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });

    it("sem earlierHref não há o link", () => {
      setup(page([comment()]));

      expect(
        screen.queryByRole("link", { name: "Ver comentários anteriores" }),
      ).toBeNull();
    });

    it("no preview o link também aparece, com o mesmo href", () => {
      setup(page([comment()], { total: 120, hasEarlier: true }), {
        layout: "sheet",
        earlierHref: href,
      });

      expect(
        screen.getByRole("link", { name: "Ver comentários anteriores" }),
      ).toHaveAttribute("href", href);
    });
  });

  describe("motivo do cancelamento", () => {
    it("página: pílula bg-card de 22 e nunca o Apagar", () => {
      setup(
        page([
          comment({
            body: "Pedido duplicado",
            isCancelReason: true,
            canDelete: false,
          }),
        ]),
      );

      const item = screen.getByRole("listitem");
      const eyebrow = within(item).getByText("Motivo do cancelamento");
      expect(eyebrow).toHaveClass("h-[22px]", "bg-card", "uppercase");
      expect(within(item).getByText("Pedido duplicado")).toBeInTheDocument();
      expect(within(item).queryByRole("button", { name: /Apagar/ })).toBeNull();
    });

    it("preview: só o texto mono, sem a pílula", () => {
      setup(
        page([comment({ body: "Pedido duplicado", isCancelReason: true })]),
        { layout: "sheet" },
      );

      const eyebrow = screen.getByText("Motivo do cancelamento");
      expect(eyebrow).toHaveClass(
        "font-mono",
        "uppercase",
        "tracking-[0.06em]",
      );
      expect(eyebrow).not.toHaveClass("bg-card");
      expect(eyebrow).not.toHaveClass("h-[22px]");
    });

    it("um comentário comum não tem o rótulo", () => {
      setup(page([comment()]));

      expect(screen.queryByText("Motivo do cancelamento")).toBeNull();
    });
  });

  describe("Apagar", () => {
    it("só nos comentários que a pessoa pode apagar", () => {
      setup(
        page([
          comment({ body: "meu", canDelete: true }),
          comment({ body: "de outra pessoa", canDelete: false }),
        ]),
      );

      expect(
        screen.getAllByRole("button", { name: /^Apagar comentário de/ }),
      ).toHaveLength(1);
    });

    it("o layout chega ao botão: 32 na página e 28 no preview", () => {
      const { unmount } = setup(page([comment({ canDelete: true })]), {
        layout: "page",
      });
      expect(
        screen.getByRole("button", { name: /^Apagar comentário de/ }),
      ).toHaveClass("h-8");
      unmount();

      setup(page([comment({ canDelete: true })]), { layout: "sheet" });
      expect(
        screen.getByRole("button", { name: /^Apagar comentário de/ }),
      ).toHaveClass("h-7");
    });
  });

  describe("compositor", () => {
    it("aparece só com canComment e na pele do layout", () => {
      const { unmount } = setup(page([]), { canComment: true });
      expect(screen.getByLabelText("Novo comentário")).toHaveAttribute(
        "data-tone",
        "accent",
      );
      expect(screen.getByText("0/2000")).toBeInTheDocument();
      unmount();

      setup(page([]), { canComment: true, layout: "sheet" });
      expect(screen.getByLabelText("Novo comentário")).toHaveAttribute(
        "data-tone",
        "card",
      );
      expect(screen.queryByText("0/2000")).toBeNull();
    });

    it("setor inativo (sem canComment): sem compositor", () => {
      setup(page([comment()]), { canComment: false });

      expect(screen.queryByLabelText("Novo comentário")).toBeNull();
      expect(screen.queryByRole("button", { name: "Comentar" })).toBeNull();
    });
  });

  it("50 comentários (o limite da janela): os 50 blocos e o link de anteriores", () => {
    const rows = Array.from({ length: 50 }, (_, index) =>
      comment({ body: `Comentário ${index}` }),
    );
    setup(page(rows, { total: 120, hasEarlier: true }), {
      earlierHref: `/solicitacoes/${ID}?comentarios=100#comentarios`,
    });

    expect(screen.getAllByRole("listitem")).toHaveLength(50);
    expect(
      screen.getByRole("heading", { level: 2, name: "Comentários (120)" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Ver comentários anteriores" }),
    ).toBeInTheDocument();
  });
});
