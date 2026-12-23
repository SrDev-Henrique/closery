import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import { RequestForm } from "./RequestForm";

vi.mock("@/app/(app)/solicitacoes/actions", () => ({
  createRequestAction: vi.fn(),
}));
// Com 50 linhas o contador de verdade (três controles animados por linha) deixa o teste lento demais; aqui
// basta o campo dele, que é para onde o foco vai.
vi.mock("@/components/passagens/QuantityCounter", () => ({
  QuantityCounter: ({ label }: { label: string }) => (
    <input aria-label={`Quantidade de ${label}`} />
  ),
}));

const SECTOR = "11111111-1111-4111-8111-111111111111";

describe("RequestForm: teto de linhas", () => {
  it("com 50 linhas o botão desabilita, mesmo sobrando item, e o foco vai para a quantidade da 50ª", () => {
    const stockItems = Array.from({ length: 51 }, (_, index) => ({
      id: `00000000-0000-4000-8000-${String(index).padStart(12, "0")}`,
      name: `Item ${index + 1}`,
      unit: "un",
    }));
    render(
      <TooltipProvider>
        <RequestForm
          sectors={null}
          initialSectorId={SECTOR}
          choices={{
            destinations: [],
            bySector: {
              [SECTOR]: { stockItems, defaultDestinationId: null },
            },
          }}
          originRef={null}
          onCreated={vi.fn()}
        />
      </TooltipProvider>,
    );
    // Sem consulta por papel a cada volta: com dezenas de linhas ela leva segundos.
    const add = screen.getByRole<HTMLButtonElement>("button", {
      name: "Adicionar item",
    });
    const list = document.getElementById(
      add.getAttribute("aria-controls") ?? "",
    ) as HTMLElement;

    for (let line = 1; line <= 50; line += 1) {
      expect(add.disabled).toBe(false);
      fireEvent.click(add);
      fireEvent.click(list.querySelector("button") as HTMLElement);
    }

    expect(document.querySelectorAll("[data-line]")).toHaveLength(50);
    expect(add).toBeDisabled();
    expect(document.activeElement).toHaveAccessibleName(
      "Quantidade de Item 50",
    );
  }, 30_000);
});
