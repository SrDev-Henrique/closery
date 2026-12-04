import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import { fail, ok } from "@/features/admin/result";
import { VISITOR_UNAVAILABLE_MESSAGE } from "@/features/demo/messages";
import { authErrorMessage } from "@/lib/auth/errors";

import { DemoAuthPanel } from "./DemoAuthPanel";

const mocks = vi.hoisted(() => ({
  signInEmail: vi.fn(),
  signInPasskey: vi.fn(),
  signUpEmail: vi.fn(),
  visitor: vi.fn(),
  router: { push: vi.fn(), refresh: vi.fn() },
}));

vi.mock("@/lib/auth/client", () => ({
  authClient: {
    signIn: {
      email: mocks.signInEmail,
      passkey: mocks.signInPasskey,
      social: vi.fn(),
    },
    signUp: { email: mocks.signUpEmail },
  },
}));
vi.mock("@/features/demo/visitorLogin", () => ({
  signInAsVisitorAction: mocks.visitor,
}));
vi.mock("next/navigation", () => ({ useRouter: () => mocks.router }));

function setup() {
  return render(
    <TooltipProvider>
      <DemoAuthPanel providers={[]} initialErrorCode={null} />
    </TooltipProvider>,
  );
}

const visitorButton = () =>
  screen.getByRole("button", { name: /Entrar como visitante|Entrando/ });

beforeEach(() => {
  vi.resetAllMocks();
  mocks.visitor.mockResolvedValue(ok({ destination: "/" }));
  mocks.signInEmail.mockResolvedValue({ data: {}, error: null });
  mocks.signInPasskey.mockResolvedValue({ data: {}, error: null });
  mocks.signUpEmail.mockResolvedValue({ data: {}, error: null });
});

describe("DemoAuthPanel: entrar como visitante", () => {
  it("abre a sessão pela action e leva ao destino que ela devolveu", async () => {
    mocks.visitor.mockResolvedValue(
      ok({ destination: "/inicio-do-visitante" }),
    );
    setup();

    await userEvent.click(visitorButton());

    await waitFor(() =>
      expect(mocks.router.push).toHaveBeenCalledWith("/inicio-do-visitante"),
    );
    expect(mocks.visitor).toHaveBeenCalledTimes(1);
    expect(mocks.router.refresh).toHaveBeenCalled();
  });

  it("a falha mostra a mensagem da action no bloco de erro e libera os botões", async () => {
    mocks.visitor.mockResolvedValue(
      fail("INTERNAL", VISITOR_UNAVAILABLE_MESSAGE),
    );
    setup();

    await userEvent.click(visitorButton());

    expect(await screen.findByRole("alert")).toHaveTextContent(
      VISITOR_UNAVAILABLE_MESSAGE,
    );
    expect(mocks.router.push).not.toHaveBeenCalled();
    expect(visitorButton()).not.toHaveAttribute("aria-disabled");
  });

  it("exceção da action vira a mensagem genérica, sem navegar", async () => {
    mocks.visitor.mockRejectedValue(new Error("rede caiu"));
    setup();

    await userEvent.click(visitorButton());

    expect(await screen.findByRole("alert")).toHaveTextContent(
      authErrorMessage(null),
    );
    expect(mocks.router.push).not.toHaveBeenCalled();
  });

  it("enquanto o visitante entra, os outros jeitos de entrar ficam travados e ignoram o clique", async () => {
    mocks.visitor.mockReturnValue(new Promise(() => {}));
    setup();

    await userEvent.click(visitorButton());

    expect(visitorButton()).toHaveAttribute("aria-disabled", "true");
    const passkey = screen.getByRole("button", { name: "Entrar com passkey" });
    expect(passkey).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(passkey);
    await userEvent.click(visitorButton());
    expect(mocks.signInPasskey).not.toHaveBeenCalled();
    expect(mocks.visitor).toHaveBeenCalledTimes(1);
  });

  it("o login de e-mail e senha continua o de sempre ao lado do visitante", async () => {
    setup();
    const user = userEvent.setup();

    await user.type(screen.getByLabelText("E-mail"), "ana@example.test");
    await user.type(screen.getByLabelText("Senha"), "senha-segura-1");
    await user.click(screen.getByRole("button", { name: "Entrar" }));

    await waitFor(() =>
      expect(mocks.signInEmail).toHaveBeenCalledWith({
        email: "ana@example.test",
        password: "senha-segura-1",
      }),
    );
    expect(mocks.visitor).not.toHaveBeenCalled();
  });
});

