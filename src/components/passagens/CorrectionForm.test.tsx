import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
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
}));

type CorrectionState = HandoverFormState & { mode: "correction" };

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
  const { container } = render(
    <TooltipProvider>
      <CorrectionForm state={state} />
    </TooltipProvider>,
  );
  return { user, container };
}

const reasonField = () =>
  screen.getByRole("textbox", { name: "Motivo da correção" });
const occurrencesField = () =>
  screen.getByRole("textbox", { name: "Ocorrências do turno" });
const nextShiftField = () =>
  screen.getByRole("textbox", { name: "Fica para o próximo turno" });
const quantityField = (name: string) =>
  screen.getByRole("textbox", { name: `Quantidade de ${name}` });
const submit = () =>
  screen.getByRole("button", { name: /^Registrar correção$|^Registrando…$/ });

describe("CorrectionForm — visual do handoff", () => {
  it("o motivo é um card e os botões são 52/48px", () => {
    setup();
    expect(
      screen.getByText("Motivo da correção").closest("section"),
    ).toHaveClass("rounded-[32px]", "bg-card");
    expect(
      screen.getByRole("button", { name: "Registrar correção" }),
    ).toHaveClass("h-[52px]", "rounded-full", "font-heading", "font-bold");
    expect(screen.getByRole("link", { name: "Cancelar" })).toHaveClass(
      "h-12",
      "rounded-full",
      "bg-accent",
    );
  });
});

describe("CorrectionForm — campos", () => {
  it("o motivo tem 16px em todos os breakpoints", () => {
    setup();
    expect(reasonField()).toHaveClass("text-base", "md:text-base");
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
    expect(screen.getByRole("link", { name: "Cancelar" })).toHaveAttribute(
      "href",
      `/passagens/${HANDOVER_ID}`,
    );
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

  it("a observação do item entra na correção", async () => {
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

  it("enquanto registra: 'Registrando…' desabilitado e um envio só", async () => {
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
    expect(screen.getByRole("link", { name: "Cancelar" })).toHaveAttribute(
      "href",
      "/passagens",
    );
  });
});

describe("CorrectionForm — Cancelar", () => {
  beforeEach(() => {
    for (const mock of Object.values(mocks)) mock.mockReset();
  });

  const cancelLink = () => screen.getByRole("link", { name: "Cancelar" });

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
});

describe("CorrectionForm — observação do item (PD-E6)", () => {
  beforeEach(() => {
    for (const mock of Object.values(mocks)) mock.mockReset();
    mocks.correctHandoverAction.mockResolvedValue(ok({ changes: 1 }));
  });

  const addNote = () =>
    screen.getByRole("button", {
      name: "Adicionar observação em Rede de proteção",
    });
  const noteField = () =>
    screen.getByRole("textbox", { name: "Observação de Rede de proteção" });

  it("Enter confirma a observação e ela entra no payload sem espaços nas pontas", async () => {
    const { user } = setup();

    await user.click(addNote());
    await user.type(noteField(), "  Rasgada  {Enter}");
    expect(
      screen.getByRole("button", {
        name: "Editar observação de Rede de proteção",
      }),
    ).toHaveTextContent("Rasgada");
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

  it("tocar no X depois de digitar descarta: a observação segue como estava", async () => {
    const { user } = setup();

    await user.click(addNote());
    await user.type(noteField(), "descartado");
    await user.click(
      screen.getByRole("button", {
        name: "Cancelar observação de Rede de proteção",
      }),
    );
    await user.type(reasonField(), "Contagem errada");
    await user.click(submit());

    await waitFor(() => expect(mocks.correctHandoverAction).toHaveBeenCalled());
    expect(mocks.correctHandoverAction.mock.calls[0]?.[0]).toMatchObject({
      items: [
        { itemId: NETS_ID, quantity: 2, note: "" },
        { itemId: TAPE_ID, quantity: 10, note: "Pedir mais" },
      ],
    });
  });

  it("registrar com o campo ainda aberto confirma o texto, mesmo sem o foco sair dele", async () => {
    const { user, container } = setup();

    await user.type(reasonField(), "Faltou anotar");
    await user.click(addNote());
    await user.type(noteField(), "Rasgada");
    const form = container.querySelector("form");
    if (!form) throw new Error("form ausente");
    // `fireEvent.submit` não move o foco: prova o `confirmAll` do envio, e não o blur.
    fireEvent.submit(form);

    await waitFor(() => expect(mocks.correctHandoverAction).toHaveBeenCalled());
    expect(mocks.correctHandoverAction.mock.calls[0]?.[0]).toMatchObject({
      items: [
        { itemId: NETS_ID, quantity: 2, note: "Rasgada" },
        { itemId: TAPE_ID, quantity: 10, note: "Pedir mais" },
      ],
    });
  });

  it("excluir mostra o toast com 'Desfazer'; o payload leva a observação vazia e o 'Desfazer' a traz de volta", async () => {
    const { user } = setup();

    await user.click(
      screen.getByRole("button", {
        name: "Excluir observação de Fita adesiva",
      }),
    );

    expect(mocks.showUndoToast).toHaveBeenCalledTimes(1);
    const options = mocks.showUndoToast.mock.calls[0]?.[0] as {
      message: string;
      onUndo: () => void;
    };
    expect(options.message).toBe("Observação excluída.");
    expect(
      screen.getByRole("button", {
        name: "Adicionar observação em Fita adesiva",
      }),
    ).toBeInTheDocument();

    await user.type(reasonField(), "Observação errada");
    await user.click(submit());
    await waitFor(() => expect(mocks.correctHandoverAction).toHaveBeenCalled());
    expect(mocks.correctHandoverAction.mock.calls[0]?.[0]).toMatchObject({
      items: [
        { itemId: NETS_ID, quantity: 2, note: "" },
        { itemId: TAPE_ID, quantity: 10, note: "" },
      ],
    });
  });

  it("o 'Desfazer' devolve o texto que foi excluído", async () => {
    const { user } = setup();

    await user.click(
      screen.getByRole("button", {
        name: "Excluir observação de Fita adesiva",
      }),
    );
    const options = mocks.showUndoToast.mock.calls[0]?.[0] as {
      onUndo: () => void;
    };
    act(() => options.onUndo());

    expect(
      screen.getByRole("button", { name: "Editar observação de Fita adesiva" }),
    ).toHaveTextContent("Pedir mais");
  });

  it("com texto digitado na observação, o Cancelar pede confirmação (nada se perde em silêncio)", async () => {
    const { user } = setup();

    await user.click(addNote());
    await user.type(noteField(), "abc");
    fireEvent.click(screen.getByRole("link", { name: "Cancelar" }));

    expect(
      await screen.findByRole("dialog", { name: "Descartar a correção?" }),
    ).toBeInTheDocument();
  });
});
