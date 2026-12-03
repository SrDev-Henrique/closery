import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import ConfiguracaoPage, * as pageModule from "./page";

// A sessão é dado de requisição: aqui ela nunca chega, então o Suspense mantém o esqueleto na tela.
vi.mock("@/lib/auth/session", () => ({
  requireAdmin: () => new Promise(() => {}),
}));
// A tela chega às Server Actions, que abrem o banco ao serem importadas.
vi.mock("@/components/onboarding/OnboardingScreen", () => ({
  OnboardingScreen: () => null,
}));
vi.mock("@/db", () => ({ db: {} }));

describe("/configuracao", () => {
  it("antes da sessão chegar, só o esqueleto: nada da pessoa nem da operação", () => {
    const { container } = render(
      <ConfiguracaoPage searchParams={Promise.resolve({})} />,
    );

    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull();
    expect(container.textContent).toBe("");
  });

  it("exporta só o componente e o título 'Configuração inicial'", () => {
    expect(Object.keys(pageModule).sort()).toEqual(["default", "metadata"]);
    expect(pageModule.metadata).toEqual({ title: "Configuração inicial" });
  });
});
