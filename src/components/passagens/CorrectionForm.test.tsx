import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import { fail, ok } from "@/features/admin/result";
import type { HandoverFormState } from "@/features/handovers/formState";
import { CorrectionForm } from "./CorrectionForm";

const HANDOVER_ID = "6f1d2a3b-4c5d-4e6f-8a9b-0c1d2e3f4a5b";
const NETS_ID = "7a2e3b4c-5d6e-4f70-8b9c-1d2e3f4a5b6c";
const TAPE_ID = "8b3f4c5d-6e7f-4081-9cad-2e3f4a5b6c7d";

const mocks = vi.hoisted(() => ({
  correctHandoverAction: vi.fn(),
  push: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
  showUndoToast: vi.fn(),
  dismissUndoToast: vi.fn(),
}));

vi.mock("@/app/(app)/passagens/actions", () => ({
  correctHandoverAction: mocks.correctHandoverAction,
  saveHandoverFieldAction: vi.fn(),
  deliverHandoverAction: vi.fn(),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push }),
}));
vi.mock("sonner", () => ({
  toast: { success: mocks.toastSuccess, error: mocks.toastError },
}));
vi.mock("@/components/ui/toast-undo", () => ({
  showUndoToast: mocks.showUndoToast,
  dismissUndoToast: mocks.dismissUndoToast,
}));

type CorrectionState = HandoverFormState & { mode: "correction" };

const HERO = {
  subtitle:
    "Esta passagem já foi confirmada. A correção fica registrada com o motivo.",
  context: "ULD · Manhã · 19/11/2026",
};

function makeState(overrides: Partial<CorrectionState> = {}): CorrectionState {
  return {
    ref: {
      sectorId: "9c4a5d6e-7f80-4192-8dbe-3f4a5b6c7d8e",
      shiftId: "ad5b6e7f-8091-42a3-9ecf-4a5b6c7d8e9f",
      operationalDate: "2026-11-19",
    },
    handoverId: HANDOVER_ID,
    status: "confirmed",
    sectorName: "ULD",
    shiftName: "Manhã",
    occurrencesText: "Chuva forte",
    nextShiftText: "Conferir as redes",
    controls: [
      {
        itemId: NETS_ID,
        name: "Rede de proteção",
        unit: "unidade",
        kind: "control",
        quantity: 2,
        note: "",
      },
    ],
    stock: [
      {
        itemId: TAPE_ID,
        name: "Fita adesiva",
        unit: "rolo",
        kind: "stock",
        quantity: 10,
        note: "Pedir mais",
      },
    ],
    saved: null,
    deliveredByName: "Ana Teste",
    deliveredAt: new Date("2026-11-19T17:05:00Z"),
    mode: "correction",
    ...overrides,
  };
}

function setup(state: CorrectionState = makeState()) {
  const user = userEvent.setup();
  const { container, unmount } = render(
    <TooltipProvider>
      <CorrectionForm state={state} hero={HERO} />
    </TooltipProvider>,
  );
  return { user, container, unmount };
}

// O RailLayout desenha o rail e a barra no DOM nas duas larguras (PD-E3): no jsdom os dois
// aparecem, então o teste escolhe a região.
const region = (slot: "rail" | "bar"): HTMLElement => {
  const element = document.querySelector<HTMLElement>(`[data-slot="${slot}"]`);
  if (!element) throw new Error(`região ${slot} ausente`);
  return element;
};

const reasonField = () =>
  screen.getByRole("textbox", { name: "Motivo da correção" });
const occurrencesField = () =>
  screen.getByRole("textbox", { name: "Ocorrências do turno" });
const nextShiftField = () =>
  screen.getByRole("textbox", { name: "Fica para o próximo turno" });
const quantityField = (name: string) =>
  screen.getByRole("textbox", { name: `Quantidade de ${name}` });
const submit = () =>
  within(region("rail")).getByRole("button", {
    name: /^Registrar correção$|^Registrando…$/,
  });
const barSubmit = () =>
  within(region("bar")).getByRole("button", {
    name: /^Registrar correção$|^Registrando…$/,
  });
const cancelLink = () =>
  within(region("rail")).getByRole("link", { name: "Cancelar" });
const barCancelLink = () =>
  within(region("bar")).getByRole("link", { name: "Cancelar" });
const backLink = () => screen.getByRole("link", { name: "Resumo" });
const rail = () => within(region("rail"));

