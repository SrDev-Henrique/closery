import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { MoveStatusButton } from "./MoveStatusButton";

describe("MoveStatusButton", () => {
  it.each([
    ["in_transit", "Mover para Em separação / Trânsito", "bg-info"],
    ["delivered", "Mover para Entregue", "bg-success"],
    ["requested", "Mover para Solicitada", "bg-accent"],
  ] as const)("destino %s: texto e cor do status de destino", (to, name, token) => {
    render(<MoveStatusButton to={to} onClick={() => {}} />);

    const button = screen.getByRole("button", { name });
    expect(button.className).toContain(token);
    expect(button.querySelector("svg")).not.toBeNull();
  });

  it("clicar chama onClick uma vez", async () => {
    const onClick = vi.fn();
    render(<MoveStatusButton to="delivered" onClick={onClick} />);

    await userEvent.click(
      screen.getByRole("button", { name: "Mover para Entregue" }),
    );

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("desativado não chama onClick", async () => {
    const onClick = vi.fn();
    render(<MoveStatusButton to="delivered" onClick={onClick} disabled />);

    const button = screen.getByRole("button", { name: "Mover para Entregue" });
    expect(button).toBeDisabled();
    await userEvent.click(button);

    expect(onClick).not.toHaveBeenCalled();
  });

  it.each([
    ["in_transit", "bg-info"],
    ["delivered", "bg-success"],
    ["requested", "bg-accent"],
  ] as const)("destino %s: o hover é brilho e o fundo do hover é o do repouso (nunca o primary/80 do Button)", (to, token) => {
    render(<MoveStatusButton to={to} onClick={() => {}} />);

    const button = screen.getByRole("button", { name: /^Mover para/ });
    expect(button).toHaveClass("hover:brightness-[1.08]", `hover:${token}`);
    expect(button.className).not.toContain("hover:bg-primary/80");
    expect(button.className).not.toMatch(/hover:bg-[a-z-]+\/\d+/);
  });

  it("o rótulo fica num trecho que corta com reticências quando falta espaço (o cartão do Quadro)", () => {
    render(<MoveStatusButton to="in_transit" onClick={() => {}} />);

    const label = screen.getByText("Mover para Em separação / Trânsito");
    expect(label.tagName).toBe("SPAN");
    expect(label).toHaveClass("min-w-0", "truncate");
    expect(
      screen.getByRole("button", {
        name: "Mover para Em separação / Trânsito",
      }),
    ).toBeInTheDocument();
  });
});

describe("MoveStatusButton: tamanhos do detalhe", () => {
  const LONG = "Mover para Em separação / Trânsito";

  it.each([
    "default",
    "sm",
  ] as const)('size="%s" (o cartão do Quadro e a Lista) não ganha seta nem largura toda', (size) => {
    const { container } = render(
      <MoveStatusButton to="in_transit" onClick={() => {}} size={size} />,
    );

    const button = screen.getByRole("button", { name: LONG });
    expect(container.querySelectorAll("svg")).toHaveLength(1);
    expect(button).not.toHaveClass("w-full");
    expect(button).not.toHaveClass("min-h-[52px]");
    expect(screen.getByText(LONG)).toHaveClass("min-w-0", "truncate");
  });

  it("sem size continua o botão de hoje (h-9, rótulo que corta com reticências)", () => {
    render(<MoveStatusButton to="delivered" onClick={() => {}} />);

    expect(
      screen.getByRole("button", { name: "Mover para Entregue" }),
    ).toHaveClass("h-9");
  });

  it('size="page": bloco de 52 de altura mínima, largura toda, padding 0 18 0 16 e Satoshi 15', () => {
    render(<MoveStatusButton to="delivered" onClick={() => {}} size="page" />);

    const button = screen.getByRole("button", { name: "Mover para Entregue" });
    expect(button).toHaveClass(
      "min-h-[52px]",
      "h-auto",
      "w-full",
      "justify-start",
      "pl-4",
      "pr-[18px]",
      "text-[15px]",
      "rounded-full",
    );
    // A altura fixa da pill-md sai (twMerge): o botão cresce quando o rótulo quebra.
    expect(button).not.toHaveClass("h-[52px]");
    // A cor do destino e o hover em brilho vêm do status (nunca o primary/80 do Button).
    expect(button).toHaveClass(
      "bg-success",
      "text-success-foreground",
      "hover:brightness-[1.08]",
    );
  });

  it('size="page": o ícone do status fica à esquerda e a seta de 16 a .7 à direita, ambos decorativos', () => {
    const { container } = render(
      <MoveStatusButton to="in_transit" onClick={() => {}} size="page" />,
    );

    const icons = container.querySelectorAll("svg");
    expect(icons).toHaveLength(2);
    for (const icon of icons) {
      expect(icon).toHaveAttribute("aria-hidden", "true");
    }
    expect(icons[0]).toBe(container.querySelector("button svg"));
    expect(icons[1]).toHaveClass("size-4", "opacity-70");
    // A seta é a última coisa do botão: vem depois do rótulo.
    const label = screen.getByText(LONG);
    expect(
      label.compareDocumentPosition(icons[1] as Element) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('size="page": o rótulo ocupa o espaço (flex-1) e quebra em vez de cortar a 390', () => {
    render(<MoveStatusButton to="in_transit" onClick={() => {}} size="page" />);

    const label = screen.getByText(LONG);
    expect(label.tagName).toBe("SPAN");
    expect(label).toHaveClass("min-w-0", "flex-1", "break-words", "text-left");
    expect(label).not.toHaveClass("truncate");
    expect(screen.getByRole("button", { name: LONG })).toHaveClass(
      "whitespace-normal",
    );
    expect(screen.getByRole("button", { name: LONG })).not.toHaveClass(
      "whitespace-nowrap",
    );
  });

  it('size="page": o nome acessível é só o rótulo (a seta é decorativa)', () => {
    render(<MoveStatusButton to="requested" onClick={() => {}} size="page" />);

    expect(
      screen.getByRole("button", { name: "Mover para Solicitada" }),
    ).toBeInTheDocument();
  });

  it.each([
    ["in_transit", "bg-info"],
    ["delivered", "bg-success"],
    ["requested", "bg-accent"],
  ] as const)('size="page" destino %s: a cor do destino e o hover sem trocar o fundo', (to, token) => {
    render(<MoveStatusButton to={to} onClick={() => {}} size="page" />);

    const button = screen.getByRole("button", { name: /^Mover para/ });
    expect(button).toHaveClass(
      token,
      `hover:${token}`,
      "hover:brightness-[1.08]",
    );
    expect(button.className).not.toMatch(/hover:bg-[a-z-]+\/\d+/);
  });

  it('size="page": clica uma vez e desativado não chama onClick', async () => {
    const onClick = vi.fn();
    const { rerender } = render(
      <MoveStatusButton to="delivered" onClick={onClick} size="page" />,
    );

    await userEvent.click(
      screen.getByRole("button", { name: "Mover para Entregue" }),
    );
    expect(onClick).toHaveBeenCalledTimes(1);

    rerender(
      <MoveStatusButton
        to="delivered"
        onClick={onClick}
        size="page"
        disabled
      />,
    );
    const button = screen.getByRole("button", { name: "Mover para Entregue" });
    expect(button).toBeDisabled();
    await userEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('size="page" aceita className extra por último (o "Cancelar" não usa; quem usa soma)', () => {
    render(
      <MoveStatusButton
        to="delivered"
        onClick={() => {}}
        size="page"
        className="mt-1.5"
      />,
    );

    expect(
      screen.getByRole("button", { name: "Mover para Entregue" }),
    ).toHaveClass("mt-1.5", "w-full");
  });

  it('size="sheet": 44 de altura, padding 0 18 0 14, sem quebra, sem seta e sem largura toda', () => {
    const { container } = render(
      <MoveStatusButton to="in_transit" onClick={() => {}} size="sheet" />,
    );

    const button = screen.getByRole("button", { name: LONG });
    expect(button).toHaveClass("h-11", "pl-3.5", "whitespace-nowrap");
    expect(button).not.toHaveClass("w-full");
    expect(button).not.toHaveClass("min-h-[52px]");
    expect(container.querySelectorAll("svg")).toHaveLength(1);
    expect(container.querySelector("svg")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    // O rótulo mantém o corte com reticências quando o painel é estreito demais.
    expect(screen.getByText(LONG)).toHaveClass("min-w-0", "truncate");
  });

  it('size="sheet": a cor do destino, o hover em brilho e o clique', async () => {
    const onClick = vi.fn();
    render(<MoveStatusButton to="delivered" onClick={onClick} size="sheet" />);

    const button = screen.getByRole("button", { name: "Mover para Entregue" });
    expect(button).toHaveClass(
      "bg-success",
      "text-success-foreground",
      "hover:brightness-[1.08]",
    );
    await userEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('size="sheet" desativado não chama onClick', async () => {
    const onClick = vi.fn();
    render(
      <MoveStatusButton
        to="delivered"
        onClick={onClick}
        size="sheet"
        disabled
      />,
    );

    const button = screen.getByRole("button", { name: "Mover para Entregue" });
    expect(button).toBeDisabled();
    await userEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });
});
