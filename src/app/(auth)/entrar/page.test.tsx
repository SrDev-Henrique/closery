import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import Page, { metadata } from "./page";

vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("@/lib/auth", () => ({ authEnv: {} }));
vi.mock("@/lib/auth/env", () => ({ enabledSocialProviders: () => [] }));
// A sessão nunca resolve: o <Suspense> mantém o fallback do cartão, que é o que a pessoa vê enquanto ela
// carrega. O conteúdo pronto é do `SignInPanel` (testado à parte).
vi.mock("@/lib/auth/session", () => ({
  getAuthz: () => new Promise(() => {}),
}));

function renderPage() {
  return render(
    <Page params={Promise.resolve({})} searchParams={Promise.resolve({})} />,
  );
}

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