describe("CorrectionForm: visual do handoff", () => {
  it("o motivo é um cartão e os botões do rail são 52/48px", () => {
    setup();
    expect(
      screen.getByText("Motivo da correção").closest("section"),
    ).toHaveClass("rounded-[32px]", "bg-card");
    expect(
      rail().getByRole("button", { name: "Registrar correção" }),
    ).toHaveClass("h-[52px]", "rounded-full", "font-heading", "font-bold");
    expect(cancelLink()).toHaveClass("h-12", "rounded-full", "bg-accent");
  });

  it("o hero é o da correção: h1, subtítulo, contexto e o voltar 'Resumo' para o resumo", () => {
    setup();

    expect(
      screen.getByRole("heading", { level: 1, name: "Corrigir passagem" }),
    ).toBeInTheDocument();
    expect(screen.getByText(HERO.subtitle)).toBeInTheDocument();
    expect(screen.getByText(HERO.context)).toBeInTheDocument();
    expect(backLink()).toHaveAttribute("href", `/passagens/${HANDOVER_ID}`);
  });
});

describe("CorrectionForm: campos", () => {
  it("o motivo é o Textarea surface: 16px sem o md:text-sm, 3 linhas", () => {
    setup();
    expect(reasonField()).toHaveAttribute("data-slot", "textarea");
    expect(reasonField()).toHaveAttribute("rows", "3");
    expect(reasonField()).not.toHaveClass("md:text-sm");
    expect(reasonField()).not.toHaveClass("text-[15px]");
  });
});

