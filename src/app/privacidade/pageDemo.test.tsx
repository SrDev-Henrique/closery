import { act, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import { PRIVACY_DEMO_NOTICE } from "@/features/privacy/privacyContent";

import Page from "./page";

const mocks = vi.hoisted(() => ({ isDemoRequest: vi.fn() }));

vi.mock("@/features/demo/demoRequest", () => ({
  isDemoRequest: mocks.isDemoRequest,
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ back: vi.fn(), push: vi.fn() }),
}));

// O aviso é um Server Component assíncrono dentro de <Suspense>: dentro de um `act` assíncrono a leitura da variável
// termina antes da primeira consulta (o `render` sozinho deixaria o fallback na tela).
async function renderPage() {
  await act(async () => {
    render(
      <TooltipProvider>
        <Page />
      </TooltipProvider>,
    );
  });
}

beforeEach(() => {
  vi.resetAllMocks();
});

describe("/privacidade: o aviso da demonstração pública", () => {
  it("com a variável da demo: o aviso aparece no topo, antes do índice, e o resto da página segue o mesmo", async () => {
    mocks.isDemoRequest.mockResolvedValue(true);

    await renderPage();

    const notice = screen.getByText(PRIVACY_DEMO_NOTICE);
    expect(notice).toBeInTheDocument();
    const title = screen.getByRole("heading", { level: 1 });
    const index = screen.getByRole("navigation", { name: "Nesta página" });
    expect(
      title.compareDocumentPosition(notice) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      notice.compareDocumentPosition(index) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    // O aviso diz que nome e e-mail da conta aparecem para quem usa a demonstração.
    expect(notice).toHaveTextContent(/nome e o e-mail/);
  });

  it("sem a variável: a página é a de hoje, sem aviso nenhum da demonstração", async () => {
    mocks.isDemoRequest.mockResolvedValue(false);

    await renderPage();

    expect(mocks.isDemoRequest).toHaveBeenCalled();
    expect(screen.queryByText(PRIVACY_DEMO_NOTICE)).not.toBeInTheDocument();
    expect(screen.queryByText(/demonstração pública/)).not.toBeInTheDocument();
  });
});
