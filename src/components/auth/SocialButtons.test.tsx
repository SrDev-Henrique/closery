import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { SocialButtons } from "./SocialButtons";

describe("SocialButtons", () => {
  it("não renderiza nada sem provedores habilitados", () => {
    const { container } = render(
      <SocialButtons providers={[]} onSelect={vi.fn()} disabled={false} />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("mostra só os provedores habilitados, na ordem recebida", () => {
    render(
      <SocialButtons
        providers={["google", "facebook"]}
        onSelect={vi.fn()}
        disabled={false}
      />,
    );
    const buttons = screen.getAllByRole("button");
    expect(buttons.map((b) => b.textContent)).toEqual([
      "Continuar com Google",
      "Continuar com Facebook",
    ]);
  });

  it("apenas Facebook habilitado esconde o Google", () => {
    render(
      <SocialButtons
        providers={["facebook"]}
        onSelect={vi.fn()}
        disabled={false}
      />,
    );
    expect(
      screen.queryByRole("button", { name: "Continuar com Google" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Continuar com Facebook" }),
    ).toBeInTheDocument();
  });

  it("anuncia UM separador 'ou' antes dos provedores", () => {
    render(
      <SocialButtons
        providers={["google", "facebook"]}
        onSelect={vi.fn()}
        disabled={false}
      />,
    );
    const separators = screen.getAllByRole("separator");
    expect(separators).toHaveLength(1);
    expect(separators[0]).toHaveAccessibleName("ou");
    expect(
      separators[0]?.compareDocumentPosition(
        screen.getByRole("button", { name: "Continuar com Google" }),
      ) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("cada provedor leva o próprio logo decorativo, escondido do leitor de tela", () => {
    render(
      <SocialButtons
        providers={["google", "facebook"]}
        onSelect={vi.fn()}
        disabled={false}
      />,
    );
    for (const provider of ["google", "facebook"]) {
      const logo = document.querySelector(`[data-provider="${provider}"]`);
      expect(logo).toHaveAttribute("aria-hidden", "true");
    }
    expect(
      screen.getByRole("button", { name: "Continuar com Google" }),
    ).toHaveAccessibleName("Continuar com Google");
  });

  it("chama onSelect com o provedor clicado", async () => {
    const onSelect = vi.fn();
    render(
      <SocialButtons
        providers={["google", "facebook"]}
        onSelect={onSelect}
        disabled={false}
      />,
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Continuar com Facebook" }),
    );
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith("facebook");
  });

  it("com uma ação em curso, todos ficam aria-disabled (o foco fica) e o clique é ignorado", async () => {
    const onSelect = vi.fn();
    render(
      <SocialButtons
        providers={["google", "facebook"]}
        onSelect={onSelect}
        disabled
      />,
    );
    for (const button of screen.getAllByRole("button")) {
      expect(button).toHaveAttribute("aria-disabled", "true");
      expect(button).toBeEnabled();
    }
    await userEvent.tab();
    expect(
      screen.getByRole("button", { name: "Continuar com Google" }),
    ).toHaveFocus();
    await userEvent.click(
      screen.getByRole("button", { name: "Continuar com Google" }),
    );
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("o provedor em curso troca o logo pelo spinner e os outros mantêm o logo", () => {
    render(
      <SocialButtons
        providers={["google", "facebook"]}
        onSelect={vi.fn()}
        disabled
        pendingProvider="google"
      />,
    );
    const google = screen.getByRole("button", { name: "Continuar com Google" });
    const facebook = screen.getByRole("button", {
      name: "Continuar com Facebook",
    });
    expect(google.querySelector("[data-provider]")).toBeNull();
    expect(google.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(facebook.querySelector("[data-provider]")).not.toBeNull();
    expect(google).toHaveAttribute("aria-disabled", "true");
    expect(facebook).toHaveAttribute("aria-disabled", "true");
  });

  it("sem ação em curso, nenhum botão carrega aria-disabled nem spinner", () => {
    render(
      <SocialButtons
        providers={["google", "facebook"]}
        onSelect={vi.fn()}
        disabled={false}
        pendingProvider="google"
      />,
    );
    for (const button of screen.getAllByRole("button")) {
      expect(button).not.toHaveAttribute("aria-disabled");
      expect(button.querySelector("[data-provider]")).not.toBeNull();
    }
  });

  describe("com outros jeitos de entrar (children)", () => {
    it("sem provedores, o grupo fica só com eles e o separador continua", () => {
      render(
        <SocialButtons providers={[]} onSelect={vi.fn()} disabled={false}>
          <button type="button">Entrar com passkey</button>
        </SocialButtons>,
      );
      expect(screen.getAllByRole("separator")).toHaveLength(1);
      expect(screen.getAllByRole("button").map((b) => b.textContent)).toEqual([
        "Entrar com passkey",
      ]);
    });

    it("vêm antes dos provedores, na ordem recebida", () => {
      render(
        <SocialButtons
          providers={["google"]}
          onSelect={vi.fn()}
          disabled={false}
        >
          <button type="button">Entrar com passkey</button>
        </SocialButtons>,
      );
      expect(screen.getAllByRole("button").map((b) => b.textContent)).toEqual([
        "Entrar com passkey",
        "Continuar com Google",
      ]);
    });
  });
});
