import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { UserAvatar } from "./UserAvatar";

const SRC = "data:image/svg+xml;charset=utf-8,%3Csvg%3E%3C/svg%3E";

function parts(container: HTMLElement): {
  frame: HTMLElement;
  img: HTMLImageElement;
} {
  const frame = container.firstElementChild;
  const img = container.querySelector("img");
  if (!(frame instanceof HTMLElement) || !img) {
    throw new Error("UserAvatar não renderizou moldura e imagem");
  }
  return { frame, img };
}

describe("UserAvatar — tamanhos, padding e raios (protótipo Inicio.dc.html)", () => {
  it.each([
    [26, "size-[26px]", "p-[2px]", "rounded-[9px]", "rounded-[7px]", 22],
    [30, "size-[30px]", "p-[2px]", "rounded-[10px]", "rounded-[8px]", 26],
    [34, "size-[34px]", "p-[2.5px]", "rounded-[11px]", "rounded-[9px]", 29],
    [36, "size-[36px]", "p-[2.5px]", "rounded-[12px]", "rounded-[10px]", 31],
    [40, "size-[40px]", "p-[3px]", "rounded-[14px]", "rounded-[11px]", 34],
    [44, "size-[44px]", "p-[3px]", "rounded-[15px]", "rounded-[12px]", 38],
    [52, "size-[52px]", "p-[3px]", "rounded-[17px]", "rounded-[14px]", 46],
    [64, "size-[64px]", "p-[3px]", "rounded-[21px]", "rounded-[18px]", 58],
    [84, "size-[84px]", "p-1", "rounded-[26px]", "rounded-[22px]", 76],
  ] as const)("size=%s: moldura %s %s %s, imagem %s e %spx de lado", (size, sizeClass, padding, frameRadius, imgRadius, inner) => {
    const { container } = render(<UserAvatar src={SRC} size={size} />);
    const { frame, img } = parts(container);
    expect(frame).toHaveClass(sizeClass, padding, frameRadius, "flex-none");
    expect(img).toHaveClass(imgRadius, "size-full");
    expect(img).toHaveAttribute("width", String(inner));
    expect(img).toHaveAttribute("height", String(inner));
  });
});

describe("UserAvatar — 64px (o vazio 'sem itens', handoff #3)", () => {
  it("a moldura de 64 tem 3px de padding e a imagem 58px: 64 = 3 + 58 + 3", () => {
    const { container } = render(<UserAvatar src={SRC} size={64} tilt={-5} />);
    const { frame, img } = parts(container);
    expect(frame).toHaveClass("size-[64px]", "p-[3px]", "bg-frame");
    expect(frame.style.transform).toBe("rotate(-5deg)");
    expect(Number(img.getAttribute("width")) + 2 * 3).toBe(64);
  });

  it("com frame=on-pastel usa a tinta fixa (o vazio na cor do setor)", () => {
    const { container } = render(
      <UserAvatar src={SRC} size={64} frame="on-pastel" />,
    );
    expect(parts(container).frame).toHaveClass("bg-on-pastel");
  });
});

describe("UserAvatar — 26px (o cartão do Quadro e a Tabela de Solicitações, handoff #4)", () => {
  it("a moldura de 26 tem 2px de padding e a imagem 22px: 26 = 2 + 22 + 2", () => {
    const { container } = render(<UserAvatar src={SRC} size={26} />);
    const { frame, img } = parts(container);
    expect(frame).toHaveClass(
      "size-[26px]",
      "p-[2px]",
      "bg-frame",
      "flex-none",
    );
    expect(Number(img.getAttribute("width")) + 2 * 2).toBe(26);
    expect(img).toHaveAttribute("height", "22");
  });

  it.each([
    [-4, "rotate(-4deg)"],
    [4, "rotate(4deg)"],
  ])("a inclinação estável de %s° (o intervalo do README, de -4° a 4°) gira a moldura", (tilt, transform) => {
    const { container } = render(
      <UserAvatar src={SRC} size={26} tilt={tilt} />,
    );
    expect(parts(container).frame.style.transform).toBe(transform);
  });

  it("sem inclinação não escreve transform e a className de quem usa entra sem perder as classes fixas", () => {
    const { container } = render(
      <UserAvatar src={SRC} size={26} className="mt-px" />,
    );
    const { frame } = parts(container);
    expect(frame.style.transform).toBe("");
    expect(frame).toHaveClass("mt-px", "size-[26px]", "bg-frame");
  });
});

