import { act, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import Page, { metadata } from "./page";

const mocks = vi.hoisted(() => ({
  isDemoRequest: vi.fn(),
  getAuthz: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  redirect: vi.fn(),
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));
vi.mock("@/lib/auth", () => ({ authEnv: {} }));
vi.mock("@/lib/auth/env", () => ({ enabledSocialProviders: () => [] }));
// O cartão da demonstração injeta a Server Action de visitante (que abre o banco ao ser importada).
vi.mock("@/features/demo/visitorLogin", () => ({
  signInAsVisitorAction: vi.fn(),
}));
vi.mock("@/features/demo/demoRequest", () => ({
  isDemoRequest: mocks.isDemoRequest,
}));
// A sessão nunca resolve por padrão: o <Suspense> mantém o fallback do cartão, que é o que a pessoa vê enquanto ela
// carrega. O conteúdo pronto é do `SignInPanel` (testado à parte).
vi.mock("@/lib/auth/session", () => ({
  getAuthz: mocks.getAuthz,
}));

function renderPage() {
  return render(
    <Page params={Promise.resolve({})} searchParams={Promise.resolve({})} />,
  );
}

// O que a página lê na requisição (a sessão, a variável da demo) vem de Server Components assíncronos dentro de
// <Suspense>: dentro de um `act` assíncrono as leituras terminam antes da primeira consulta.
async function renderPageReady() {
  await act(async () => {
    renderPage();
  });
}

beforeEach(() => {
  vi.resetAllMocks();
  mocks.isDemoRequest.mockResolvedValue(false);
  mocks.getAuthz.mockReturnValue(new Promise(() => {}));
});

describe("/entrar", () => {
  it("o título da aba é Entrar", () => {
    expect(metadata.title).toBe("Entrar");
  });

  it("o título da página é o h1 e a frase do convite vem logo depois, já no casco", () => {
    renderPage();
    const title = screen.getByRole("heading", {
      level: 1,
      name: "Entrar no Closery",
    });
    const lead = screen.getByText("O acesso é só por convite.");
    expect(
      title.compareDocumentPosition(lead) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("enquanto a sessão carrega, o cartão aparece ocupado e sem campos", () => {
    renderPage();
    const card = screen.getByRole("region", { name: "Entrar" });
    expect(card).toHaveAttribute("aria-busy", "true");
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("o título vem antes do cartão (ordem de leitura e de foco nas duas disposições)", () => {
    renderPage();
    const title = screen.getByRole("heading", { level: 1 });
    const card = screen.getByRole("region", { name: "Entrar" });
    expect(
      title.compareDocumentPosition(card) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });
});

describe("/entrar: a demonstração pública", () => {
  beforeEach(() => {
    mocks.getAuthz.mockResolvedValue(null);
  });

  it("sem a variável da demo: a frase de hoje e o cartão de sempre, sem visitante nem cadastro", async () => {
    await renderPageReady();

    expect(screen.getByLabelText("E-mail")).toBeInTheDocument();
    expect(screen.getByText("O acesso é só por convite.")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Entrar como visitante" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Criar conta" }),
    ).not.toBeInTheDocument();
  });

  it("com a variável da demo: a frase deixa de dizer que o acesso é só por convite e o cartão traz visitante e cadastro", async () => {
    mocks.isDemoRequest.mockResolvedValue(true);

    await renderPageReady();

    expect(
      screen.getByRole("button", { name: "Entrar como visitante" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Criar conta" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("O acesso é só por convite."),
    ).not.toBeInTheDocument();
  });
});
