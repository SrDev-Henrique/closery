import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import { SessionCard } from "./SessionCard";

const mocks = vi.hoisted(() => ({
  signOut: vi.fn(),
  router: { push: vi.fn(), refresh: vi.fn() },
}));

vi.mock("@/lib/auth/client", () => ({
  authClient: { signOut: mocks.signOut },
}));
vi.mock("next/navigation", () => ({ useRouter: () => mocks.router }));

beforeEach(() => {
  vi.resetAllMocks();
});

function setup() {
  return render(
    <TooltipProvider>
      <SessionCard email="ana@teste.dev" />
    </TooltipProvider>,
  );
}

describe("SessionCard", () => {
  it("é a região 'Sessão' e diz com que e-mail a pessoa entrou", () => {
    setup();
    const region = screen.getByRole("region", { name: "Sessão" });
    expect(region).toHaveTextContent("Você entrou como ana@teste.dev.");
    expect(
      screen.getByRole("heading", { level: 2, name: "Sessão" }),
    ).toBeInTheDocument();
  });

  it("tem o botão 'Sair' e o link de privacidade dentro do cartão", () => {
    setup();
    const region = screen.getByRole("region", { name: "Sessão" });
    expect(region).toContainElement(
      screen.getByRole("button", { name: "Sair" }),
    );
    expect(
      screen.getByRole("link", { name: "Privacidade e seus dados" }),
    ).toHaveAttribute("href", "/privacidade");
  });

  it("o 'Sair' vem antes do link de privacidade na ordem de leitura", () => {
    setup();
    const sair = screen.getByRole("button", { name: "Sair" });
    const link = screen.getByRole("link", { name: "Privacidade e seus dados" });
    expect(
      sair.compareDocumentPosition(link) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });
});
