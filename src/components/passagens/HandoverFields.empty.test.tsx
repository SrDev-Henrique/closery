import { render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import type { FieldValues } from "@/features/handovers/types";
import { avatarUrl } from "@/lib/avatarUrl";
import { HandoverFields } from "./HandoverFields";
import { useNoteDrafts } from "./useNoteDrafts";

const captured = vi.hoisted(() => ({
  calls: [] as Array<Record<string, unknown>>,
}));

vi.mock("@/components/app-shell/EmptyCard", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/components/app-shell/EmptyCard")>();
  return {
    ...actual,
    EmptyCard: (props: ComponentProps<typeof actual.EmptyCard>) => {
      captured.calls.push(props as unknown as Record<string, unknown>);
      return actual.EmptyCard(props);
    },
  };
});

const VALUES: FieldValues = {
  occurrencesText: "",
  nextShiftText: "",
  quantities: {},
  notes: {},
};

function Host({ canManageCatalog }: { canManageCatalog: boolean }) {
  const noteDrafts = useNoteDrafts();
  return (
    <HandoverFields
      controls={[]}
      stock={[]}
      values={VALUES}
      onChange={vi.fn()}
      onCommit={vi.fn()}
      noteDrafts={noteDrafts}
      onNoteConfirm={vi.fn()}
      onNoteDelete={vi.fn()}
      canManageCatalog={canManageCatalog}
      itemsHref="/admin/itens?setor=s1"
    />
  );
}

function renderEmpty(canManageCatalog: boolean) {
  render(
    <TooltipProvider>
      <Host canManageCatalog={canManageCatalog} />
    </TooltipProvider>,
  );
}

describe("HandoverFields — setor sem itens (EmptyCard)", () => {
  beforeEach(() => {
    captured.calls.length = 0;
  });

  it("é um EmptyCard de cartão (não do setor) com o avatar de 64 da arte 'vazio-itens'", () => {
    renderEmpty(false);

    const call = captured.calls.at(-1);
    expect(call).toMatchObject({
      title: "Nenhum item neste setor.",
      avatarSrc: avatarUrl("vazio-itens"),
      avatarSize: 64,
    });
    expect(call?.tone).not.toBe("sector");
    expect(
      screen.getByRole("heading", { name: "Nenhum item neste setor." }),
    ).toBeInTheDocument();
  });

  it("operador: pede ao administrador, ainda deixa entregar com ocorrências e não mostra o link", () => {
    renderEmpty(false);

    expect(
      screen.getByText(
        "Peça a um administrador para cadastrar os itens. Você ainda pode entregar o turno com as ocorrências.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Ir para Itens" }),
    ).not.toBeInTheDocument();
    expect(captured.calls.at(-1)?.action).toBeUndefined();
    expect(screen.getByLabelText("Ocorrências do turno")).toBeInTheDocument();
    expect(
      screen.getByLabelText("Fica para o próximo turno"),
    ).toBeInTheDocument();
  });

  it("admin: texto próprio e o link 'Ir para Itens' do setor, com a seta decorativa", () => {
    renderEmpty(true);

    expect(
      screen.getByText(
        "Cadastre os itens do setor para contá-los na passagem.",
      ),
    ).toBeInTheDocument();
    const link = screen.getByRole("link", { name: "Ir para Itens" });
    expect(link).toHaveAttribute("href", "/admin/itens?setor=s1");
    expect(link.querySelector("svg[aria-hidden='true']")).not.toBeNull();
  });

  it("sem itens não há seção de item, nem contagem 'com valor'", () => {
    renderEmpty(true);

    expect(screen.queryByRole("heading", { name: "Controles" })).toBeNull();
    expect(screen.queryByRole("heading", { name: "Estoque" })).toBeNull();
    expect(screen.queryByText(/com valor/)).toBeNull();
  });
});
