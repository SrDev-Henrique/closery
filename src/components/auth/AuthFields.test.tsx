import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import {
  AuthButton,
  AuthErrorBlock,
  AuthField,
  AuthFieldError,
  PasswordField,
} from "./AuthFields";

function withTooltips(ui: React.ReactNode) {
  return render(<TooltipProvider>{ui}</TooltipProvider>);
}

function hover(element: HTMLElement) {
  fireEvent.pointerEnter(element, { pointerType: "mouse" });
  fireEvent.mouseEnter(element);
  fireEvent.pointerMove(element, { pointerType: "mouse" });
  fireEvent.mouseMove(element);
}

describe("AuthField", () => {
  it("liga o rótulo ao input e repassa as props do input", () => {
    render(
      <AuthField
        label="E-mail"
        name="email"
        type="email"
        autoComplete="username webauthn"
        required
      />,
    );
    const input = screen.getByLabelText("E-mail");
    expect(input).toHaveAttribute("name", "email");
    expect(input).toHaveAttribute("type", "email");
    expect(input).toHaveAttribute("autocomplete", "username webauthn");
    expect(input).toBeRequired();
  });

  it("guarda o que a pessoa digita (campo controlado)", async () => {
    function Controlled() {
      const [value, setValue] = useState("");
      return (
        <AuthField
          label="Nome"
          value={value}
          onChange={(event) => setValue(event.target.value)}
        />
      );
    }
    render(<Controlled />);
    await userEvent.type(screen.getByLabelText("Nome"), "Pessoa Teste");
    expect(screen.getByLabelText("Nome")).toHaveValue("Pessoa Teste");
  });

  it("sem erro, não marca o campo como inválido nem anuncia nada", () => {
    render(<AuthField label="E-mail" />);
    expect(screen.getByLabelText("E-mail")).not.toHaveAttribute("aria-invalid");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("com erro, marca aria-invalid, anuncia a mensagem e a liga ao campo", () => {
    render(<AuthField label="E-mail" error="Informe um e-mail válido." />);
    const input = screen.getByLabelText("E-mail");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Informe um e-mail válido.",
    );
    expect(input).toHaveAccessibleDescription("Informe um e-mail válido.");
  });

  it("usa o id de erro pedido (o do código de hoje) e o erro some quando limpa", () => {
    const { rerender } = render(
      <AuthField label="E-mail" error="Erro." errorId="signin-error" />,
    );
    expect(screen.getByRole("alert")).toHaveAttribute("id", "signin-error");
    expect(screen.getByLabelText("E-mail")).toHaveAttribute(
      "aria-describedby",
      "signin-error",
    );

    rerender(<AuthField label="E-mail" errorId="signin-error" />);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByLabelText("E-mail")).not.toHaveAttribute("aria-invalid");
    expect(screen.getByLabelText("E-mail")).not.toHaveAttribute(
      "aria-describedby",
    );
  });

  it("o texto de apoio descreve o campo, junto com o erro", () => {
    render(
      <AuthField
        label="Senha"
        hint="Pelo menos 8 caracteres."
        error="A senha precisa ter pelo menos 8 caracteres."
      />,
    );
    expect(screen.getByLabelText("Senha")).toHaveAccessibleDescription(
      "A senha precisa ter pelo menos 8 caracteres. Pelo menos 8 caracteres.",
    );
  });

  it("soma um aria-describedby externo (o erro em bloco) sem repetir o id", () => {
    const { rerender } = render(
      <div>
        <AuthField label="E-mail" aria-describedby="signin-error" />
        <AuthErrorBlock id="signin-error">
          E-mail ou senha incorretos.
        </AuthErrorBlock>
      </div>,
    );
    expect(screen.getByLabelText("E-mail")).toHaveAccessibleDescription(
      "E-mail ou senha incorretos.",
    );

    rerender(
      <div>
        <AuthField
          label="E-mail"
          aria-describedby="signin-error"
          error="Informe um e-mail válido."
          errorId="signin-error"
        />
      </div>,
    );
    expect(screen.getByLabelText("E-mail")).toHaveAttribute(
      "aria-describedby",
      "signin-error",
    );
  });
});

