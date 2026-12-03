import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SignInPanel } from "./SignInPanel";

const mocks = vi.hoisted(() => ({
  signInEmail: vi.fn(),
  signInPasskey: vi.fn(),
  signInSocial: vi.fn(),
  router: { push: vi.fn(), refresh: vi.fn() },
}));

vi.mock("@/lib/auth/client", () => ({
  authClient: {
    signIn: {
      email: mocks.signInEmail,
      passkey: mocks.signInPasskey,
      social: mocks.signInSocial,
    },
  },
}));
vi.mock("next/navigation", () => ({ useRouter: () => mocks.router }));

const FALLBACK = "Não foi possível concluir. Tente de novo.";

type Props = Partial<Parameters<typeof SignInPanel>[0]>;

// O olho da senha tem tooltip: o RootLayout provê o `TooltipProvider`, aqui o teste o provê.
function setup(props: Props = {}) {
  return render(
    <TooltipProvider>
      <SignInPanel providers={[]} initialErrorCode={null} {...props} />
    </TooltipProvider>,
  );
}

const FORGOT_NOTE =
  "Esqueceu a senha? Peça ao administrador um link para criar outra.";

// Enquanto nenhuma ação está em curso, nenhum botão fica `aria-disabled`.
function expectIdle(...names: string[]) {
  for (const name of names) {
    expect(screen.getByRole("button", { name })).not.toHaveAttribute(
      "aria-disabled",
    );
  }
}

async function fillAndSubmit() {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("E-mail"), "ana@example.com");
  await user.type(screen.getByLabelText("Senha"), "senha-segura-1");
  await user.click(screen.getByRole("button", { name: "Entrar" }));
  return user;
}

function stubConditionalMediation(available: boolean | "throws") {
  const isConditionalMediationAvailable =
    available === "throws"
      ? vi.fn().mockRejectedValue(new Error("boom"))
      : vi.fn().mockResolvedValue(available);
  vi.stubGlobal("PublicKeyCredential", { isConditionalMediationAvailable });
  return isConditionalMediationAvailable;
}

