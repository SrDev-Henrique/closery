import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, expectTypeOf, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import { fail, ok } from "@/features/admin/result";
import type { HandoverFormState } from "@/features/handovers/formState";
import { UNSAVED_DELIVER_MESSAGE } from "@/features/handovers/messages";
import type { SectorColor } from "@/features/sectors/colors";
import { spDate } from "../../../test/clock";
import { region } from "../../../test/handoverRegions";
import { HandoverForm, type HandoverFormProps } from "./HandoverForm";

// Rail e barra (PD-E3, PD-E6): o que cada região leva, o mesmo `deliver()` nas duas e a observação
// aberta confirmada antes de entregar, de ver o resumo e de trocar turno ou data.
const mocks = vi.hoisted(() => ({
  save: vi.fn(),
  deliver: vi.fn(),
  push: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock("@/app/(app)/passagens/actions", () => ({
  saveHandoverFieldAction: mocks.save,
  deliverHandoverAction: mocks.deliver,
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push }),
}));
vi.mock("sonner", () => ({
  toast: { success: mocks.toastSuccess, error: mocks.toastError },
}));
vi.mock("@/components/ui/toast-undo", () => ({
  showUndoToast: vi.fn(),
  dismissUndoToast: vi.fn(),
}));

const SECTOR_ID = "11111111-1111-4111-8111-111111111111";
const MANHA = "22222222-2222-4222-8222-222222222222";
const TARDE = "33333333-3333-4333-8333-333333333333";
const REDE_ID = "44444444-4444-4444-8444-444444444444";
const FITA_ID = "55555555-5555-4555-8555-555555555555";
const SHIFTS = [
  { id: MANHA, name: "Turno Manhã", startsAt: "06:00", endsAt: "14:00" },
  { id: TARDE, name: "Turno Tarde", startsAt: "14:00", endsAt: "22:00" },
];

const DRAFT: HandoverFormState & { mode: "draft" } = {
  ref: { sectorId: SECTOR_ID, shiftId: MANHA, operationalDate: "2026-11-20" },
  handoverId: null,
  status: null,
  sectorName: "ULD",
  shiftName: "Turno Manhã",
  occurrencesText: "",
  nextShiftText: "",
  controls: [
    {
      itemId: REDE_ID,
      name: "Rede de proteção",
      unit: "rolo",
      kind: "control",
      quantity: 0,
      note: "",
    },
  ],
  stock: [
    {
      itemId: FITA_ID,
      name: "Fita adesiva",
      unit: "rolo",
      kind: "stock",
      quantity: 0,
      note: "",
    },
  ],
  saved: null,
  deliveredByName: null,
  deliveredAt: null,
  mode: "draft",
};

const EDIT: HandoverFormState & { mode: "edit" } = {
  ...DRAFT,
  handoverId: "h1",
  status: "delivered",
  mode: "edit",
};

const common = {
  shifts: SHIFTS,
  today: "2026-11-20",
  minDate: "2026-10-20",
  canManageCatalog: false,
};

function renderDraft(sectorParam: string | null = null) {
  render(
    <TooltipProvider>
      <HandoverForm
        {...common}
        state={DRAFT}
        sectorColor="lilac"
        sectorParam={sectorParam}
      />
    </TooltipProvider>,
  );
}

function renderEdit(state: HandoverFormState & { mode: "edit" } = EDIT) {
  render(
    <TooltipProvider>
      <HandoverForm {...common} state={state} sectorParam={null} />
    </TooltipProvider>,
  );
}

const savedOk = (hour = "10:00") =>
  ok({
    handoverId: "h1",
    savedAt: spDate("2026-11-20", hour),
    savedByName: "Ana Teste",
    savedById: "u-ana",
  });

const openNote = async (text: string) => {
  await userEvent.click(
    screen.getByRole("button", {
      name: "Adicionar observação em Rede de proteção",
    }),
  );
  await userEvent.type(
    screen.getByRole("textbox", { name: "Observação de Rede de proteção" }),
    text,
  );
};

describe("HandoverForm: rail e barra", () => {
  beforeEach(() => {
    for (const mock of Object.values(mocks)) mock.mockReset();
    mocks.save.mockResolvedValue(savedOk());
    mocks.deliver.mockResolvedValue(ok({ id: "h1", deliveredAt: new Date() }));
  });

  it("rascunho: o rail leva checklist, autosave, 'Entregar turno' e a ajuda; a barra, só o status curto e 'Entregar turno'", () => {
    renderDraft();

    const rail = region("rail");
    expect(
      rail.getByRole("heading", { name: "Antes de entregar" }),
    ).toBeInTheDocument();
    for (const label of [
      "Controles",
      "Estoque",
      "Ocorrências",
      "Próximo turno",
    ]) {
      expect(rail.getByText(label)).toBeInTheDocument();
    }
    expect(rail.getByText("Nada salvo ainda.")).toBeInTheDocument();
    expect(
      rail.getByRole("button", { name: "Entregar turno" }),
    ).toBeInTheDocument();
    expect(
      rail.getByText(
        "Você ainda pode corrigir até alguém confirmar o recebimento.",
      ),
    ).toBeInTheDocument();

    const bar = region("bar");
    expect(bar.getByText("Nada salvo ainda.")).toBeInTheDocument();
    expect(
      bar.getByRole("button", { name: "Entregar turno" }),
    ).toBeInTheDocument();
    expect(
      bar.queryByRole("heading", { name: "Antes de entregar" }),
    ).not.toBeInTheDocument();
    expect(
      bar.queryByText(
        "Você ainda pode corrigir até alguém confirmar o recebimento.",
      ),
    ).not.toBeInTheDocument();
  });

  it("o checklist acompanha os valores: 1 em Controles marca a linha; texto só de espaços não marca Ocorrências", async () => {
    renderDraft();
    const row = (label: string) =>
      region("rail").getByText(label).closest("li");

    expect(row("Controles")).toHaveAttribute("data-done", "false");
    await userEvent.click(
      screen.getByRole("button", { name: "Aumentar Rede de proteção" }),
    );
    expect(row("Controles")).toHaveAttribute("data-done", "true");
    expect(row("Controles")).toHaveTextContent("1 de 1");
    expect(row("Estoque")).toHaveAttribute("data-done", "false");

    fireEvent.change(screen.getByLabelText("Ocorrências do turno"), {
      target: { value: "   " },
    });
    expect(row("Ocorrências")).toHaveAttribute("data-done", "false");
    expect(row("Ocorrências")).toHaveTextContent("Vazio");

    fireEvent.change(screen.getByLabelText("Ocorrências do turno"), {
      target: { value: "Chuva no box 4" },
    });
    expect(row("Ocorrências")).toHaveAttribute("data-done", "true");
    expect(row("Ocorrências")).toHaveTextContent("Preenchido");
  });

  it("edição: o rail leva só o cartão de ação com 'Ver resumo' (sem checklist, sem ajuda); a barra, o mesmo botão", () => {
    renderEdit();

    const rail = region("rail");
    expect(
      rail.queryByRole("heading", { name: "Antes de entregar" }),
    ).not.toBeInTheDocument();
    expect(
      rail.getByRole("button", { name: "Ver resumo" }),
    ).toBeInTheDocument();
    expect(
      rail.queryByText(/Você ainda pode corrigir/),
    ).not.toBeInTheDocument();
    expect(
      region("bar").getByRole("button", { name: "Ver resumo" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Entregar turno" }),
    ).not.toBeInTheDocument();
  });

  it("edição sem id da passagem: nenhum botão de ação (nada a abrir)", () => {
    renderEdit({ ...EDIT, handoverId: null });

    expect(
      screen.queryByRole("button", { name: "Ver resumo" }),
    ).not.toBeInTheDocument();
  });

  it.each([
    "rail",
    "bar",
  ] as const)("'Entregar turno' da região %s entrega uma vez, navega e trava os dois botões", async (slot) => {
    renderDraft();

    await userEvent.click(
      region(slot).getByRole("button", { name: "Entregar turno" }),
    );

    await waitFor(() =>
      expect(mocks.push).toHaveBeenCalledWith("/passagens/h1"),
    );
    expect(mocks.deliver).toHaveBeenCalledTimes(1);
    expect(
      region("rail").getByRole("button", { name: "Entregando…" }),
    ).toBeDisabled();
    expect(
      region("bar").getByRole("button", { name: "Entregando…" }),
    ).toBeDisabled();
  });

  it("um clique em cada região, em seguida, entrega uma vez só", async () => {
    renderDraft();

    fireEvent.click(
      region("rail").getByRole("button", { name: "Entregar turno" }),
    );
    fireEvent.click(
      region("bar").getByRole("button", {
        name: /Entregar turno|Entregando…/,
      }),
    );

    await waitFor(() => expect(mocks.push).toHaveBeenCalled());
    expect(mocks.deliver).toHaveBeenCalledTimes(1);
  });

  it("falha na entrega: a mensagem aparece no rail e acima da barra (no celular só a barra está visível) e o botão volta", async () => {
    mocks.deliver.mockResolvedValue(
      fail(
        "ALREADY_DELIVERED",
        "Esta passagem já foi entregue por Bruno Teste às 14:05.",
      ),
    );
    renderDraft();

    await userEvent.click(
      region("bar").getByRole("button", { name: "Entregar turno" }),
    );

    const message = "Esta passagem já foi entregue por Bruno Teste às 14:05.";
    expect(await region("rail").findByText(message)).toBeInTheDocument();
    expect(await region("bar").findByRole("alert")).toHaveTextContent(message);
    expect(
      region("bar").getByRole("button", { name: "Entregar turno" }),
    ).toBeEnabled();
    expect(mocks.push).not.toHaveBeenCalled();
  });

  it("erro de salvamento: a barra mostra 'Não salvo · Tentar de novo' e o botão reenvia", async () => {
    mocks.save.mockResolvedValueOnce(fail("INTERNAL", "Sem rede."));
    renderDraft();

    await userEvent.click(
      screen.getByRole("button", { name: "Aumentar Rede de proteção" }),
    );
    await userEvent.click(
      await region("bar").findByRole("button", {
        name: "Não salvo · Tentar de novo",
      }),
    );

    expect(
      await region("bar").findByText("Salvo às 10:00"),
    ).toBeInTheDocument();
    expect(region("rail").getByText("Salvo às 10:00")).toBeInTheDocument();
    expect(mocks.save).toHaveBeenCalledTimes(2);
  });

  it("entregar com falha de salvamento mostra o aviso nas duas regiões e não entrega", async () => {
    mocks.save.mockResolvedValue(fail("INTERNAL", "Sem rede."));
    renderDraft();

    await userEvent.click(
      screen.getByRole("button", { name: "Aumentar Rede de proteção" }),
    );
    await userEvent.click(
      region("bar").getByRole("button", { name: "Entregar turno" }),
    );

    expect(
      await region("rail").findByText(UNSAVED_DELIVER_MESSAGE),
    ).toBeInTheDocument();
    expect(await region("bar").findByRole("alert")).toHaveTextContent(
      UNSAVED_DELIVER_MESSAGE,
    );
    expect(mocks.deliver).not.toHaveBeenCalled();
  });
});

describe("HandoverForm: observação aberta (PD-E6)", () => {
  beforeEach(() => {
    for (const mock of Object.values(mocks)) mock.mockReset();
    mocks.save.mockResolvedValue(savedOk());
    mocks.deliver.mockResolvedValue(ok({ id: "h1", deliveredAt: new Date() }));
  });

  it("entregar confirma a observação aberta (clique sem blur) e salva antes de entregar", async () => {
    const order: string[] = [];
    mocks.save.mockImplementation(async (input: { field: string }) => {
      order.push(`save:${input.field}`);
      return savedOk();
    });
    mocks.deliver.mockImplementation(async () => {
      order.push("deliver");
      return ok({ id: "h1", deliveredAt: new Date() });
    });
    renderDraft();
    await openNote("box 4");

    // fireEvent não move o foco: o campo segue aberto e sem blur, como no toque no botão da barra.
    fireEvent.click(
      region("rail").getByRole("button", { name: "Entregar turno" }),
    );

    await waitFor(() => expect(order).toEqual(["save:note", "deliver"]));
    expect(mocks.save).toHaveBeenCalledWith(
      expect.objectContaining({
        field: "note",
        itemId: REDE_ID,
        value: "box 4",
      }),
    );
  });

  it("o texto confirmado é o com trim, e a barra faz o mesmo", async () => {
    renderDraft();
    await openNote("  box 4  ");

    fireEvent.click(
      region("bar").getByRole("button", { name: "Entregar turno" }),
    );

    await waitFor(() => expect(mocks.deliver).toHaveBeenCalledTimes(1));
    expect(mocks.save).toHaveBeenCalledWith(
      expect.objectContaining({ field: "note", value: "box 4" }),
    );
  });

  it("observação aberta e vazia não grava nada ao entregar", async () => {
    renderDraft();
    await userEvent.click(
      screen.getByRole("button", {
        name: "Adicionar observação em Rede de proteção",
      }),
    );

    fireEvent.click(
      region("rail").getByRole("button", { name: "Entregar turno" }),
    );

    await waitFor(() => expect(mocks.deliver).toHaveBeenCalledTimes(1));
    expect(mocks.save).not.toHaveBeenCalled();
  });

  it("'Ver resumo' confirma a observação aberta, espera o salvamento e só então navega", async () => {
    let finish: (value: ReturnType<typeof savedOk>) => void = () => {};
    mocks.save.mockImplementation(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        }),
    );
    renderEdit();
    await openNote("box 4");

    fireEvent.click(region("rail").getByRole("button", { name: "Ver resumo" }));

    await waitFor(() =>
      expect(mocks.save).toHaveBeenCalledWith(
        expect.objectContaining({ field: "note", value: "box 4" }),
      ),
    );
    expect(mocks.push).not.toHaveBeenCalled();
    finish(savedOk());
    await waitFor(() =>
      expect(mocks.push).toHaveBeenCalledWith("/passagens/h1"),
    );
  });

  it("trocar a data confirma a observação aberta antes de navegar", async () => {
    renderDraft(SECTOR_ID);
    await openNote("box 4");

    fireEvent.change(screen.getByLabelText("Data"), {
      target: { value: "2026-11-19" },
    });
    fireEvent.blur(screen.getByLabelText("Data"));

    await waitFor(() =>
      expect(mocks.push).toHaveBeenCalledWith(
        `/passagens/nova?turno=${MANHA}&data=2026-11-19&setor=${SECTOR_ID}`,
      ),
    );
    expect(mocks.save).toHaveBeenCalledWith(
      expect.objectContaining({ field: "note", value: "box 4" }),
    );
  });
});

describe("HandoverForm: tipos (PT-20)", () => {
  it("o rascunho exige sectorColor e a edição não o recebe", () => {
    type Draft = Extract<HandoverFormProps, { state: { mode: "draft" } }>;
    type Edit = Extract<HandoverFormProps, { state: { mode: "edit" } }>;
    expectTypeOf<Draft["sectorColor"]>().toEqualTypeOf<SectorColor>();
    expectTypeOf<Edit["sectorColor"]>().toEqualTypeOf<undefined>();
  });
});
