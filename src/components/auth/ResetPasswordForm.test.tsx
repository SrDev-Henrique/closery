import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import { ResetPasswordForm, takeTokenFromLocation } from "./ResetPasswordForm";

const mocks = vi.hoisted(() => ({ resetPassword: vi.fn() }));

vi.mock("@/lib/auth/client", () => ({
  authClient: { resetPassword: mocks.resetPassword },
}));

const TOKEN = "AbCdEf0123456789_-AbCdEf0123456789_-AbCdEf0123";
const LOCATION = { pathname: "/redefinir-senha", search: "" };

function setHash(hash: string) {
  window.history.replaceState(null, "", `/redefinir-senha${hash}`);
}

// O olho do campo de senha tem tooltip: o RootLayout já traz o provedor, aqui ele vem junto.
function renderForm({ strict = false } = {}) {
  const form = <ResetPasswordForm />;
  return render(
    <TooltipProvider>
      {strict ? <StrictMode>{form}</StrictMode> : form}
    </TooltipProvider>,
  );
}

async function fillAndSubmit(
  user: ReturnType<typeof userEvent.setup>,
  password = "senha-nova-4567",
) {
  await user.type(await screen.findByLabelText("Senha nova"), password);
  await user.click(screen.getByRole("button", { name: "Trocar a senha" }));
}

beforeEach(() => {
  vi.resetAllMocks();
  mocks.resetPassword.mockResolvedValue({
    data: { status: true },
    error: null,
  });
});

afterEach(() => {
  setHash("");
});

describe("takeTokenFromLocation", () => {
  it("lê o token do fragmento e apaga o fragmento, mantendo o caminho e a query", () => {
    const replaceState = vi.fn();
    const token = takeTokenFromLocation(
      { hash: `#token=${TOKEN}`, pathname: "/redefinir-senha", search: "?a=1" },
      { replaceState },
    );
    expect(token).toBe(TOKEN);
    expect(replaceState).toHaveBeenCalledWith(null, "", "/redefinir-senha?a=1");
  });

  it("aceita os limites: 16 e 256 caracteres", () => {
    for (const size of [16, 256]) {
      const replaceState = vi.fn();
      const token = "a".repeat(size);
      expect(
        takeTokenFromLocation(
          { ...LOCATION, hash: `#token=${token}` },
          { replaceState },
        ),
      ).toBe(token);
    }
  });

  it.each([
    ["vazio", ""],
    ["só o #", "#"],
    ["sem valor", "#token="],
    ["15 caracteres", `#token=${"a".repeat(15)}`],
    ["257 caracteres", `#token=${"a".repeat(257)}`],
    ["outro parâmetro", `#outro=${TOKEN}`],
    ["espaço", "#token=a b"],
    ["parâmetro a mais", `#token=${TOKEN}&x=1`],
    ["unicode", `#token=${"é".repeat(20)}`],
  ])("fragmento %s não é token: devolve null sem mexer na barra", (_name, hash) => {
    const replaceState = vi.fn();
    expect(
      takeTokenFromLocation({ ...LOCATION, hash }, { replaceState }),
    ).toBeNull();
    expect(replaceState).not.toHaveBeenCalled();
  });
});