describe("DemoAuthPanel: alternância entre entrar e criar conta", () => {
  it("o botão do rodapé troca o cartão, leva o foco ao primeiro campo e o outro botão volta ao e-mail", async () => {
    setup();
    const user = userEvent.setup();
    expect(screen.getByRole("region", { name: "Entrar" })).toBeInTheDocument();
    // A carga nunca move o foco.
    expect(screen.getByLabelText("E-mail")).not.toHaveFocus();

    await user.click(screen.getByRole("button", { name: "Criar conta" }));

    expect(
      screen.getByRole("region", { name: "Criar conta" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: "Entrar" }),
    ).not.toBeInTheDocument();
    await waitFor(() => expect(screen.getByLabelText("Nome")).toHaveFocus());

    await user.click(screen.getByRole("button", { name: "Entrar" }));

    expect(screen.getByRole("region", { name: "Entrar" })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByLabelText("E-mail")).toHaveFocus());
  });

  it("funciona só pelo teclado (Tab até o botão e Enter)", async () => {
    setup();
    const user = userEvent.setup();
    const toggle = screen.getByRole("button", { name: "Criar conta" });

    toggle.focus();
    await user.keyboard("{Enter}");

    expect(
      screen.getByRole("region", { name: "Criar conta" }),
    ).toBeInTheDocument();
  });

  it("durante uma entrada em curso não troca de cartão", async () => {
    mocks.visitor.mockReturnValue(new Promise(() => {}));
    setup();
    const user = userEvent.setup();

    await user.click(visitorButton());
    await user.click(screen.getByRole("button", { name: "Criar conta" }));

    expect(screen.getByRole("region", { name: "Entrar" })).toBeInTheDocument();
  });
});

describe("DemoAuthPanel: criar conta", () => {
  async function openSignUp() {
    setup();
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Criar conta" }));
    return user;
  }

  async function fill(user: ReturnType<typeof userEvent.setup>) {
    await user.type(screen.getByLabelText("Nome"), "Pessoa Teste");
    await user.type(screen.getByLabelText("E-mail"), "pessoa@demo.test");
    await user.type(screen.getByLabelText("Senha"), "senha-segura-1");
    await user.click(screen.getByRole("button", { name: "Criar conta" }));
  }

  it("cria a conta com o que foi digitado e leva à oferta de passkey (/bem-vindo)", async () => {
    const user = await openSignUp();

    await fill(user);

    await waitFor(() =>
      expect(mocks.router.push).toHaveBeenCalledWith("/bem-vindo"),
    );
    expect(mocks.signUpEmail).toHaveBeenCalledWith({
      name: "Pessoa Teste",
      email: "pessoa@demo.test",
      password: "senha-segura-1",
    });
  });

  it.each([
    ["SIGNUP_DEMO_EMAIL_RESERVED", "e-mail do mundo inventado"],
    ["SIGNUP_DEMO_LIMIT", "teto de contas"],
  ])("%s (%s): mostra o texto do contrato, não navega e não perde o que foi digitado", async (code) => {
    mocks.signUpEmail.mockResolvedValue({ data: null, error: { code } });
    const user = await openSignUp();

    await fill(user);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      authErrorMessage(code),
    );
    expect(mocks.router.push).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Nome")).toHaveValue("Pessoa Teste");
    expect(screen.getByLabelText("E-mail")).toHaveValue("pessoa@demo.test");
  });

  it("erro de um campo (e-mail já usado) aparece no campo, com o anel de erro", async () => {
    mocks.signUpEmail.mockResolvedValue({
      data: null,
      error: { code: "USER_ALREADY_EXISTS" },
    });
    const user = await openSignUp();

    await fill(user);

    await waitFor(() =>
      expect(screen.getByLabelText("E-mail")).toHaveAttribute(
        "aria-invalid",
        "true",
      ),
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      authErrorMessage("USER_ALREADY_EXISTS"),
    );
  });

  it("erro sem código ou exceção vira a mensagem genérica", async () => {
    mocks.signUpEmail.mockRejectedValue(new Error("rede caiu"));
    const user = await openSignUp();

    await fill(user);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      authErrorMessage(null),
    );
    expect(mocks.router.push).not.toHaveBeenCalled();
  });

  it("enquanto cria, o botão fica ocupado e o segundo clique não cria de novo", async () => {
    mocks.signUpEmail.mockReturnValue(new Promise(() => {}));
    const user = await openSignUp();

    await fill(user);
    const submit = screen.getByRole("button", { name: /Criando conta/ });
    expect(submit).toHaveAttribute("aria-disabled", "true");
    await user.click(submit);

    expect(mocks.signUpEmail).toHaveBeenCalledTimes(1);
  });
});