beforeEach(() => {
  vi.resetAllMocks();
  mocks.signInEmail.mockResolvedValue({ data: {}, error: null });
  mocks.signInPasskey.mockResolvedValue({ data: {}, error: null });
  mocks.signInSocial.mockResolvedValue({ data: {}, error: null });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("SignInPanel", () => {
  it("mostra os textos do contrato numa região nomeada (o título e a frase são da página)", () => {
    setup();
    const card = screen.getByRole("region", { name: "Entrar" });
    expect(within(card).getByLabelText("E-mail")).toBeInTheDocument();
    expect(within(card).getByLabelText("Senha")).toBeInTheDocument();
    expect(
      within(card).getByRole("button", { name: "Entrar" }),
    ).toBeInTheDocument();
    expect(
      within(card).getByRole("button", { name: "Entrar com passkey" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
  });

  it("o rodapé diz que a senha esquecida se resolve com o administrador", () => {
    setup();
    expect(screen.getByText(FORGOT_NOTE)).toBeInTheDocument();
    expect(screen.queryByText(/Esqueci a senha/)).not.toBeInTheDocument();
  });

  it("o rodapé tem o link para a página de privacidade, depois do aviso da senha", () => {
    setup();
    const link = screen.getByRole("link", { name: "Privacidade e seus dados" });
    expect(link).toHaveAttribute("href", "/privacidade");
    expect(
      screen.getByText(FORGOT_NOTE).compareDocumentPosition(link) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("o separador 'ou' fica entre o formulário e os outros jeitos de entrar", () => {
    setup();
    const separator = screen.getByRole("separator", { name: "ou" });
    const submit = screen.getByRole("button", { name: "Entrar" });
    const passkey = screen.getByRole("button", { name: "Entrar com passkey" });
    expect(
      submit.compareDocumentPosition(separator) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      separator.compareDocumentPosition(passkey) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("o olho mostra e esconde a senha sem perder o que foi digitado", async () => {
    setup();
    const user = userEvent.setup();
    const password = screen.getByLabelText("Senha");
    await user.type(password, "senha-segura-1");
    expect(password).toHaveAttribute("type", "password");

    await user.click(screen.getByRole("button", { name: "Mostrar senha" }));
    expect(password).toHaveAttribute("type", "text");
    expect(password).toHaveValue("senha-segura-1");
    expect(
      screen.getByRole("button", { name: "Esconder senha" }),
    ).toHaveAttribute("aria-pressed", "true");

    await user.click(screen.getByRole("button", { name: "Esconder senha" }));
    expect(password).toHaveAttribute("type", "password");
  });

  it("e-mail aceita autofill de passkey e senha usa o autocomplete certo", () => {
    setup();
    expect(screen.getByLabelText("E-mail")).toHaveAttribute(
      "autocomplete",
      "username webauthn",
    );
    expect(screen.getByLabelText("E-mail")).toHaveAttribute("type", "email");
    expect(screen.getByLabelText("Senha")).toHaveAttribute(
      "autocomplete",
      "current-password",
    );
  });

  it("entra com e-mail e senha e vai para o início atualizando a sessão", async () => {
    setup();
    await fillAndSubmit();

    await waitFor(() => expect(mocks.router.push).toHaveBeenCalledWith("/"));
    expect(mocks.signInEmail).toHaveBeenCalledWith({
      email: "ana@example.com",
      password: "senha-segura-1",
    });
    expect(mocks.router.refresh).toHaveBeenCalledTimes(1);
  });

  it("senha errada: mensagem mapeada, valores preservados, sem navegar", async () => {
    mocks.signInEmail.mockResolvedValue({
      data: null,
      error: { code: "INVALID_EMAIL_OR_PASSWORD", message: "Invalid password" },
    });
    setup();
    await fillAndSubmit();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "E-mail ou senha incorretos.",
    );
    expect(screen.queryByText("Invalid password")).not.toBeInTheDocument();
    expect(screen.getByLabelText("E-mail")).toHaveValue("ana@example.com");
    expect(screen.getByLabelText("Senha")).toHaveValue("senha-segura-1");
    expectIdle("Entrar", "Entrar com passkey");
    expect(mocks.router.push).not.toHaveBeenCalled();
  });

  it("erro em bloco: o e-mail aponta a mensagem sem ser marcado como inválido", async () => {
    mocks.signInEmail.mockResolvedValue({
      data: null,
      error: { code: "INVALID_EMAIL_OR_PASSWORD" },
    });
    setup();
    await fillAndSubmit();

    const alert = await screen.findByRole("alert");
    const email = screen.getByLabelText("E-mail");
    expect(email).not.toHaveAttribute("aria-invalid");
    expect(email).toHaveAccessibleDescription("E-mail ou senha incorretos.");
    expect(email.getAttribute("aria-describedby")).toBe(alert.id);
    expect(
      screen
        .getByRole("button", { name: "Entrar" })
        .compareDocumentPosition(alert) & Node.DOCUMENT_POSITION_PRECEDING,
    ).toBeTruthy();
  });

  it("conta desativada mostra a mensagem do contrato", async () => {
    mocks.signInEmail.mockResolvedValue({
      data: null,
      error: { code: "ACCOUNT_DEACTIVATED" },
    });
    setup();
    await fillAndSubmit();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Esta conta foi desativada. Fale com o administrador.",
    );
  });

  it("e-mail inválido marca o campo de e-mail", async () => {
    mocks.signInEmail.mockResolvedValue({
      data: null,
      error: { code: "INVALID_EMAIL" },
    });
    setup();
    await fillAndSubmit();

    const alert = await screen.findByRole("alert");
    const email = screen.getByLabelText("E-mail");
    expect(alert).toHaveTextContent("Informe um e-mail válido.");
    expect(email).toHaveAttribute("aria-invalid", "true");
    expect(email.getAttribute("aria-describedby")).toBe(alert.id);
    expect(screen.getByLabelText("Senha")).not.toHaveAttribute("aria-invalid");
  });

  it("falha de rede mostra o texto padrão e libera o botão", async () => {
    mocks.signInEmail.mockRejectedValue(new Error("Failed to fetch"));
    setup();
    await fillAndSubmit();

    expect(await screen.findByRole("alert")).toHaveTextContent(FALLBACK);
    expectIdle("Entrar");
  });

  it("trava o duplo clique enquanto o login está pendente", async () => {
    let resolveSignIn: (value: unknown) => void = () => {};
    mocks.signInEmail.mockReturnValue(
      new Promise((resolve) => {
        resolveSignIn = resolve;
      }),
    );
    setup();
    const user = await fillAndSubmit();

    // Em curso: o botão vira "Entrando…" com `aria-disabled` (o foco fica nele) e o outro jeito de entrar
    // fica apagado e ignora o clique.
    const submit = await screen.findByRole("button", { name: "Entrando…" });
    expect(submit).toHaveAttribute("aria-disabled", "true");
    expect(submit).toBeEnabled();
    const passkey = screen.getByRole("button", { name: "Entrar com passkey" });
    expect(passkey).toHaveAttribute("aria-disabled", "true");
    await user.click(submit);
    await user.keyboard("{Enter}");
    await user.click(passkey);
    expect(mocks.signInEmail).toHaveBeenCalledTimes(1);
    expect(mocks.signInPasskey).not.toHaveBeenCalled();

    resolveSignIn({ data: {}, error: null });
    await waitFor(() => expect(mocks.router.push).toHaveBeenCalledTimes(1));
  });

  it("a passkey em curso trava o envio por e-mail e os provedores", async () => {
    mocks.signInPasskey.mockReturnValue(new Promise(() => {}));
    setup({ providers: ["google"] });
    const user = userEvent.setup();
    await user.click(
      screen.getByRole("button", { name: "Entrar com passkey" }),
    );

    expect(
      screen.getByRole("button", { name: "Entrar com passkey" }),
    ).toHaveAttribute("aria-disabled", "true");
    for (const name of ["Entrar", "Continuar com Google"]) {
      const button = screen.getByRole("button", { name });
      expect(button).toHaveAttribute("aria-disabled", "true");
      await user.click(button);
    }
    expect(mocks.signInPasskey).toHaveBeenCalledTimes(1);
    expect(mocks.signInSocial).not.toHaveBeenCalled();
    expect(mocks.signInEmail).not.toHaveBeenCalled();
  });

  it("o provedor em curso trava o resto e o erro o libera", async () => {
    let resolveSocial: (value: unknown) => void = () => {};
    mocks.signInSocial.mockReturnValue(
      new Promise((resolve) => {
        resolveSocial = resolve;
      }),
    );
    setup({ providers: ["google", "facebook"] });
    const user = userEvent.setup();
    await user.click(
      screen.getByRole("button", { name: "Continuar com Google" }),
    );

    for (const name of [
      "Continuar com Google",
      "Continuar com Facebook",
      "Entrar com passkey",
      "Entrar",
    ]) {
      expect(screen.getByRole("button", { name })).toHaveAttribute(
        "aria-disabled",
        "true",
      );
    }
    await user.click(
      screen.getByRole("button", { name: "Continuar com Facebook" }),
    );
    expect(mocks.signInSocial).toHaveBeenCalledTimes(1);

    resolveSocial({ data: null, error: { code: "access_denied" } });
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expectIdle(
      "Continuar com Google",
      "Continuar com Facebook",
      "Entrar com passkey",
      "Entrar",
    );
  });

  it("botão de passkey chama signIn.passkey sem autofill e entra", async () => {
    setup();
    await userEvent.click(
      screen.getByRole("button", { name: "Entrar com passkey" }),
    );

    await waitFor(() => expect(mocks.router.push).toHaveBeenCalledWith("/"));
    expect(mocks.signInPasskey).toHaveBeenCalledTimes(1);
    expect(mocks.signInPasskey).toHaveBeenCalledWith();
    expect(mocks.router.refresh).toHaveBeenCalledTimes(1);
    expect(mocks.signInEmail).not.toHaveBeenCalled();
  });

  it("passkey cancelada mostra a mensagem mapeada e libera os botões", async () => {
    mocks.signInPasskey.mockResolvedValue({
      data: null,
      error: { code: "AUTH_CANCELLED", message: "cancelled" },
    });
    setup();
    await userEvent.click(
      screen.getByRole("button", { name: "Entrar com passkey" }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Login com passkey cancelado.",
    );
    expectIdle("Entrar", "Entrar com passkey");
    expect(mocks.router.push).not.toHaveBeenCalled();
  });

  it("cancelar o diálogo do WebAuthn mostra 'Login com passkey cancelado.'", async () => {
    // Código real do @simplewebauthn/browser para NotAllowedError (T14).
    mocks.signInPasskey.mockResolvedValue({
      data: null,
      error: { code: "ERROR_PASSTHROUGH_SEE_CAUSE_PROPERTY", message: "x" },
    });
    setup();
    await userEvent.click(
      screen.getByRole("button", { name: "Entrar com passkey" }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Login com passkey cancelado.",
    );
    expect(mocks.router.push).not.toHaveBeenCalled();
  });

  it("passkey com erro desconhecido usa o texto padrão", async () => {
    mocks.signInPasskey.mockResolvedValue({
      data: null,
      error: { code: "ALGO_NOVO" },
    });
    setup();
    await userEvent.click(
      screen.getByRole("button", { name: "Entrar com passkey" }),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(FALLBACK);
  });

  it("passkey que lança exceção usa o texto padrão e libera os botões", async () => {
    mocks.signInPasskey.mockRejectedValue(new Error("boom"));
    setup();
    await userEvent.click(
      screen.getByRole("button", { name: "Entrar com passkey" }),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(FALLBACK);
    expectIdle("Entrar com passkey");
  });

  it("sem provedores sociais habilitados não mostra botões sociais", () => {
    setup({ providers: [] });
    expect(screen.queryByText(/Continuar com/)).not.toBeInTheDocument();
  });

  it("social: entra sem criar conta (requestSignUp false)", async () => {
    setup({ providers: ["google", "facebook"] });
    await userEvent.click(
      screen.getByRole("button", { name: "Continuar com Google" }),
    );

    await waitFor(() => expect(mocks.signInSocial).toHaveBeenCalledTimes(1));
    expect(mocks.signInSocial).toHaveBeenCalledWith({
      provider: "google",
      requestSignUp: false,
      callbackURL: "/",
      errorCallbackURL: "/entrar",
    });
  });

  it("social com erro devolvido mostra a mensagem mapeada", async () => {
    mocks.signInSocial.mockResolvedValue({
      data: null,
      error: { code: "signup_disabled" },
    });
    setup({ providers: ["facebook"] });
    await userEvent.click(
      screen.getByRole("button", { name: "Continuar com Facebook" }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Conta não encontrada. Peça um convite.",
    );
    expect(mocks.signInSocial).toHaveBeenCalledWith(
      expect.objectContaining({ provider: "facebook" }),
    );
  });

  it("erro inicial vindo de ?error= aparece traduzido", () => {
    setup({ initialErrorCode: "access_denied" });
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Você cancelou o acesso. Tente de novo quando quiser.",
    );
  });

  it("erro inicial desconhecido vira o texto padrão e nunca o texto cru", () => {
    setup({ initialErrorCode: "<img src=x onerror=alert(1)>" });
    expect(screen.getByRole("alert")).toHaveTextContent(FALLBACK);
  });

  it("sem erro inicial não há alerta", () => {
    setup();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  describe("autofill condicional de passkey", () => {
    it("não chama signIn.passkey em ambiente sem WebAuthn", async () => {
      vi.stubGlobal("PublicKeyCredential", undefined);
      setup();
      await Promise.resolve();
      expect(mocks.signInPasskey).not.toHaveBeenCalled();
    });

    it("não chama quando o navegador não oferece mediação condicional", async () => {
      const check = stubConditionalMediation(false);
      setup();
      await waitFor(() => expect(check).toHaveBeenCalled());
      expect(mocks.signInPasskey).not.toHaveBeenCalled();
    });

    it("não chama quando a API existe sem isConditionalMediationAvailable", async () => {
      vi.stubGlobal("PublicKeyCredential", {});
      setup();
      await Promise.resolve();
      expect(mocks.signInPasskey).not.toHaveBeenCalled();
    });

    it("chama signIn.passkey({ autoFill: true }) quando há suporte", async () => {
      stubConditionalMediation(true);
      setup();
      await waitFor(() =>
        expect(mocks.signInPasskey).toHaveBeenCalledWith({ autoFill: true }),
      );
      expect(mocks.signInPasskey).toHaveBeenCalledTimes(1);
    });

    it("autofill bem-sucedido entra e atualiza a sessão", async () => {
      stubConditionalMediation(true);
      setup();
      await waitFor(() => expect(mocks.router.push).toHaveBeenCalledWith("/"));
      expect(mocks.router.refresh).toHaveBeenCalledTimes(1);
    });

    it("autofill cancelado ou com erro é silencioso", async () => {
      stubConditionalMediation(true);
      mocks.signInPasskey.mockResolvedValue({
        data: null,
        error: { code: "AUTH_CANCELLED" },
      });
      setup();
      await waitFor(() => expect(mocks.signInPasskey).toHaveBeenCalled());
      await Promise.resolve();
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
      expect(mocks.router.push).not.toHaveBeenCalled();
    });

    it("exceção ao checar suporte não quebra a tela", async () => {
      const check = stubConditionalMediation("throws");
      setup();
      await waitFor(() => expect(check).toHaveBeenCalled());
      expect(mocks.signInPasskey).not.toHaveBeenCalled();
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
      expectIdle("Entrar");
    });

    it("o autofill não trava os botões da tela", async () => {
      stubConditionalMediation(true);
      mocks.signInPasskey.mockReturnValue(new Promise(() => {}));
      setup();
      await waitFor(() => expect(mocks.signInPasskey).toHaveBeenCalled());
      expectIdle("Entrar", "Entrar com passkey");
    });
  });

  describe("bloqueio por excesso de tentativas (429)", () => {
    const tooMany = { status: 429, statusText: "Too Many Requests" };

    it("e-mail e senha: 429 sem code mostra a mensagem do limite", async () => {
      mocks.signInEmail.mockResolvedValue({ data: null, error: tooMany });
      setup();
      await fillAndSubmit();

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Muitas tentativas nesta rede. Espere um minuto e tente de novo.",
      );
      expectIdle("Entrar");
    });

    it("social: 429 sem code mostra a mensagem do limite", async () => {
      mocks.signInSocial.mockResolvedValue({ data: null, error: tooMany });
      setup({ providers: ["google"] });
      await userEvent.click(
        screen.getByRole("button", { name: "Continuar com Google" }),
      );

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Muitas tentativas nesta rede. Espere um minuto e tente de novo.",
      );
    });
  });
});
