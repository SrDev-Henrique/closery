import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { fail, ok } from "@/features/admin/result";
import { SECTOR_COLOR_LABELS } from "@/features/sectors/colors";

import {
  destinationOf,
  directRun,
  itemOf,
  shiftOf,
  snapshotOf,
} from "../../../test/onboardingWorld";
import { pickOption } from "../../../test/pickOption";
import {
  EditDialog,
  type EntryTarget,
  SetupConfirmDialog,
} from "./SetupDialogs";
import { REQUIRED_MESSAGES, shiftNameTakenMessage } from "./stepCopy";

const mocks = vi.hoisted(() => ({
  updateSectorAction: vi.fn(),
  updateShiftAction: vi.fn(),
  updateItemAction: vi.fn(),
  updateDestinationAction: vi.fn(),
}));
vi.mock("@/features/onboarding/actions", () => ({
  updateSectorAction: mocks.updateSectorAction,
  updateShiftAction: mocks.updateShiftAction,
  updateItemAction: mocks.updateItemAction,
  updateDestinationAction: mocks.updateDestinationAction,
}));

beforeEach(() => {
  vi.resetAllMocks();
  mocks.updateSectorAction.mockResolvedValue(ok());
  mocks.updateShiftAction.mockResolvedValue(ok());
  mocks.updateItemAction.mockResolvedValue(ok());
  mocks.updateDestinationAction.mockResolvedValue(ok());
});