describe("AuthFieldError e AuthErrorBlock", () => {
  it("o erro de campo é um alerta com a mensagem", () => {
    render(
      <AuthFieldError id="campo">Informe um e-mail válido.</AuthFieldError>,
    );
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Informe um e-mail válido.");
    expect(alert).toHaveAttribute("id", "campo");
  });

  it("o erro em bloco é um alerta com a mensagem e o ícone é decorativo", () => {
    const { container } = render(
      <AuthErrorBlock id="signin-error">
        Esta conta foi desativada. Fale com o administrador.
      </AuthErrorBlock>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Esta conta foi desativada. Fale com o administrador.",
    );
    expect(container.querySelector("svg")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });
});

describe("PasswordField", () => {
  it("começa com a senha escondida e o olho desligado", () => {
    withTooltips(<PasswordField label="Senha" />);
    expect(screen.getByLabelText("Senha")).toHaveAttribute("type", "password");
    expect(
      screen.getByRole("button", { name: "Mostrar senha" }),
    ).toHaveAttribute("aria-pressed", "false");
  });

  it("o olho mostra e esconde a senha, trocando o nome e o aria-pressed, sem perder o texto", async () => {
    withTooltips(<PasswordField label="Senha" />);
    await userEvent.type(screen.getByLabelText("Senha"), "segredo123");

    await userEvent.click(
      screen.getByRole("button", { name: "Mostrar senha" }),
    );
    expect(screen.getByLabelText("Senha")).toHaveAttribute("type", "text");
    expect(screen.getByLabelText("Senha")).toHaveValue("segredo123");
    expect(
      screen.getByRole("button", { name: "Esconder senha" }),
    ).toHaveAttribute("aria-pressed", "true");

    await userEvent.click(
      screen.getByRole("button", { name: "Esconder senha" }),
    );
    expect(screen.getByLabelText("Senha")).toHaveAttribute("type", "password");
    expect(screen.getByLabelText("Senha")).toHaveValue("segredo123");
    expect(
      screen.getByRole("button", { name: "Mostrar senha" }),
    ).toHaveAttribute("aria-pressed", "false");
  });

  it("o olho não envia o formulário e vem depois do campo na ordem de foco", async () => {
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
    withTooltips(
      <form onSubmit={onSubmit}>
        <PasswordField label="Senha" />
        <button type="submit">Entrar</button>
      </form>,
    );
    await userEvent.tab();
    expect(screen.getByLabelText("Senha")).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole("button", { name: "Mostrar senha" })).toHaveFocus();

    await userEvent.keyboard("{Enter}");
    expect(screen.getByLabelText("Senha")).toHaveAttribute("type", "text");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("o olho, que é só ícone, tem tooltip com o que o clique faz", async () => {
    withTooltips(<PasswordField label="Senha" />);
    hover(screen.getByRole("button", { name: "Mostrar senha" }));
    expect(await screen.findByText("Mostrar senha")).toBeInTheDocument();
  });

  it("controlado: avisa a troca e só muda quando quem controla muda", async () => {
    const onVisibleChange = vi.fn();
    const { rerender } = withTooltips(
      <PasswordField
        label="Senha"
        visible={false}
        onVisibleChange={onVisibleChange}
      />,
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Mostrar senha" }),
    );
    expect(onVisibleChange).toHaveBeenCalledWith(true);
    expect(screen.getByLabelText("Senha")).toHaveAttribute("type", "password");

    rerender(
      <TooltipProvider>
        <PasswordField
          label="Senha"
          visible
          onVisibleChange={onVisibleChange}
        />
      </TooltipProvider>,
    );
    expect(screen.getByLabelText("Senha")).toHaveAttribute("type", "text");
  });

  it("um olho só mostra e esconde os DOIS campos (a senha e a confirmação)", async () => {
    function Pair() {
      const [visible, setVisible] = useState(false);
      return (
        <>
          <PasswordField
            label="Senha nova"
            visible={visible}
            onVisibleChange={setVisible}
          />
          <AuthField
            label="Confirmar senha nova"
            type={visible ? "text" : "password"}
          />
        </>
      );
    }
    withTooltips(<Pair />);
    await userEvent.click(
      screen.getByRole("button", { name: "Mostrar senha" }),
    );
    expect(screen.getByLabelText("Senha nova")).toHaveAttribute("type", "text");
    expect(screen.getByLabelText("Confirmar senha nova")).toHaveAttribute(
      "type",
      "text",
    );
  });

  it("com erro, o campo de senha fica inválido e o erro é anunciado", () => {
    withTooltips(
      <PasswordField
        label="Senha nova"
        error="A senha precisa ter pelo menos 8 caracteres."
      />,
    );
    expect(screen.getByLabelText("Senha nova")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "A senha precisa ter pelo menos 8 caracteres.",
    );
  });
});

describe("AuthButton", () => {
  it("parado, chama o onClick e envia o formulário", async () => {
    const onClick = vi.fn();
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <AuthButton type="submit" onClick={onClick}>
          Entrar
        </AuthButton>
      </form>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Entrar" }));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("em curso: aria-disabled sem desabilitar (o foco fica), o clique é ignorado e o envio não acontece", async () => {
    const onClick = vi.fn();
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <AuthButton type="submit" pending onClick={onClick}>
          Entrando…
        </AuthButton>
      </form>,
    );
    const button = screen.getByRole("button", { name: "Entrando…" });
    expect(button).toHaveAttribute("aria-disabled", "true");
    expect(button).toBeEnabled();

    await userEvent.tab();
    expect(button).toHaveFocus();
    await userEvent.click(button);
    await userEvent.keyboard("{Enter}");
    expect(onClick).not.toHaveBeenCalled();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("em curso, o spinner decorativo toma o lugar do ícone", () => {
    const { rerender } = render(
      <AuthButton tone="alt" icon={<svg data-testid="logo" />}>
        Entrar com passkey
      </AuthButton>,
    );
    expect(screen.getByTestId("logo")).toBeInTheDocument();

    rerender(
      <AuthButton tone="alt" pending icon={<svg data-testid="logo" />}>
        Entrar com passkey
      </AuthButton>,
    );
    expect(screen.queryByTestId("logo")).toBeNull();
    const spinner = screen
      .getByRole("button", { name: "Entrar com passkey" })
      .querySelector("svg");
    expect(spinner).toHaveAttribute("aria-hidden", "true");
  });

  it("bloqueado por outra ação: aria-disabled e o clique é ignorado", async () => {
    const onClick = vi.fn();
    render(
      <AuthButton tone="alt" blocked onClick={onClick}>
        Continuar com Google
      </AuthButton>,
    );
    const button = screen.getByRole("button", {
      name: "Continuar com Google",
    });
    expect(button).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("sem pending nem blocked, não carrega aria-disabled", () => {
    render(<AuthButton>Trocar a senha</AuthButton>);
    expect(
      screen.getByRole("button", { name: "Trocar a senha" }),
    ).not.toHaveAttribute("aria-disabled");
  });
});
