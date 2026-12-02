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
