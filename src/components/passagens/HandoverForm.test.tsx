import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import { type AdminResult, fail, ok } from "@/features/admin/result";
import type { SavedField } from "@/features/handovers/draft";
import type { HandoverFormState } from "@/features/handovers/formState";
import {
  UNSAVED_DELIVER_MESSAGE,
  UNSAVED_SUMMARY_MESSAGE,
} from "@/features/handovers/messages";
import { spDate } from "../../../test/clock";
import { region } from "../../../test/handoverRegions";
import { HandoverForm, type HandoverFormProps } from "./HandoverForm";

const mocks = vi.hoisted(() => ({
  save: vi.fn(),
  deliver: vi.fn(),
  push: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
  showUndoToast: vi.fn(),
  dismissUndoToast: vi.fn(),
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
  showUndoToast: mocks.showUndoToast,
  dismissUndoToast: mocks.dismissUndoToast,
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

const REDE = {
  itemId: REDE_ID,
  name: "Rede de proteção",
  unit: "rolo",
  kind: "control",
  quantity: 0,
  note: "",
} as const;

const STATE: HandoverFormState & { mode: "draft" } = {
  ref: { sectorId: SECTOR_ID, shiftId: MANHA, operationalDate: "2026-11-20" },
  handoverId: null,
  status: null,
  sectorName: "ULD",
  shiftName: "Turno Manhã",
  occurrencesText: "",
  nextShiftText: "",
  controls: [REDE],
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

function renderForm(
  state: HandoverFormProps["state"] = STATE,
  props: { sectorParam?: string | null; requestsSection?: ReactNode } = {},
) {
  const common = {
    shifts: SHIFTS,
    today: "2026-11-20",
    minDate: "2026-10-20",
    sectorParam: props.sectorParam ?? null,
    canManageCatalog: false,
    requestsSection: props.requestsSection,
  };
  return render(
    <TooltipProvider>
      {state.mode === "draft" ? (
        <HandoverForm {...common} state={state} sectorColor="lilac" />
      ) : (
        <HandoverForm {...common} state={state} />
      )}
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

const deliverButton = () =>
  region("rail").getByRole("button", { name: /Entregar turno|Entregando…/ });

describe("HandoverForm — rail do handoff", () => {
  it("mostra o checklist 'Antes de entregar' no rail do RailLayout (a coluna e o sticky são do layout)", () => {
    renderForm();
    const rail = screen.getByRole("complementary");
    expect(rail).toHaveAttribute("data-slot", "rail");
    expect(region("rail").getByText("Antes de entregar")).toBeInTheDocument();
    expect(region("rail").getByText("Próximo turno")).toBeInTheDocument();
  });
});

describe("HandoverForm — checklist (PD-E7)", () => {
  const railRow = (label: string) =>
    within(screen.getByRole("complementary")).getByText(label).closest("li");

  it("observação só com espaços não conta como item com valor", () => {
    renderForm({ ...STATE, controls: [{ ...REDE, note: "   " }] });
    expect(railRow("Controles")).toHaveTextContent("0 de 1");
  });

  it("observação com texto conta", () => {
    renderForm({ ...STATE, controls: [{ ...REDE, note: "Observação A" }] });
    expect(railRow("Controles")).toHaveTextContent("1 de 1");
  });

  it("quantidade no máximo de 99.999 conta como um item com valor", () => {
    renderForm({ ...STATE, controls: [{ ...REDE, quantity: 99_999 }] });
    expect(railRow("Controles")).toHaveTextContent("1 de 1");
    expect(railRow("Estoque")).toHaveTextContent("0 de 1");
  });
});

describe("HandoverForm — ações do rascunho", () => {
  it("entregar é a pílula de 56px do protótipo", () => {
    renderForm();
    expect(
      region("rail").getByRole("button", { name: "Entregar turno" }),
    ).toHaveClass(
      "h-14",
      "rounded-full",
      "font-heading",
      "font-bold",
      "text-[17px]",
    );
  });
});

describe("HandoverForm", () => {
  beforeEach(() => {
    for (const mock of Object.values(mocks)) mock.mockReset();
    mocks.save.mockResolvedValue(savedOk());
    mocks.deliver.mockResolvedValue(ok({ id: "h1", deliveredAt: new Date() }));
  });

  it("nunca começa em branco: números em 0, textos vazios e 'Nada salvo ainda.'", () => {
    renderForm();

    expect(
      screen.getByRole("textbox", { name: "Quantidade de Rede de proteção" }),
    ).toHaveValue("0");
    expect(
      screen.getByRole("textbox", { name: "Quantidade de Fita adesiva" }),
    ).toHaveValue("0");
    expect(screen.getByLabelText("Ocorrências do turno")).toHaveValue("");
    expect(region("rail").getByText("Nada salvo ainda.")).toBeInTheDocument();
    expect(mocks.save).not.toHaveBeenCalled();
  });

  describe("requestsSection", () => {
    const SECTION = <section aria-label="Seção de teste">Abertas aqui</section>;

    it("repassa a seção para depois do cartão do setor e antes dos itens", () => {
      renderForm(STATE, { requestsSection: SECTION });

      const section = screen.getByText("Abertas aqui");
      const controls = screen.getByRole("heading", { name: "Controles" });
      const occurrences = screen.getByLabelText("Ocorrências do turno");
      expect(
        section.compareDocumentPosition(controls) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
      expect(
        section.compareDocumentPosition(occurrences) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });

    it("sem a prop, nenhuma seção extra aparece", () => {
      renderForm();

      expect(screen.queryByText("Abertas aqui")).not.toBeInTheDocument();
    });

    it("a seção não impede salvar nem entregar", async () => {
      renderForm(STATE, { requestsSection: SECTION });

      await userEvent.click(deliverButton());

      await waitFor(() => expect(mocks.deliver).toHaveBeenCalledTimes(1));
    });
  });

  it("mostra o último salvamento de um rascunho que já existe", () => {
    renderForm({
      ...STATE,
      handoverId: "h1",
      status: "draft",
      saved: {
        at: spDate("2026-11-20", "09:10"),
        byName: "Bia Teste",
        byId: "u-bia",
      },
    });

    expect(
      screen.getByText("Último salvamento às 09:10 por Bia Teste"),
    ).toBeInTheDocument();
  });

  it("começa com os valores do rascunho salvo", () => {
    renderForm({
      ...STATE,
      occurrencesText: "Rede rasgada no box 4.",
      controls: [{ ...REDE, quantity: 7, note: "box 4" }],
    });

    expect(
      screen.getByRole("textbox", { name: "Quantidade de Rede de proteção" }),
    ).toHaveValue("7");
    expect(
      screen.getByRole("button", {
        name: "Editar observação de Rede de proteção",
      }),
    ).toHaveTextContent("box 4");
    expect(screen.getByLabelText("Ocorrências do turno")).toHaveValue(
      "Rede rasgada no box 4.",
    );
  });

  it("+ salva na hora e mostra 'Salvo às HH:mm'", async () => {
    renderForm();

    await userEvent.click(
      screen.getByRole("button", { name: "Aumentar Rede de proteção" }),
    );

    await waitFor(() =>
      expect(mocks.save).toHaveBeenCalledWith({
        sectorId: SECTOR_ID,
        shiftId: MANHA,
        operationalDate: "2026-11-20",
        field: "quantity",
        itemId: REDE_ID,
        value: 1,
      }),
    );
    expect(
      await region("rail").findByText("Salvo às 10:00"),
    ).toBeInTheDocument();
  });

  it("texto digitado salva sozinho depois do debounce, uma vez só", async () => {
    renderForm();

    // Um único evento de change: digitar letra por letra numa máquina lenta
    // pode estourar os 800 ms entre teclas e salvar antes da hora.
    fireEvent.change(screen.getByLabelText("Ocorrências do turno"), {
      target: { value: "Aviso" },
    });
    expect(mocks.save).not.toHaveBeenCalled();

    await waitFor(() => expect(mocks.save).toHaveBeenCalledTimes(1), {
      timeout: 3000,
    });
    expect(mocks.save).toHaveBeenCalledWith(
      expect.objectContaining({ field: "occurrences", value: "Aviso" }),
    );
  });

  it("'Entregar turno' salva o pendente ANTES de entregar", async () => {
    const order: string[] = [];
    let finishSave: (result: AdminResult<SavedField>) => void = () => {};
    mocks.save.mockImplementation(() => {
      order.push("save");
      return new Promise((resolve) => {
        finishSave = resolve;
      });
    });
    mocks.deliver.mockImplementation(async () => {
      order.push("deliver");
      return ok({ id: "h1", deliveredAt: new Date() });
    });
    renderForm();

    // Um único change: com o debounce real, digitar letra por letra pode
    // disparar um salvamento intermediário e o teste depende da velocidade.
    fireEvent.change(screen.getByLabelText("Ocorrências do turno"), {
      target: { value: "Aviso" },
    });
    await userEvent.click(deliverButton());

    await waitFor(() => expect(order).toEqual(["save"]));
    expect(mocks.deliver).not.toHaveBeenCalled();

    finishSave(savedOk());
    await waitFor(() => expect(order).toEqual(["save", "deliver"]));
  });

  it("entrega com sucesso: toast e navegação para o resumo", async () => {
    renderForm();

    await userEvent.click(deliverButton());

    await waitFor(() =>
      expect(mocks.push).toHaveBeenCalledWith("/passagens/h1"),
    );
    expect(mocks.deliver).toHaveBeenCalledWith({
      sectorId: SECTOR_ID,
      shiftId: MANHA,
      operationalDate: "2026-11-20",
    });
    expect(mocks.toastSuccess).toHaveBeenCalledWith("Turno entregue.");
    // Depois de entregar o botão fica travado até a navegação terminar.
    expect(
      region("rail").getByRole("button", { name: "Entregando…" }),
    ).toBeDisabled();
  });

  it("entregar com tudo zerado e sem texto é permitido (nada bloqueia)", async () => {
    renderForm();

    await userEvent.click(deliverButton());

    await waitFor(() => expect(mocks.deliver).toHaveBeenCalledTimes(1));
  });

  it("falha ao salvar bloqueia a entrega e mostra o texto de aviso", async () => {
    mocks.save.mockResolvedValue(fail("INTERNAL", "Sem rede."));
    renderForm();

    await userEvent.click(
      screen.getByRole("button", { name: "Aumentar Rede de proteção" }),
    );
    await userEvent.click(deliverButton());

    expect(
      await region("rail").findByText(UNSAVED_DELIVER_MESSAGE),
    ).toBeInTheDocument();
    expect(UNSAVED_DELIVER_MESSAGE).toBe(
      "Há alterações sem salvar. Toque em “Tentar de novo” e entregue de novo.",
    );
    expect(mocks.deliver).not.toHaveBeenCalled();
    expect(mocks.push).not.toHaveBeenCalled();
    expect(region("rail").getByText("Não salvo.")).toBeInTheDocument();
    // O digitado fica.
    expect(
      screen.getByRole("textbox", { name: "Quantidade de Rede de proteção" }),
    ).toHaveValue("1");
  });

  it("'Tentar de novo' reenvia e depois dá para entregar", async () => {
    mocks.save.mockResolvedValueOnce(fail("INTERNAL", "Sem rede."));
    renderForm();

    await userEvent.click(
      screen.getByRole("button", { name: "Aumentar Rede de proteção" }),
    );
    await userEvent.click(
      await screen.findByRole("button", { name: "Tentar de novo" }),
    );

    expect(
      await region("rail").findByText("Salvo às 10:00"),
    ).toBeInTheDocument();
    expect(mocks.save).toHaveBeenCalledTimes(2);

    await userEvent.click(deliverButton());
    await waitFor(() => expect(mocks.deliver).toHaveBeenCalledTimes(1));
  });

  it("segunda entrega: a mensagem do servidor aparece no formulário, sem perder o digitado", async () => {
    mocks.deliver.mockResolvedValue(
      fail(
        "ALREADY_DELIVERED",
        "Esta passagem já foi entregue por Bia Teste às 14:05.",
      ),
    );
    renderForm();

    await userEvent.type(
      screen.getByLabelText("Ocorrências do turno"),
      "Aviso",
    );
    await userEvent.click(deliverButton());

    expect(
      await region("rail").findByText(
        "Esta passagem já foi entregue por Bia Teste às 14:05.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Ocorrências do turno")).toHaveValue("Aviso");
    expect(mocks.push).not.toHaveBeenCalled();
    expect(mocks.toastError).not.toHaveBeenCalled();
  });

  it("enquanto entrega, o botão fica desabilitado como 'Entregando…'", async () => {
    let finish: (
      result: AdminResult<{ id: string; deliveredAt: Date }>,
    ) => void = () => {};
    mocks.deliver.mockImplementation(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        }),
    );
    renderForm();

    await userEvent.click(deliverButton());

    expect(
      await region("rail").findByRole("button", { name: "Entregando…" }),
    ).toBeDisabled();
    finish(ok({ id: "h1", deliveredAt: new Date() }));
    await waitFor(() => expect(mocks.push).toHaveBeenCalled());
  });

  it("mostra a ajuda de que dá para corrigir até alguém confirmar", () => {
    renderForm();

    expect(
      screen.getByText(
        "Você ainda pode corrigir até alguém confirmar o recebimento.",
      ),
    ).toBeInTheDocument();
  });

  it("trocar de turno salva o pendente e navega com turno, data e setor", async () => {
    renderForm(STATE, { sectorParam: SECTOR_ID });

    await userEvent.click(
      screen.getByRole("button", { name: "Aumentar Rede de proteção" }),
    );
    await userEvent.click(screen.getByRole("combobox", { name: "Turno" }));
    await userEvent.click(
      await screen.findByRole("option", { name: /Turno Tarde/ }),
    );

    await waitFor(() =>
      expect(mocks.push).toHaveBeenCalledWith(
        `/passagens/nova?turno=${TARDE}&data=2026-11-20&setor=${SECTOR_ID}`,
      ),
    );
    expect(mocks.save).toHaveBeenCalledTimes(1);
  });

  it("trocar de turno com falha de salvamento não navega e avisa", async () => {
    mocks.save.mockResolvedValue(fail("INTERNAL", "Sem rede."));
    renderForm();

    await userEvent.click(
      screen.getByRole("button", { name: "Aumentar Rede de proteção" }),
    );
    await userEvent.click(screen.getByRole("combobox", { name: "Turno" }));
    await userEvent.click(
      await screen.findByRole("option", { name: /Turno Tarde/ }),
    );

    await waitFor(() =>
      expect(mocks.toastError).toHaveBeenCalledWith(
        "Não foi possível salvar. Tente de novo antes de trocar de turno.",
      ),
    );
    expect(mocks.push).not.toHaveBeenCalled();
  });

  describe("passagem entregue (mode edit)", () => {
    const EDIT = {
      ...STATE,
      handoverId: "h1",
      status: "delivered" as const,
      mode: "edit" as const,
    };

    it("sem cabeçalho de troca nem botão de entregar; com link para o resumo", () => {
      renderForm(EDIT);

      expect(screen.queryByLabelText("Turno")).not.toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Entregar turno" }),
      ).not.toBeInTheDocument();
      expect(
        region("rail").getByRole("button", { name: "Ver resumo" }),
      ).toBeInTheDocument();
    });

    it("'Ver resumo' espera o salvamento terminar e só então navega", async () => {
      let finish: (value: ReturnType<typeof savedOk>) => void = () => {};
      mocks.save.mockImplementation(
        () =>
          new Promise((resolve) => {
            finish = resolve;
          }),
      );
      renderForm(EDIT);
      await userEvent.click(
        screen.getByRole("button", { name: "Aumentar Fita adesiva" }),
      );
      await waitFor(() => expect(mocks.save).toHaveBeenCalledTimes(1));

      await userEvent.click(
        region("rail").getByRole("button", { name: "Ver resumo" }),
      );
      expect(mocks.push).not.toHaveBeenCalled();

      finish(savedOk());
      await waitFor(() =>
        expect(mocks.push).toHaveBeenCalledWith("/passagens/h1"),
      );
    });

    it("'Ver resumo' com falha de salvamento fica na tela e avisa", async () => {
      mocks.save.mockResolvedValue(fail("INTERNAL", "Sem rede."));
      renderForm(EDIT);
      await userEvent.click(
        screen.getByRole("button", { name: "Aumentar Fita adesiva" }),
      );

      await userEvent.click(
        region("rail").getByRole("button", { name: "Ver resumo" }),
      );

      expect(
        await region("rail").findByText(UNSAVED_SUMMARY_MESSAGE),
      ).toBeVisible();
      expect(screen.queryByText(UNSAVED_DELIVER_MESSAGE)).toBeNull();
      expect(mocks.push).not.toHaveBeenCalled();
    });

    it("'Ver resumo' sem nada pendente navega direto", async () => {
      renderForm(EDIT);

      await userEvent.click(
        region("rail").getByRole("button", { name: "Ver resumo" }),
      );

      await waitFor(() =>
        expect(mocks.push).toHaveBeenCalledWith("/passagens/h1"),
      );
    });

    it("continua salvando sozinho", async () => {
      renderForm(EDIT);

      await userEvent.click(
        screen.getByRole("button", { name: "Aumentar Fita adesiva" }),
      );

      await waitFor(() =>
        expect(mocks.save).toHaveBeenCalledWith(
          expect.objectContaining({ field: "quantity", itemId: FITA_ID }),
        ),
      );
    });
  });

  describe("troca de data pendente", () => {
    it("com a data alterada e sem blur, 'Entregar turno' fica travado e não entrega o dia antigo", () => {
      renderForm();

      fireEvent.change(screen.getByLabelText("Data"), {
        target: { value: "2026-11-19" },
      });

      expect(deliverButton()).toBeDisabled();
      fireEvent.click(deliverButton());
      expect(mocks.deliver).not.toHaveBeenCalled();
    });

    it("com a data alterada, os campos ficam travados e nada é salvo no dia antigo", async () => {
      renderForm();

      fireEvent.change(screen.getByLabelText("Data"), {
        target: { value: "2026-11-19" },
      });

      expect(screen.getByLabelText("Ocorrências do turno")).toBeDisabled();
      await userEvent.type(
        screen.getByLabelText("Ocorrências do turno"),
        "Chuva",
      );
      expect(mocks.save).not.toHaveBeenCalled();
    });
  });
});

describe("HandoverForm — observação do item (PD-E6)", () => {
  const addNote = () =>
    screen.getByRole("button", {
      name: "Adicionar observação em Rede de proteção",
    });
  const noteField = () =>
    screen.getByLabelText("Observação de Rede de proteção");
  const unload = () => {
    const event = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(event);
    return event.defaultPrevented;
  };

  beforeEach(() => {
    for (const mock of Object.values(mocks)) mock.mockReset();
    mocks.save.mockResolvedValue(savedOk());
    mocks.deliver.mockResolvedValue(ok({ id: "h1", deliveredAt: new Date() }));
    mocks.showUndoToast.mockReturnValue("undo-1");
  });

  it("Enter grava a observação (sem espaços nas pontas) uma vez, e o bloco salvo aparece", async () => {
    const user = userEvent.setup();
    renderForm();

    await user.click(addNote());
    await user.type(noteField(), "  box 4  ");
    // Digitar não salva nada: o rascunho é local.
    expect(mocks.save).not.toHaveBeenCalled();
    await user.keyboard("{Enter}");

    await waitFor(() =>
      expect(mocks.save).toHaveBeenCalledWith(
        expect.objectContaining({
          field: "note",
          itemId: REDE_ID,
          value: "box 4",
        }),
      ),
    );
    expect(mocks.save).toHaveBeenCalledTimes(1);
    expect(
      screen.getByRole("button", {
        name: "Editar observação de Rede de proteção",
      }),
    ).toHaveTextContent("box 4");
  });

  it("tocar no X depois de digitar não grava nada (PT-02), nem depois do debounce", async () => {
    const user = userEvent.setup();
    renderForm();

    await user.click(addNote());
    await user.type(noteField(), "texto que não pode sobrar");
    await user.click(
      screen.getByRole("button", {
        name: "Cancelar observação de Rede de proteção",
      }),
    );
    // O debounce do autosave é de 800 ms: se algo tivesse sido agendado, já teria saído.
    await new Promise((resolve) => setTimeout(resolve, 900));

    expect(mocks.save).not.toHaveBeenCalled();
    expect(addNote()).toBeInTheDocument();
  });

  it("'Entregar turno' com a observação ainda aberta grava o texto ANTES de entregar", async () => {
    const order: string[] = [];
    mocks.save.mockImplementation(async () => {
      order.push("save");
      return savedOk();
    });
    mocks.deliver.mockImplementation(async () => {
      order.push("deliver");
      return ok({ id: "h1", deliveredAt: new Date() });
    });
    const user = userEvent.setup();
    renderForm();

    await user.click(addNote());
    await user.type(noteField(), "abc");
    // `fireEvent` não move o foco: prova o caminho do `deliver()`, e não o do blur.
    fireEvent.click(deliverButton());

    await waitFor(() => expect(order).toEqual(["save", "deliver"]));
    expect(mocks.save).toHaveBeenCalledWith(
      expect.objectContaining({ field: "note", itemId: REDE_ID, value: "abc" }),
    );
  });

  it("'Ver resumo' (passagem entregue) com a observação aberta grava antes de abrir o resumo", async () => {
    const order: string[] = [];
    mocks.save.mockImplementation(async () => {
      order.push("save");
      return savedOk();
    });
    mocks.push.mockImplementation(() => {
      order.push("push");
    });
    const user = userEvent.setup();
    renderForm({
      ...STATE,
      handoverId: "h1",
      status: "delivered",
      mode: "edit",
    });

    await user.click(addNote());
    await user.type(noteField(), "abc");
    fireEvent.click(region("rail").getByRole("button", { name: "Ver resumo" }));

    await waitFor(() =>
      expect(mocks.push).toHaveBeenCalledWith("/passagens/h1"),
    );
    expect(order).toEqual(["save", "push"]);
  });

  it("trocar de turno com a observação aberta grava antes de navegar", async () => {
    const order: string[] = [];
    mocks.save.mockImplementation(async () => {
      order.push("save");
      return savedOk();
    });
    mocks.push.mockImplementation(() => {
      order.push("push");
    });
    const user = userEvent.setup();
    renderForm();

    await user.click(addNote());
    await user.type(noteField(), "abc");
    await user.click(screen.getByRole("combobox", { name: "Turno" }));
    await user.click(
      await screen.findByRole("option", { name: /Turno Tarde/ }),
    );

    await waitFor(() => expect(mocks.push).toHaveBeenCalled());
    expect(order).toEqual(["save", "push"]);
  });

  it("excluir grava vazio, mostra o toast com 'Desfazer' e o 'Desfazer' regrava o texto", async () => {
    const user = userEvent.setup();
    renderForm({ ...STATE, controls: [{ ...REDE, note: "box 4" }] });

    await user.click(
      screen.getByRole("button", {
        name: "Excluir observação de Rede de proteção",
      }),
    );

    await waitFor(() =>
      expect(mocks.save).toHaveBeenCalledWith(
        expect.objectContaining({ field: "note", itemId: REDE_ID, value: "" }),
      ),
    );
    expect(mocks.showUndoToast).toHaveBeenCalledTimes(1);
    const options = mocks.showUndoToast.mock.calls[0]?.[0] as {
      message: string;
      onUndo: () => void;
    };
    expect(options.message).toBe("Observação excluída.");
    expect(addNote()).toBeInTheDocument();

    act(() => options.onUndo());

    await waitFor(() =>
      expect(mocks.save).toHaveBeenLastCalledWith(
        expect.objectContaining({
          field: "note",
          itemId: REDE_ID,
          value: "box 4",
        }),
      ),
    );
    expect(
      screen.getByRole("button", {
        name: "Editar observação de Rede de proteção",
      }),
    ).toHaveTextContent("box 4");
  });

  it("excluir duas observações e desmontar fecha os dois 'Desfazer'", async () => {
    const user = userEvent.setup();
    mocks.showUndoToast
      .mockReturnValueOnce("undo-a")
      .mockReturnValueOnce("undo-b");
    const view = renderForm({
      ...STATE,
      controls: [{ ...REDE, note: "box 4" }],
      stock: [{ ...STATE.stock[0], note: "pedir mais" }],
    });

    await user.click(
      screen.getByRole("button", {
        name: "Excluir observação de Rede de proteção",
      }),
    );
    await user.click(
      screen.getByRole("button", {
        name: "Excluir observação de Fita adesiva",
      }),
    );
    expect(mocks.showUndoToast).toHaveBeenCalledTimes(2);
    expect(mocks.dismissUndoToast).not.toHaveBeenCalled();

    view.unmount();
    expect(mocks.dismissUndoToast).toHaveBeenCalledWith("undo-a");
    expect(mocks.dismissUndoToast).toHaveBeenCalledWith("undo-b");
  });

  it("o 'Desfazer' depois que o formulário saiu da tela não grava nada, e o toast fecha com ele", async () => {
    const user = userEvent.setup();
    const view = render(
      <TooltipProvider>
        <HandoverForm
          state={{ ...STATE, controls: [{ ...REDE, note: "box 4" }] }}
          sectorColor="lilac"
          shifts={SHIFTS}
          today="2026-11-20"
          minDate="2026-10-20"
          sectorParam={null}
          canManageCatalog={false}
        />
      </TooltipProvider>,
    );

    await user.click(
      screen.getByRole("button", {
        name: "Excluir observação de Rede de proteção",
      }),
    );
    await waitFor(() => expect(mocks.save).toHaveBeenCalledTimes(1));
    const options = mocks.showUndoToast.mock.calls[0]?.[0] as {
      onUndo: () => void;
    };
    expect(mocks.dismissUndoToast).not.toHaveBeenCalled();

    view.unmount();
    expect(mocks.dismissUndoToast).toHaveBeenCalledWith("undo-1");
    options.onUndo();
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(mocks.save).toHaveBeenCalledTimes(1);
  });

  it("a observação aberta com texto entra no aviso de saída; vazia ou depois do X, não", async () => {
    const user = userEvent.setup();
    renderForm();
    expect(unload()).toBe(false);

    await user.click(addNote());
    expect(unload()).toBe(false);

    await user.type(noteField(), "abc");
    expect(unload()).toBe(true);

    await user.click(
      screen.getByRole("button", {
        name: "Cancelar observação de Rede de proteção",
      }),
    );
    expect(unload()).toBe(false);
  });

  describe("ao sair da tela com a observação aberta", () => {
    const noteSaves = () =>
      mocks.save.mock.calls.filter(
        ([change]) => (change as { field?: string }).field === "note",
      );

    it("grava o texto digitado (sem espaços nas pontas) ao desmontar", async () => {
      const user = userEvent.setup();
      const view = renderForm();

      await user.click(addNote());
      await user.type(noteField(), "  box 4  ");
      expect(mocks.save).not.toHaveBeenCalled();
      view.unmount();

      await waitFor(() =>
        expect(mocks.save).toHaveBeenCalledWith(
          expect.objectContaining({
            field: "note",
            itemId: REDE_ID,
            value: "box 4",
          }),
        ),
      );
      expect(noteSaves()).toHaveLength(1);
    });

    it("só espaços não grava nada ao desmontar", async () => {
      const user = userEvent.setup();
      const view = renderForm();

      await user.click(addNote());
      await user.type(noteField(), "   ");
      view.unmount();
      await new Promise((resolve) => setTimeout(resolve, 50));

      expect(noteSaves()).toHaveLength(0);
    });

    it("observação salva aberta e apagada não vira exclusão ao desmontar", async () => {
      const user = userEvent.setup();
      const view = renderForm({
        ...STATE,
        controls: [{ ...REDE, note: "box 4" }],
      });

      await user.click(
        screen.getByRole("button", {
          name: "Editar observação de Rede de proteção",
        }),
      );
      await user.clear(noteField());
      view.unmount();
      await new Promise((resolve) => setTimeout(resolve, 50));

      expect(noteSaves()).toHaveLength(0);
    });

    it("observação salva aberta e sem mudança não grava ao desmontar", async () => {
      const user = userEvent.setup();
      const view = renderForm({
        ...STATE,
        controls: [{ ...REDE, note: "box 4" }],
      });

      await user.click(
        screen.getByRole("button", {
          name: "Editar observação de Rede de proteção",
        }),
      );
      view.unmount();
      await new Promise((resolve) => setTimeout(resolve, 50));

      expect(noteSaves()).toHaveLength(0);
    });

    it("confirmada com Enter e depois desmontada grava uma vez só", async () => {
      const user = userEvent.setup();
      const view = renderForm();

      await user.click(addNote());
      await user.type(noteField(), "abc{Enter}");
      await waitFor(() => expect(noteSaves()).toHaveLength(1));
      view.unmount();
      await new Promise((resolve) => setTimeout(resolve, 50));

      expect(noteSaves()).toHaveLength(1);
    });
  });
});