describe("CorrectionForm", () => {
  beforeEach(() => {
    for (const mock of Object.values(mocks)) mock.mockReset();
  });

  it("começa com os valores vigentes, o motivo vazio e o botão com o nome do resultado", () => {
    setup();

    expect(occurrencesField()).toHaveValue("Chuva forte");
    expect(nextShiftField()).toHaveValue("Conferir as redes");
    expect(quantityField("Rede de proteção")).toHaveValue("2");
    expect(quantityField("Fita adesiva")).toHaveValue("10");
    expect(
      screen.getByRole("button", { name: "Editar observação de Fita adesiva" }),
    ).toHaveTextContent("Pedir mais");
    expect(reasonField()).toHaveValue("");
    expect(reasonField()).toHaveAttribute("maxlength", "500");
    expect(
      screen.getByText("Obrigatório. Aparece na lista de correções."),
    ).toBeInTheDocument();
    expect(submit()).toHaveTextContent("Registrar correção");
    expect(cancelLink()).toHaveAttribute("href", `/passagens/${HANDOVER_ID}`);
  });

  it("sem motivo: erro no campo, a action não é chamada e o digitado fica", async () => {
    const { user } = setup();

    await user.type(occurrencesField(), " e granizo");
    await user.click(
      screen.getByRole("button", { name: "Aumentar Rede de proteção" }),
    );
    await user.click(submit());

    expect(
      await screen.findByText("Informe o motivo da correção."),
    ).toBeInTheDocument();
    expect(reasonField()).toHaveAttribute("aria-invalid", "true");
    expect(mocks.correctHandoverAction).not.toHaveBeenCalled();
    expect(occurrencesField()).toHaveValue("Chuva forte e granizo");
    expect(quantityField("Rede de proteção")).toHaveValue("3");
  });

  it("motivo só com espaços também é recusado", async () => {
    const { user } = setup();

    await user.type(reasonField(), "     ");
    await user.click(submit());

    expect(
      await screen.findByText("Informe o motivo da correção."),
    ).toBeInTheDocument();
    expect(mocks.correctHandoverAction).not.toHaveBeenCalled();
  });

  it("envia o estado completo desejado e o motivo; sucesso mostra o toast e volta ao resumo", async () => {
    mocks.correctHandoverAction.mockResolvedValue(ok({ changes: 2 }));
    const { user } = setup();

    await user.click(
      screen.getByRole("button", { name: "Aumentar Rede de proteção" }),
    );
    await user.clear(nextShiftField());
    await user.type(nextShiftField(), "Nada pendente");
    await user.type(reasonField(), "Contagem errada");
    await user.click(submit());

    await waitFor(() =>
      expect(mocks.push).toHaveBeenCalledWith(`/passagens/${HANDOVER_ID}`),
    );
    expect(mocks.correctHandoverAction).toHaveBeenCalledWith({
      id: HANDOVER_ID,
      reason: "Contagem errada",
      occurrencesText: "Chuva forte",
      nextShiftText: "Nada pendente",
      items: [
        { itemId: NETS_ID, quantity: 3, note: "" },
        { itemId: TAPE_ID, quantity: 10, note: "Pedir mais" },
      ],
    });
    expect(mocks.toastSuccess).toHaveBeenCalledWith("Correção registrada.");
    expect(mocks.toastError).not.toHaveBeenCalled();
  });

  it("a observação do item entra na correção, mesmo sem tocar no ✓ (o texto aberto é confirmado ao registrar)", async () => {
    mocks.correctHandoverAction.mockResolvedValue(ok({ changes: 1 }));
    const { user } = setup();

    await user.click(
      screen.getByRole("button", {
        name: "Adicionar observação em Rede de proteção",
      }),
    );
    await user.type(
      screen.getByRole("textbox", { name: "Observação de Rede de proteção" }),
      "Rasgada",
    );
    await user.type(reasonField(), "Faltou anotar");
    await user.click(submit());

    await waitFor(() => expect(mocks.correctHandoverAction).toHaveBeenCalled());
    expect(mocks.correctHandoverAction.mock.calls[0]?.[0]).toMatchObject({
      items: [
        { itemId: NETS_ID, quantity: 2, note: "Rasgada" },
        { itemId: TAPE_ID, quantity: 10, note: "Pedir mais" },
      ],
    });
  });

  it("o X da observação descarta o texto digitado: nada dele vai na correção", async () => {
    mocks.correctHandoverAction.mockResolvedValue(ok({ changes: 1 }));
    const { user } = setup();

    await user.click(
      screen.getByRole("button", {
        name: "Adicionar observação em Rede de proteção",
      }),
    );
    await user.type(
      screen.getByRole("textbox", { name: "Observação de Rede de proteção" }),
      "Rasgada",
    );
    await user.click(
      screen.getByRole("button", {
        name: "Cancelar observação de Rede de proteção",
      }),
    );
    await user.click(
      screen.getByRole("button", { name: "Aumentar Fita adesiva" }),
    );
    await user.type(reasonField(), "Contagem errada");
    await user.click(submit());

    await waitFor(() => expect(mocks.correctHandoverAction).toHaveBeenCalled());
    expect(mocks.correctHandoverAction.mock.calls[0]?.[0]).toMatchObject({
      items: [
        { itemId: NETS_ID, quantity: 2, note: "" },
        { itemId: TAPE_ID, quantity: 11, note: "Pedir mais" },
      ],
    });
  });

  it("NO_CHANGES: mostra a mensagem, não navega e mantém tudo", async () => {
    mocks.correctHandoverAction.mockResolvedValue(
      fail(
        "NO_CHANGES",
        "Nada foi alterado. Mude algum campo para registrar a correção.",
      ),
    );
    const { user } = setup();

    await user.type(reasonField(), "Só conferindo");
    await user.click(submit());

    expect(
      await screen.findByText(
        "Nada foi alterado. Mude algum campo para registrar a correção.",
      ),
    ).toBeInTheDocument();
    expect(mocks.push).not.toHaveBeenCalled();
    expect(mocks.toastSuccess).not.toHaveBeenCalled();
    expect(mocks.toastError).not.toHaveBeenCalled();
    expect(reasonField()).toHaveValue("Só conferindo");
    expect(submit()).toBeEnabled();
  });

  it("erro do servidor no motivo aparece no campo", async () => {
    mocks.correctHandoverAction.mockResolvedValue(
      fail("INVALID_INPUT", "O motivo pode ter no máximo 500 caracteres.", {
        reason: "O motivo pode ter no máximo 500 caracteres.",
      }),
    );
    const { user } = setup();

    await user.type(reasonField(), "Motivo");
    await user.click(submit());

    expect(
      await screen.findByText("O motivo pode ter no máximo 500 caracteres."),
    ).toBeInTheDocument();
    expect(reasonField()).toHaveAttribute("aria-invalid", "true");
    expect(reasonField()).toHaveValue("Motivo");
  });

  it("recusa de domínio (FORBIDDEN) aparece inline e o digitado fica", async () => {
    mocks.correctHandoverAction.mockResolvedValue(
      fail(
        "FORBIDDEN",
        "Só um administrador pode corrigir uma passagem confirmada.",
      ),
    );
    const { user } = setup();

    await user.click(
      screen.getByRole("button", { name: "Aumentar Fita adesiva" }),
    );
    await user.type(reasonField(), "Tentativa");
    await user.click(submit());

    expect(
      await screen.findByText(
        "Só um administrador pode corrigir uma passagem confirmada.",
      ),
    ).toBeInTheDocument();
    expect(quantityField("Fita adesiva")).toHaveValue("11");
    expect(reasonField()).toHaveValue("Tentativa");
    expect(mocks.push).not.toHaveBeenCalled();
  });

  it("exceção da action vira a mensagem genérica, sem vazar o texto", async () => {
    mocks.correctHandoverAction.mockRejectedValue(new Error("rede caiu"));
    const { user } = setup();

    await user.type(reasonField(), "Motivo");
    await user.click(submit());

    expect(
      await screen.findByText("Não foi possível concluir. Tente de novo."),
    ).toBeInTheDocument();
    expect(screen.queryByText("rede caiu")).not.toBeInTheDocument();
  });

  it("enquanto registra: 'Registrando…' desabilitado, no rail e na barra, e um envio só", async () => {
    let finish: (value: unknown) => void = () => {};
    mocks.correctHandoverAction.mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    const { user } = setup();

    await user.type(reasonField(), "Motivo");
    await user.click(submit());

    await waitFor(() => expect(submit()).toHaveTextContent("Registrando…"));
    expect(submit()).toBeDisabled();
    expect(barSubmit()).toHaveTextContent("Registrando…");
    expect(barSubmit()).toBeDisabled();
    await user.click(submit());
    expect(mocks.correctHandoverAction).toHaveBeenCalledTimes(1);

    finish(ok({ changes: 1 }));
    await waitFor(() => expect(mocks.push).toHaveBeenCalled());
  });

  it("sem itens no setor: corrige só os textos", async () => {
    mocks.correctHandoverAction.mockResolvedValue(ok({ changes: 1 }));
    const { user } = setup(makeState({ controls: [], stock: [] }));

    await user.clear(occurrencesField());
    await user.type(occurrencesField(), "Sem ocorrências");
    await user.type(reasonField(), "Texto errado");
    await user.click(submit());

    await waitFor(() => expect(mocks.correctHandoverAction).toHaveBeenCalled());
    expect(mocks.correctHandoverAction.mock.calls[0]?.[0]).toMatchObject({
      occurrencesText: "Sem ocorrências",
      items: [],
    });
  });

  it("sem id de passagem (estado impossível): recusa sem chamar a action", async () => {
    const { user } = setup(makeState({ handoverId: null }));

    await user.type(reasonField(), "Motivo");
    await user.click(submit());

    expect(
      await screen.findByText("Passagem não encontrada. Atualize a página."),
    ).toBeInTheDocument();
    expect(mocks.correctHandoverAction).not.toHaveBeenCalled();
    expect(cancelLink()).toHaveAttribute("href", "/passagens");
    expect(backLink()).toHaveAttribute("href", "/passagens");
  });
});