describe("UserAvatar — 30px (o 'Criada por' do preview, handoff #4 §8)", () => {
  it("a moldura de 30 tem 2px de padding e a imagem 26px: 30 = 2 + 26 + 2, com raios 10 e 8", () => {
    const { container } = render(<UserAvatar src={SRC} size={30} />);
    const { frame, img } = parts(container);
    expect(frame).toHaveClass(
      "size-[30px]",
      "p-[2px]",
      "rounded-[10px]",
      "bg-frame",
      "flex-none",
    );
    expect(img).toHaveClass("rounded-[8px]", "size-full");
    expect(Number(img.getAttribute("width")) + 2 * 2).toBe(30);
    expect(img).toHaveAttribute("height", "26");
  });

  it.each([
    [-4, "rotate(-4deg)"],
    [3, "rotate(3deg)"],
    [4, "rotate(4deg)"],
  ])("a inclinação estável de %s° (o avatarTilt do cartão, de -4° a 4°) gira a moldura", (tilt, transform) => {
    const { container } = render(
      <UserAvatar src={SRC} size={30} tilt={tilt} />,
    );
    expect(parts(container).frame.style.transform).toBe(transform);
  });

  it("sem inclinação (ou com 0) não escreve transform e a className de quem usa entra sem perder as classes fixas", () => {
    const { container, rerender } = render(
      <UserAvatar src={SRC} size={30} className="mt-px" />,
    );
    expect(parts(container).frame.style.transform).toBe("");
    expect(parts(container).frame).toHaveClass("mt-px", "size-[30px]");
    rerender(<UserAvatar src={SRC} size={30} tilt={0} />);
    expect(parts(container).frame.style.transform).toBe("");
  });

  it("os vizinhos 26 e 34 não mudam: cada tamanho tem uma moldura só", () => {
    const { container, rerender } = render(<UserAvatar src={SRC} size={26} />);
    expect(parts(container).frame).toHaveClass("size-[26px]");
    expect(parts(container).frame).not.toHaveClass("size-[30px]");
    rerender(<UserAvatar src={SRC} size={34} />);
    expect(parts(container).frame).toHaveClass("size-[34px]");
    expect(parts(container).frame).not.toHaveClass("size-[30px]");
  });
});

describe("UserAvatar — imagem decorativa", () => {
  it('usa <img alt=""> com o data URI recebido e não arrastável', () => {
    const { container } = render(<UserAvatar src={SRC} size={44} />);
    const { img } = parts(container);
    expect(img).toHaveAttribute("alt", "");
    expect(img).toHaveAttribute("src", SRC);
    expect(img).toHaveAttribute("draggable", "false");
  });

  it("não expõe nada na árvore de acessibilidade (o nome sempre aparece ao lado)", () => {
    const { getByRole, queryByRole } = render(
      <UserAvatar src={SRC} size={44} />,
    );
    expect(queryByRole("img")).toBeNull();
    expect(getByRole("presentation", { hidden: true })).toBeInTheDocument();
  });
});

describe("UserAvatar — moldura e inclinação", () => {
  it("moldura padrão usa bg-frame", () => {
    const { container } = render(<UserAvatar src={SRC} size={44} />);
    const { frame } = parts(container);
    expect(frame).toHaveClass("bg-frame");
    expect(frame).not.toHaveClass("bg-on-pastel");
  });

  it("frame=on-pastel usa bg-on-pastel (sobre os cards coloridos)", () => {
    const { container } = render(
      <UserAvatar src={SRC} size={52} frame="on-pastel" />,
    );
    const { frame } = parts(container);
    expect(frame).toHaveClass("bg-on-pastel");
    expect(frame).not.toHaveClass("bg-frame");
  });

  it("tilt gira a moldura em graus (negativo e positivo)", () => {
    const { container, rerender } = render(
      <UserAvatar src={SRC} size={44} tilt={-4} />,
    );
    expect(parts(container).frame.style.transform).toBe("rotate(-4deg)");
    rerender(<UserAvatar src={SRC} size={36} tilt={3} />);
    expect(parts(container).frame.style.transform).toBe("rotate(3deg)");
  });

  it("sem tilt (ou tilt 0) não escreve transform", () => {
    const { container, rerender } = render(<UserAvatar src={SRC} size={34} />);
    expect(parts(container).frame.style.transform).toBe("");
    rerender(<UserAvatar src={SRC} size={34} tilt={0} />);
    expect(parts(container).frame.style.transform).toBe("");
  });

  it("className de quem usa entra na moldura sem perder as classes fixas", () => {
    const { container } = render(
      <UserAvatar src={SRC} size={84} className="mb-2" />,
    );
    expect(parts(container).frame).toHaveClass(
      "mb-2",
      "size-[84px]",
      "bg-frame",
    );
  });
});

describe("UserAvatar — children (o selo pendurado na moldura)", () => {
  it("o que se passa entra na moldura depois da imagem, sem mudar a imagem", () => {
    const { container } = render(
      <UserAvatar src={SRC} size={84}>
        <span data-testid="selo" />
      </UserAvatar>,
    );
    const { frame, img } = parts(container);
    const selo = frame.querySelector('[data-testid="selo"]');
    expect(selo).not.toBeNull();
    expect(
      img.compareDocumentPosition(selo as Node) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(img).toHaveAttribute("alt", "");
  });

  it("sem children a moldura só tem a imagem", () => {
    const { container } = render(<UserAvatar src={SRC} size={84} />);
    expect(parts(container).frame.children).toHaveLength(1);
  });
});