function Harness({
  onConfirm,
  onOpenChange,
}: {
  onConfirm: () => Promise<string | null>;
  onOpenChange?: (open: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Abrir
      </button>
      <SetupConfirmDialog
        open={open}
        onOpenChange={(next) => {
          onOpenChange?.(next);
          setOpen(next);
        }}
        title="Excluir Doca?"
        description="Nada foi usado ainda."
        confirmLabel="Excluir setor"
        tone="danger"
        onConfirm={onConfirm}
      />
    </>
  );
}

async function openConfirm() {
  await userEvent.click(screen.getByRole("button", { name: "Abrir" }));
  return screen.findByRole("alertdialog", { name: "Excluir Doca?" });
}

describe("SetupConfirmDialog", () => {
  it("fechado não aparece; aberto é um alertdialog com título, descrição e as duas saídas", async () => {
    render(<Harness onConfirm={vi.fn()} />);
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();

    const dialog = await openConfirm();

    expect(dialog).toHaveAccessibleDescription("Nada foi usado ainda.");
    expect(screen.getByRole("button", { name: "Voltar" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Excluir setor" })).toBeEnabled();
  });

  it("'Voltar' fecha sem chamar a ação", async () => {
    const onConfirm = vi.fn();
    render(<Harness onConfirm={onConfirm} />);
    await openConfirm();

    await userEvent.click(screen.getByRole("button", { name: "Voltar" }));

    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument(),
    );
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("Esc também fecha sem chamar a ação", async () => {
    const onConfirm = vi.fn();
    render(<Harness onConfirm={onConfirm} />);
    await openConfirm();

    await userEvent.keyboard("{Escape}");

    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument(),
    );
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("sucesso (null) chama a ação uma vez e fecha", async () => {
    const onConfirm = vi.fn().mockResolvedValue(null);
    render(<Harness onConfirm={onConfirm} />);
    await openConfirm();

    await userEvent.click(
      screen.getByRole("button", { name: "Excluir setor" }),
    );

    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument(),
    );
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("recusa (mensagem) fica dentro do modal, que não fecha, e o botão volta a valer", async () => {
    const onConfirm = vi
      .fn()
      .mockResolvedValue("Este setor ainda tem pessoas vinculadas.");
    render(<Harness onConfirm={onConfirm} />);
    const dialog = await openConfirm();

    await userEvent.click(
      screen.getByRole("button", { name: "Excluir setor" }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Este setor ainda tem pessoas vinculadas.",
    );
    expect(dialog).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Excluir setor" })).toBeEnabled();
  });

  it("reabrir depois de uma recusa começa sem a mensagem antiga", async () => {
    const onConfirm = vi.fn().mockResolvedValue("Falhou.");
    render(<Harness onConfirm={onConfirm} />);
    await openConfirm();
    await userEvent.click(
      screen.getByRole("button", { name: "Excluir setor" }),
    );
    await screen.findByRole("alert");
    await userEvent.click(screen.getByRole("button", { name: "Voltar" }));
    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument(),
    );

    await openConfirm();

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("enquanto a ação roda os dois botões ficam desativados, Esc não fecha e um segundo clique não repete", async () => {
    let finish: (message: string | null) => void = () => {};
    const onConfirm = vi.fn().mockReturnValue(
      new Promise<string | null>((resolve) => {
        finish = resolve;
      }),
    );
    render(<Harness onConfirm={onConfirm} />);
    const dialog = await openConfirm();

    await userEvent.click(
      screen.getByRole("button", { name: "Excluir setor" }),
    );
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Voltar" })).toBeDisabled(),
    );
    expect(
      screen.getByRole("button", { name: "Excluir setor" }),
    ).toBeDisabled();

    await userEvent.keyboard("{Escape}");
    expect(dialog).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "Excluir setor" }),
    );
    expect(onConfirm).toHaveBeenCalledTimes(1);

    finish(null);
    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument(),
    );
  });
});

const DOCA = snapshotOf({
  sectors: [{ id: "s1", name: "Doca", color: "lilac" }],
  shifts: [
    shiftOf("s1"),
    shiftOf("s1", {
      id: "s1-turno-2",
      name: "Turno 2",
      startsAt: "14:00",
      endsAt: "22:00",
      sortOrder: 2,
    }),
  ],
  items: [itemOf("s1")],
});
const SECTOR = DOCA.sectors[0] ?? {
  id: "s1",
  name: "Doca",
  color: "lilac" as const,
  shiftCount: 2,
  itemCount: 1,
};

function renderEdit(target: EntryTarget | null) {
  const onClose = vi.fn();
  const view = render(
    <EditDialog
      open={target !== null}
      target={target}
      onClose={onClose}
      run={directRun}
      shifts={DOCA.shifts}
    />,
  );
  return {
    onClose,
    rerenderWith: (next: EntryTarget | null) =>
      view.rerender(
        <EditDialog
          open={next !== null}
          target={next}
          onClose={onClose}
          run={directRun}
          shifts={DOCA.shifts}
        />,
      ),
  };
}

const save = () => screen.getByRole("button", { name: "Salvar alterações" });

describe("EditDialog: setor", () => {
  const target: EntryTarget = { kind: "sector", sector: SECTOR };

  it("abre com o nome e a cor do setor já preenchidos", async () => {
    renderEdit(target);

    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    expect(screen.getByLabelText("Nome do setor")).toHaveValue("Doca");
    expect(
      screen.getByRole("radio", { name: SECTOR_COLOR_LABELS.lilac }),
    ).toBeChecked();
  });

  it("salvar entrega o id, o novo nome e a cor escolhida, e fecha", async () => {
    const { onClose } = renderEdit(target);
    await screen.findByRole("dialog");

    await userEvent.clear(screen.getByLabelText("Nome do setor"));
    await userEvent.type(screen.getByLabelText("Nome do setor"), "Doca Norte");
    await userEvent.click(
      screen.getByRole("radio", { name: SECTOR_COLOR_LABELS.green }),
    );
    await userEvent.click(save());

    await waitFor(() =>
      expect(mocks.updateSectorAction).toHaveBeenCalledWith({
        id: "s1",
        name: "Doca Norte",
        color: "green",
      }),
    );
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
  });

  it("nome vazio: erro no campo, foco nele, a ação não é chamada e o modal fica", async () => {
    const { onClose } = renderEdit(target);
    await screen.findByRole("dialog");

    await userEvent.clear(screen.getByLabelText("Nome do setor"));
    await userEvent.click(save());

    expect(await screen.findByRole("alert")).toHaveTextContent(
      REQUIRED_MESSAGES.sector,
    );
    expect(screen.getByLabelText("Nome do setor")).toBeInvalid();
    expect(screen.getByLabelText("Nome do setor")).toHaveFocus();
    expect(mocks.updateSectorAction).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("recusa do servidor aparece no campo e o modal não fecha", async () => {
    mocks.updateSectorAction.mockResolvedValue(
      fail("NAME_TAKEN", "Já existe um setor com este nome.", {
        name: "Já existe um setor com este nome.",
      }),
    );
    const { onClose } = renderEdit(target);
    await screen.findByRole("dialog");

    await userEvent.click(save());

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Já existe um setor com este nome.",
    );
    expect(onClose).not.toHaveBeenCalled();
  });

  it("Esc fecha sem salvar", async () => {
    const { onClose } = renderEdit(target);
    await screen.findByRole("dialog");

    await userEvent.keyboard("{Escape}");

    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(mocks.updateSectorAction).not.toHaveBeenCalled();
  });
});

describe("EditDialog: turno", () => {
  const shift = DOCA.shifts[0] ?? shiftOf("s1");
  const target: EntryTarget = { kind: "shift", shift, sector: SECTOR };

  it("abre com nome e horário do turno e salva o que mudou", async () => {
    const { onClose } = renderEdit(target);
    await screen.findByRole("dialog");
    expect(screen.getByLabelText("Nome do turno")).toHaveValue(shift.name);
    expect(screen.getByLabelText("Início")).toHaveValue(shift.startsAt);
    expect(screen.getByLabelText("Fim")).toHaveValue(shift.endsAt);

    fireEvent.change(screen.getByLabelText("Fim"), {
      target: { value: "13:00" },
    });
    await userEvent.click(save());

    await waitFor(() =>
      expect(mocks.updateShiftAction).toHaveBeenCalledWith({
        id: shift.id,
        name: shift.name,
        startsAt: shift.startsAt,
        endsAt: "13:00",
      }),
    );
    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });

  it("início igual ao fim é recusado na tela", async () => {
    renderEdit(target);
    await screen.findByRole("dialog");

    fireEvent.change(screen.getByLabelText("Fim"), {
      target: { value: shift.startsAt },
    });
    await userEvent.click(save());

    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(mocks.updateShiftAction).not.toHaveBeenCalled();
  });

  it("sobrepor o outro turno do setor só avisa (e o próprio turno não conta como sobreposição)", async () => {
    renderEdit(target);
    await screen.findByRole("dialog");
    // Do jeito que está, o turno não se sobrepõe a nada.
    expect(screen.queryByRole("status")).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Fim"), {
      target: { value: "16:00" },
    });

    expect(await screen.findByRole("status")).toHaveTextContent(/Turno 2/);
    await userEvent.click(save());
    await waitFor(() => expect(mocks.updateShiftAction).toHaveBeenCalled());
  });

  it("nome repetido no setor: a mensagem nomeia o setor", async () => {
    mocks.updateShiftAction.mockResolvedValue(fail("NAME_TAKEN", "repetido"));
    renderEdit(target);
    await screen.findByRole("dialog");

    await userEvent.click(save());

    expect(await screen.findByRole("alert")).toHaveTextContent(
      shiftNameTakenMessage("Doca"),
    );
  });
});

describe("EditDialog: item", () => {
  const item = DOCA.items[0] ?? itemOf("s1");

  it("abre com nome, tipo e unidade do item e salva o que mudou", async () => {
    const { onClose } = renderEdit({ kind: "item", item, sector: SECTOR });
    await screen.findByRole("dialog");
    expect(screen.getByLabelText("Nome do item")).toHaveValue(item.name);
    expect(screen.getByRole("radio", { name: "Controle" })).toBeChecked();
    expect(screen.getByLabelText("Unidade")).toHaveTextContent("Unidade");

    await userEvent.click(screen.getByRole("radio", { name: "Estoque" }));
    await pickOption(screen.getByLabelText("Unidade"), "Rolo");
    await userEvent.click(save());

    await waitFor(() =>
      expect(mocks.updateItemAction).toHaveBeenCalledWith({
        id: item.id,
        name: item.name,
        unitChoice: "rolo",
        unitOther: "",
        kind: "stock",
      }),
    );
    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });

  it("item com unidade própria abre em 'Outro' com a unidade no campo ao lado", async () => {
    renderEdit({
      kind: "item",
      item: itemOf("s1", { unit: "maço" }),
      sector: SECTOR,
    });
    await screen.findByRole("dialog");

    expect(screen.getByLabelText("Unidade")).toHaveTextContent("Outro…");
    expect(screen.getByLabelText("Outra unidade")).toHaveValue("maço");

    await userEvent.click(save());
    await waitFor(() =>
      expect(mocks.updateItemAction).toHaveBeenCalledWith(
        expect.objectContaining({ unitChoice: "outro", unitOther: "maço" }),
      ),
    );
  });

  it("nome vazio é recusado na tela", async () => {
    renderEdit({ kind: "item", item, sector: SECTOR });
    await screen.findByRole("dialog");

    await userEvent.clear(screen.getByLabelText("Nome do item"));
    await userEvent.click(save());

    expect(await screen.findByRole("alert")).toHaveTextContent(
      REQUIRED_MESSAGES.item,
    );
    expect(mocks.updateItemAction).not.toHaveBeenCalled();
  });
});

describe("EditDialog: destino e troca de registro", () => {
  it("destino: abre com o nome, salva o que mudou e fecha", async () => {
    const destination = destinationOf();
    const { onClose } = renderEdit({ kind: "destination", destination });
    await screen.findByRole("dialog");
    expect(screen.getByLabelText("Nome do destino")).toHaveValue(
      destination.name,
    );

    await userEvent.clear(screen.getByLabelText("Nome do destino"));
    await userEvent.type(screen.getByLabelText("Nome do destino"), "Oficina");
    await userEvent.click(save());

    await waitFor(() =>
      expect(mocks.updateDestinationAction).toHaveBeenCalledWith({
        id: destination.id,
        name: "Oficina",
      }),
    );
    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });

  it("sem registro em edição o modal não traz formulário", () => {
    renderEdit(null);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("trocar o registro em edição recomeça do que o novo registro tem (nada do anterior fica)", async () => {
    const first = destinationOf();
    const second = destinationOf({ id: "d2", name: "Oficina" });
    const { rerenderWith } = renderEdit({
      kind: "destination",
      destination: first,
    });
    await screen.findByRole("dialog");
    await userEvent.type(screen.getByLabelText("Nome do destino"), " X");

    rerenderWith({ kind: "destination", destination: second });

    await waitFor(() =>
      expect(screen.getByLabelText("Nome do destino")).toHaveValue("Oficina"),
    );
  });
});