describe("CorrectionForm: rail com as alterações e os selos 'Era X'", () => {
  beforeEach(() => {
    for (const mock of Object.values(mocks)) mock.mockReset();
  });

  it("o rail tem o cartão de alterações e o de ação, sem o checklist", () => {
    setup();

    expect(
      rail().getByRole("heading", { name: "Nenhuma alteração ainda" }),
    ).toBeInTheDocument();
    expect(
      rail().getByText(
        "Altere os valores ao lado. O servidor registra só o que mudou.",
      ),
    ).toBeInTheDocument();
    expect(
      rail().getByRole("button", { name: "Registrar correção" }),
    ).toBeInTheDocument();
    expect(cancelLink()).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Antes de entregar" }),
    ).not.toBeInTheDocument();
  });

  it("mexer na quantidade põe a linha no rail e o selo 'Era 2'; voltar ao original tira os dois", async () => {
    const { user } = setup();

    await user.click(
      screen.getByRole("button", { name: "Aumentar Rede de proteção" }),
    );
    expect(
      rail().getByRole("heading", { name: "1 campo alterado" }),
    ).toBeInTheDocument();
    expect(rail().getByText("Rede de proteção")).toBeInTheDocument();
    expect(rail().getByText("2 → 3")).toBeInTheDocument();
    expect(screen.getByText("Era 2")).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Diminuir Rede de proteção" }),
    );
    expect(
      rail().getByRole("heading", { name: "Nenhuma alteração ainda" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Era 2")).not.toBeInTheDocument();
  });

  it("só a observação mudou: 'observação' no rail e 'Era outra obs.' no item", async () => {
    const { user } = setup();

    await user.click(
      screen.getByRole("button", {
        name: "Adicionar observação em Rede de proteção",
      }),
    );
    await user.type(
      screen.getByRole("textbox", { name: "Observação de Rede de proteção" }),
      "Uma com defeito{Enter}",
    );

    expect(
      rail().getByRole("heading", { name: "1 campo alterado" }),
    ).toBeInTheDocument();
    expect(rail().getByText("observação")).toBeInTheDocument();
    expect(screen.getByText("Era outra obs.")).toBeInTheDocument();
  });

  it("o que o servidor descarta não vira alteração (espaço duplicado na observação)", async () => {
    const { user } = setup();

    await user.click(
      screen.getByRole("button", { name: "Editar observação de Fita adesiva" }),
    );
    const field = screen.getByRole("textbox", {
      name: "Observação de Fita adesiva",
    });
    await user.clear(field);
    await user.type(field, "Pedir  mais{Enter}");

    expect(
      rail().getByRole("heading", { name: "Nenhuma alteração ainda" }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/^Era /)).not.toBeInTheDocument();
  });

  it("os textos entram como 'texto' e o título conta os campos", async () => {
    const { user } = setup();

    await user.type(occurrencesField(), " e granizo");
    await user.type(nextShiftField(), " hoje");

    expect(
      rail().getByRole("heading", { name: "2 campos alterados" }),
    ).toBeInTheDocument();
    expect(rail().getAllByText("texto")).toHaveLength(2);
    expect(rail().getByText("Ocorrências do turno")).toBeInTheDocument();
    expect(rail().getByText("Fica para o próximo turno")).toBeInTheDocument();
  });

  it("excluir a observação mostra o aviso com 'Desfazer'; desfazer repõe o texto e zera as alterações", async () => {
    const { user } = setup();

    await user.click(
      screen.getByRole("button", {
        name: "Excluir observação de Fita adesiva",
      }),
    );

    expect(
      screen.queryByRole("button", {
        name: "Editar observação de Fita adesiva",
      }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: "Adicionar observação em Fita adesiva",
      }),
    ).toBeInTheDocument();
    expect(mocks.showUndoToast).toHaveBeenCalledTimes(1);
    const [options] = mocks.showUndoToast.mock.calls[0] ?? [];
    expect(options).toMatchObject({ message: "Observação excluída." });
    expect(
      rail().getByRole("heading", { name: "1 campo alterado" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Era outra obs.")).toBeInTheDocument();

    act(() => options.onUndo());

    expect(
      screen.getByRole("button", { name: "Editar observação de Fita adesiva" }),
    ).toHaveTextContent("Pedir mais");
    expect(
      rail().getByRole("heading", { name: "Nenhuma alteração ainda" }),
    ).toBeInTheDocument();
  });
});

describe("CorrectionForm: erro do motivo (PD-E17)", () => {
  beforeEach(() => {
    for (const mock of Object.values(mocks)) mock.mockReset();
  });

  const reasonCard = () => reasonField().closest("section");

  it("sem erro o cartão não tem contorno nem alerta", () => {
    setup();

    expect(reasonCard()).not.toHaveAttribute("data-invalid");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("motivo vazio (caminho do cliente): contorno, alerta e foco no campo", async () => {
    const { user } = setup();

    await user.click(submit());

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Informe o motivo da correção.",
    );
    expect(reasonCard()).toHaveAttribute("data-invalid", "true");
    expect(reasonField()).toHaveFocus();
    expect(mocks.correctHandoverAction).not.toHaveBeenCalled();
  });

  it("motivo vazio pelo botão da barra: o mesmo erro e o mesmo foco", async () => {
    const { user } = setup();

    await user.click(barSubmit());

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Informe o motivo da correção.",
    );
    expect(reasonField()).toHaveFocus();
  });

  it("erro do servidor no motivo (caminho do servidor): contorno e foco no campo", async () => {
    mocks.correctHandoverAction.mockResolvedValue(
      fail("INVALID_INPUT", "O motivo pode ter no máximo 500 caracteres.", {
        reason: "O motivo pode ter no máximo 500 caracteres.",
      }),
    );
    const { user } = setup();

    await user.type(reasonField(), "Motivo");
    await user.click(submit());

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "O motivo pode ter no máximo 500 caracteres.",
    );
    expect(reasonCard()).toHaveAttribute("data-invalid", "true");
    await waitFor(() => expect(reasonField()).toHaveFocus());
  });

  it("digitar o motivo tira o erro e o contorno", async () => {
    const { user } = setup();

    await user.click(submit());
    expect(await screen.findByRole("alert")).toBeInTheDocument();

    await user.type(reasonField(), "Contagem errada");

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(reasonCard()).not.toHaveAttribute("data-invalid");
  });

  it("sem motivo E sem alteração: o motivo vem primeiro (o NO_CHANGES do servidor não é chamado)", async () => {
    const { user } = setup();

    await user.click(submit());

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Informe o motivo da correção.",
    );
    expect(mocks.correctHandoverAction).not.toHaveBeenCalled();
  });

  it("o Registrar fica habilitado mesmo sem alteração e sem motivo", () => {
    setup();

    expect(submit()).toBeEnabled();
    expect(barSubmit()).toBeEnabled();
  });
});

describe("CorrectionForm: a barra (abaixo de 1080)", () => {
  beforeEach(() => {
    for (const mock of Object.values(mocks)) mock.mockReset();
  });

  it("tem 'Cancelar' e 'Registrar' (nome acessível 'Registrar correção')", () => {
    setup();

    expect(barCancelLink()).toHaveAttribute(
      "href",
      `/passagens/${HANDOVER_ID}`,
    );
    expect(barSubmit()).toHaveTextContent(/^Registrar$/);
    expect(
      within(region("bar")).getByRole("button", { name: "Registrar correção" }),
    ).toBe(barSubmit());
  });

  it("'Registrar' da barra envia a correção como o do rail", async () => {
    mocks.correctHandoverAction.mockResolvedValue(ok({ changes: 1 }));
    const { user } = setup();

    await user.click(
      screen.getByRole("button", { name: "Aumentar Rede de proteção" }),
    );
    await user.type(reasonField(), "Contagem errada");
    await user.click(barSubmit());

    await waitFor(() =>
      expect(mocks.push).toHaveBeenCalledWith(`/passagens/${HANDOVER_ID}`),
    );
    expect(mocks.correctHandoverAction).toHaveBeenCalledTimes(1);
  });

  it("'Cancelar' da barra, com alteração, abre o mesmo diálogo", async () => {
    const { user } = setup();

    await user.type(reasonField(), "Contagem errada");
    await user.click(barCancelLink());

    expect(
      await screen.findByRole("dialog", { name: "Descartar a correção?" }),
    ).toBeInTheDocument();
  });

  it("não tem status de salvamento (a correção não tem autosave)", () => {
    setup();

    expect(within(region("bar")).queryByRole("status")).not.toBeInTheDocument();
    expect(screen.queryByText(/Salvo às/)).not.toBeInTheDocument();
  });
});

describe("CorrectionForm: Cancelar", () => {
  beforeEach(() => {
    for (const mock of Object.values(mocks)) mock.mockReset();
  });

  it("sem alteração e sem motivo navega direto, sem diálogo", async () => {
    setup();
    // `fireEvent.click` devolve false quando alguém chamou preventDefault: aqui o navegador tem de seguir o link.
    expect(fireEvent.click(cancelLink())).toBe(true);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(cancelLink()).toHaveAttribute("href", `/passagens/${HANDOVER_ID}`);
  });

  it("ctrl+clique com alteração deixa o navegador abrir em outra aba, sem diálogo", async () => {
    const { user } = setup();
    await user.type(reasonField(), "Contagem errada");
    expect(fireEvent.click(cancelLink(), { ctrlKey: true })).toBe(true);
    expect(fireEvent.click(cancelLink(), { metaKey: true })).toBe(true);
    expect(fireEvent.click(cancelLink(), { shiftKey: true })).toBe(true);
    expect(fireEvent.click(cancelLink(), { button: 1 })).toBe(true);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("com o envio pendente o Cancelar não abre o diálogo", async () => {
    mocks.correctHandoverAction.mockReturnValue(new Promise(() => {}));
    const { user } = setup();
    await user.type(reasonField(), "Contagem errada");
    await user.click(submit());
    await waitFor(() => expect(submit()).toBeDisabled());
    expect(fireEvent.click(cancelLink())).toBe(false);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(cancelLink()).toHaveAttribute("aria-disabled", "true");
    // Visual de desabilitado: só vale com o aria-disabled, que some quando não está pendente.
    expect(cancelLink()).toHaveClass(
      "aria-disabled:opacity-60",
      "aria-disabled:pointer-events-none",
    );
  });

  it("com o envio pendente o Descartar correção fica desabilitado", async () => {
    mocks.correctHandoverAction.mockReturnValue(new Promise(() => {}));
    const { user, container } = setup();
    await user.type(reasonField(), "Contagem errada");
    await user.click(cancelLink());
    const discard = await screen.findByRole("button", {
      name: "Descartar correção",
    });
    expect(discard).toBeEnabled();
    const form = container.querySelector("form");
    if (!form) throw new Error("form ausente");
    fireEvent.submit(form);
    await waitFor(() => expect(discard).toBeDisabled());
    await user.click(discard);
    expect(mocks.push).not.toHaveBeenCalled();
  });

  it("com motivo digitado abre o diálogo e Continuar mantém o texto", async () => {
    const { user } = setup();
    await user.type(reasonField(), "Contagem errada");
    await user.click(cancelLink());

    expect(
      await screen.findByRole("dialog", { name: "Descartar a correção?" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("As alterações e o motivo digitados serão perdidos."),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Continuar corrigindo" }),
    );
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(reasonField()).toHaveValue("Contagem errada");
    expect(mocks.push).not.toHaveBeenCalled();
    await waitFor(() => expect(cancelLink()).toHaveFocus());
  });

  it("o diálogo de descartar usa a pílula de 48 e mantém as variantes de hoje (outline e destrutiva)", async () => {
    const { user } = setup();
    await user.type(reasonField(), "Contagem errada");
    await user.click(cancelLink());

    const keep = await screen.findByRole("button", {
      name: "Continuar corrigindo",
    });
    const discard = screen.getByRole("button", { name: "Descartar correção" });

    expect(keep).toHaveClass("h-12", "px-5", "border", "border-input");
    expect(discard).toHaveClass("h-12", "px-5", "bg-destructive/10");
  });

  it("Descartar correção navega para o resumo", async () => {
    const { user } = setup();
    await user.type(reasonField(), "Contagem errada");
    await user.click(cancelLink());
    await user.click(
      await screen.findByRole("button", { name: "Descartar correção" }),
    );
    expect(mocks.push).toHaveBeenCalledWith(`/passagens/${HANDOVER_ID}`);
  });

  it("alteração de quantidade sem motivo também pede confirmação", async () => {
    const { user } = setup();
    await user.click(
      screen.getByRole("button", { name: "Aumentar Rede de proteção" }),
    );
    await user.click(cancelLink());
    expect(
      await screen.findByRole("dialog", { name: "Descartar a correção?" }),
    ).toBeInTheDocument();
  });

  it("motivo só com espaços não conta como texto", async () => {
    const { user } = setup();
    await user.type(reasonField(), "   ");
    await user.click(cancelLink());
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("observação digitada e ainda aberta pede confirmação; o editor aberto e vazio não", async () => {
    const { user } = setup();
    await user.click(
      screen.getByRole("button", {
        name: "Adicionar observação em Rede de proteção",
      }),
    );
    expect(fireEvent.click(cancelLink())).toBe(true);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    await user.type(
      screen.getByRole("textbox", { name: "Observação de Rede de proteção" }),
      "Rasgada",
    );
    await user.click(cancelLink());
    expect(
      await screen.findByRole("dialog", { name: "Descartar a correção?" }),
    ).toBeInTheDocument();
  });
});

describe("CorrectionForm: o voltar 'Resumo' do hero (PD-E14)", () => {
  beforeEach(() => {
    for (const mock of Object.values(mocks)) mock.mockReset();
  });

  it("sem alteração e sem motivo segue o link, sem diálogo", () => {
    setup();

    expect(fireEvent.click(backLink())).toBe(true);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("com alteração abre o diálogo 'Descartar a correção?' e Descartar leva ao resumo", async () => {
    const { user } = setup();

    await user.click(
      screen.getByRole("button", { name: "Aumentar Rede de proteção" }),
    );
    await user.click(backLink());

    expect(
      await screen.findByRole("dialog", { name: "Descartar a correção?" }),
    ).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: "Descartar correção" }),
    );
    expect(mocks.push).toHaveBeenCalledWith(`/passagens/${HANDOVER_ID}`);
  });

  it("com motivo digitado e 'Continuar corrigindo' mantém o texto", async () => {
    const { user } = setup();

    await user.type(reasonField(), "Contagem errada");
    await user.click(backLink());
    await user.click(
      await screen.findByRole("button", { name: "Continuar corrigindo" }),
    );

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(reasonField()).toHaveValue("Contagem errada");
    expect(mocks.push).not.toHaveBeenCalled();
  });

  it("ctrl+clique deixa o navegador abrir em outra aba, sem diálogo", async () => {
    const { user } = setup();

    await user.type(reasonField(), "Contagem errada");

    expect(fireEvent.click(backLink(), { ctrlKey: true })).toBe(true);
    expect(fireEvent.click(backLink(), { button: 1 })).toBe(true);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("com o envio pendente não navega nem abre o diálogo", async () => {
    mocks.correctHandoverAction.mockReturnValue(new Promise(() => {}));
    const { user } = setup();

    await user.type(reasonField(), "Contagem errada");
    await user.click(submit());
    await waitFor(() => expect(submit()).toBeDisabled());

    expect(fireEvent.click(backLink())).toBe(false);
    expect(backLink()).toHaveAttribute("aria-disabled", "true");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});

describe("CorrectionForm: aviso ao fechar a aba (beforeunload, PD-E14)", () => {
  beforeEach(() => {
    for (const mock of Object.values(mocks)) mock.mockReset();
  });

  // Devolve true quando alguém pediu o aviso (preventDefault).
  function closeTab(): boolean {
    const event = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(event);
    return event.defaultPrevented;
  }

  it("sem alteração e sem motivo não avisa", () => {
    setup();

    expect(closeTab()).toBe(false);
  });

  it("com quantidade alterada avisa; voltar ao original para de avisar", async () => {
    const { user } = setup();

    await user.click(
      screen.getByRole("button", { name: "Aumentar Rede de proteção" }),
    );
    expect(closeTab()).toBe(true);

    await user.click(
      screen.getByRole("button", { name: "Diminuir Rede de proteção" }),
    );
    expect(closeTab()).toBe(false);
  });

  it("com motivo digitado avisa; só espaços não", async () => {
    const { user } = setup();

    await user.type(reasonField(), "   ");
    expect(closeTab()).toBe(false);

    await user.type(reasonField(), "Contagem errada");
    expect(closeTab()).toBe(true);
  });

  it("com texto de observação aberto e não confirmado avisa; editor aberto e vazio não", async () => {
    const { user } = setup();

    await user.click(
      screen.getByRole("button", {
        name: "Adicionar observação em Rede de proteção",
      }),
    );
    expect(closeTab()).toBe(false);

    await user.type(
      screen.getByRole("textbox", { name: "Observação de Rede de proteção" }),
      "Rasgada",
    );
    expect(closeTab()).toBe(true);
  });

  it("excluir uma observação e desmontar fecha o 'Desfazer'", async () => {
    mocks.showUndoToast.mockReturnValueOnce("undo-c");
    const { user, unmount } = setup();

    await user.click(
      screen.getByRole("button", {
        name: "Excluir observação de Fita adesiva",
      }),
    );
    expect(mocks.dismissUndoToast).not.toHaveBeenCalled();

    unmount();
    expect(mocks.dismissUndoToast).toHaveBeenCalledWith("undo-c");
  });

  it("Enter no contador não chama a action de correção", async () => {
    const { user } = setup();

    const field = screen.getByRole("textbox", {
      name: "Quantidade de Rede de proteção",
    });
    await user.click(field);
    // jsdom não faz o envio implícito: a prova é o preventDefault do keydown.
    const notPrevented = fireEvent.keyDown(field, { key: "Enter" });

    expect(notPrevented).toBe(false);
    expect(mocks.correctHandoverAction).not.toHaveBeenCalled();
  });

  it("ao desmontar o aviso sai", async () => {
    const { user, unmount } = setup();

    await user.type(reasonField(), "Contagem errada");
    expect(closeTab()).toBe(true);

    unmount();
    expect(closeTab()).toBe(false);
  });
});