describe("ResetPasswordForm", () => {
  it("lendo (primeira renderização, no servidor): cartão ocupado, sem formulário nem campo", () => {
    const html = renderToString(<ResetPasswordForm />);

    expect(html).toContain('aria-busy="true"');
    expect(html).not.toContain("<form");
    expect(html).not.toContain("<input");
    expect(html).not.toContain("Link incompleto");
  });

  it("sem token: mostra link incompleto, sem formulário, e o botão leva à entrada", async () => {
    setHash("");
    renderForm();

    expect(
      await screen.findByRole("heading", { name: "Link incompleto" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Abra o link de redefinição completo, do jeito que o administrador enviou. Se ele não funcionar, peça outro.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText("Senha nova")).toBeNull();
    expect(screen.queryByRole("button", { name: "Trocar a senha" })).toBeNull();
    expect(
      screen.getByRole("link", { name: "Ir para a entrada" }),
    ).toHaveAttribute("href", "/entrar");
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it("com token: tira o fragmento da barra de endereço e envia a senha nova", async () => {
    setHash(`#token=${TOKEN}`);
    const user = userEvent.setup();
    renderForm();

    expect(
      await screen.findByRole("heading", { name: "Criar uma senha nova" }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(
      screen.getByText("Use pelo menos 8 caracteres."),
    ).toBeInTheDocument();
    expect(window.location.hash).toBe("");
    await user.type(screen.getByLabelText("Senha nova"), "senha-nova-4567");
    await user.click(screen.getByRole("button", { name: "Trocar a senha" }));

    expect(mocks.resetPassword).toHaveBeenCalledTimes(1);
    expect(mocks.resetPassword).toHaveBeenCalledWith({
      newPassword: "senha-nova-4567",
      token: TOKEN,
    });
    expect(
      await screen.findByRole("heading", { name: "Senha alterada" }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(
      screen.getByText(
        "Por segurança, todos os acessos abertos foram encerrados. Entre com a senha nova.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Entrar" })).toHaveAttribute(
      "href",
      "/entrar",
    );
  });

  it("o campo é de senha nova, obrigatório, de 8 a 128 caracteres", async () => {
    setHash(`#token=${TOKEN}`);
    renderForm();

    const field = await screen.findByLabelText("Senha nova");
    expect(field).toHaveAttribute("type", "password");
    expect(field).toHaveAttribute("autocomplete", "new-password");
    expect(field).toBeRequired();
    expect(field).toHaveAttribute("minlength", "8");
    expect(field).toHaveAttribute("maxlength", "128");
  });

  it("o olho mostra e esconde a senha digitada, sem enviar o formulário", async () => {
    setHash(`#token=${TOKEN}`);
    const user = userEvent.setup();
    renderForm();

    const field = await screen.findByLabelText("Senha nova");
    await user.type(field, "senha-nova-4567");
    await user.click(screen.getByRole("button", { name: "Mostrar senha" }));

    expect(field).toHaveAttribute("type", "text");
    expect(field).toHaveValue("senha-nova-4567");
    expect(
      screen.getByRole("button", { name: "Esconder senha" }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(mocks.resetPassword).not.toHaveBeenCalled();
  });

  it("a regra dos 8 caracteres acompanha o que a pessoa digita e o campo a descreve", async () => {
    setHash(`#token=${TOKEN}`);
    const user = userEvent.setup();
    renderForm();

    const field = await screen.findByLabelText("Senha nova");
    expect(field).toHaveAccessibleDescription("0 de 8 caracteres");

    await user.type(field, "abc");
    expect(field).toHaveAccessibleDescription("3 de 8 caracteres");

    await user.type(field, "defgh");
    expect(field).toHaveAccessibleDescription("8 caracteres ou mais");

    await user.type(field, "{Backspace}");
    expect(field).toHaveAccessibleDescription("7 de 8 caracteres");
  });

  it("em StrictMode o token lido na primeira passada não se perde", async () => {
    setHash(`#token=${TOKEN}`);
    const user = userEvent.setup();
    renderForm({ strict: true });

    await fillAndSubmit(user);

    expect(mocks.resetPassword).toHaveBeenCalledWith({
      newPassword: "senha-nova-4567",
      token: TOKEN,
    });
  });

  it("durante o envio o botão avisa e ignora outro clique; o foco fica nele", async () => {
    setHash(`#token=${TOKEN}`);
    let finish: (value: unknown) => void = () => {};
    mocks.resetPassword.mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    const user = userEvent.setup();
    renderForm();

    await fillAndSubmit(user);
    const sending = await screen.findByRole("button", { name: "Trocando…" });
    expect(sending).toHaveAttribute("aria-disabled", "true");
    expect(sending).toHaveFocus();
    await user.click(sending);
    expect(mocks.resetPassword).toHaveBeenCalledTimes(1);

    finish({ data: { status: true }, error: null });
    expect(
      await screen.findByRole("heading", { name: "Senha alterada" }),
    ).toBeInTheDocument();
  });

  it("token vencido ou usado: o erro aparece em bloco, o campo aponta para ele e o formulário continua", async () => {
    setHash(`#token=${TOKEN}`);
    mocks.resetPassword.mockResolvedValue({
      data: null,
      error: { code: "INVALID_TOKEN", status: 400 },
    });
    const user = userEvent.setup();
    renderForm();

    await fillAndSubmit(user);

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(
      "Este link de redefinição venceu ou já foi usado. Peça outro ao administrador.",
    );
    const field = screen.getByLabelText("Senha nova");
    expect(field).toBeEnabled();
    // O erro não é da senha: o campo só aponta para o bloco, sem aria-invalid.
    expect(field).not.toHaveAttribute("aria-invalid", "true");
    expect(field.getAttribute("aria-describedby")).toContain(alert.id);
    expect(
      screen.getByRole("button", { name: "Trocar a senha" }),
    ).toBeEnabled();
  });

  it("senha curta devolvida pelo servidor: o erro fica sob o campo, que o aponta, e some ao editar", async () => {
    setHash(`#token=${TOKEN}`);
    mocks.resetPassword.mockResolvedValue({
      data: null,
      error: { code: "PASSWORD_TOO_SHORT", status: 400 },
    });
    const user = userEvent.setup();
    renderForm();

    await fillAndSubmit(user, "12345678");

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(
      "A senha precisa ter pelo menos 8 caracteres.",
    );
    const field = screen.getByLabelText("Senha nova");
    expect(field).toHaveAttribute("aria-invalid", "true");
    expect(field.getAttribute("aria-describedby")).toContain(alert.id);

    await user.type(field, "9");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(field).not.toHaveAttribute("aria-invalid", "true");
  });

  it("senha longa devolvida pelo servidor: mesma marcação no campo", async () => {
    setHash(`#token=${TOKEN}`);
    mocks.resetPassword.mockResolvedValue({
      data: null,
      error: { code: "PASSWORD_TOO_LONG", status: 400 },
    });
    const user = userEvent.setup();
    renderForm();

    await fillAndSubmit(user);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "A senha pode ter no máximo 128 caracteres.",
    );
    expect(screen.getByLabelText("Senha nova")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
  });

  it("429: mensagem de muitas tentativas, em bloco", async () => {
    setHash(`#token=${TOKEN}`);
    mocks.resetPassword.mockResolvedValue({
      data: null,
      error: { status: 429 },
    });
    const user = userEvent.setup();
    renderForm();

    await fillAndSubmit(user);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Muitas tentativas nesta rede. Espere um minuto e tente de novo.",
    );
    expect(screen.getByLabelText("Senha nova")).not.toHaveAttribute(
      "aria-invalid",
      "true",
    );
  });

  it("falha de rede: mensagem genérica e botão liberado", async () => {
    setHash(`#token=${TOKEN}`);
    mocks.resetPassword.mockRejectedValue(new Error("rede"));
    const user = userEvent.setup();
    renderForm();

    await fillAndSubmit(user);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Não foi possível concluir. Tente de novo.",
    );
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Trocar a senha" }),
      ).not.toHaveAttribute("aria-disabled"),
    );
  });

  it("um erro some quando a pessoa tenta de novo", async () => {
    setHash(`#token=${TOKEN}`);
    mocks.resetPassword
      .mockResolvedValueOnce({
        data: null,
        error: { code: "INVALID_TOKEN", status: 400 },
      })
      .mockResolvedValueOnce({ data: { status: true }, error: null });
    const user = userEvent.setup();
    renderForm();

    await fillAndSubmit(user);
    await screen.findByRole("alert");
    await user.click(screen.getByRole("button", { name: "Trocar a senha" }));

    expect(
      await screen.findByRole("heading", { name: "Senha alterada" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
