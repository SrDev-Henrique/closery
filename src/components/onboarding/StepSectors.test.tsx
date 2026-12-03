import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { fail, ok } from "@/features/admin/result";
import {
  SECTOR_COLOR_LABELS,
  type SectorColor,
} from "@/features/sectors/colors";

import { directRun, snapshotOf } from "../../../test/onboardingWorld";
import { StepSectors } from "./StepSectors";

const mocks = vi.hoisted(() => ({ createSectorAction: vi.fn() }));
vi.mock("@/features/onboarding/actions", () => ({
  createSectorAction: mocks.createSectorAction,
}));

const SECTORS = snapshotOf({
  sectors: [
    { id: "s1", name: "Doca", color: "lilac" },
    { id: "s2", name: "Pátio", color: "sky" },
  ],
}).sectors;

function setup(
  props: Partial<Parameters<typeof StepSectors>[0]> = {},
  suggestedColor: SectorColor = "peach",
) {
  const onEdit = vi.fn();
  const onDelete = vi.fn();
  render(
    <StepSectors
      sectors={[]}
      suggestedColor={suggestedColor}
      run={directRun}
      onEdit={onEdit}
      onDelete={onDelete}
      {...props}
    />,
  );
  return { onEdit, onDelete };
}

const nameInput = () => screen.getByLabelText("Nome do setor");
const addButton = () => screen.getByRole("button", { name: "Adicionar" });
const colorRadio = (color: SectorColor) =>
  screen.getByRole("radio", { name: SECTOR_COLOR_LABELS[color] });

beforeEach(() => {
  vi.resetAllMocks();
  mocks.createSectorAction.mockResolvedValue(ok({ id: "novo" }));
});

describe("StepSectors: formulário", () => {
  it("a cor já nasce marcada com a sugerida: o formulário nunca fica sem escolha", () => {
    setup({}, "green");

    expect(colorRadio("green")).toBeChecked();
    expect(colorRadio("lilac")).not.toBeChecked();
  });

  it("nome vazio não chega ao servidor: erro no campo, foco nele e a ação não é chamada", async () => {
    setup();

    await userEvent.click(addButton());

    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(nameInput()).toBeInvalid();
    expect(nameInput()).toHaveFocus();
    expect(nameInput()).toHaveAccessibleDescription(
      screen.getByRole("alert").textContent ?? "",
    );
    expect(mocks.createSectorAction).not.toHaveBeenCalled();
  });

  it("só espaços também é nome vazio", async () => {
    setup();

    await userEvent.type(nameInput(), "     ");
    await userEvent.click(addButton());

    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(mocks.createSectorAction).not.toHaveBeenCalled();
  });

  it("digitar de novo tira o erro do campo", async () => {
    setup();
    await userEvent.click(addButton());
    expect(screen.getByRole("alert")).toBeInTheDocument();

    await userEvent.type(nameInput(), "D");

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(nameInput()).not.toBeInvalid();
  });

  it("entrega o nome e a cor sugerida; depois de adicionar, limpa o nome e devolve o foco", async () => {
    setup({}, "peach");

    await userEvent.type(nameInput(), "Doca");
    await userEvent.click(addButton());

    await waitFor(() =>
      expect(mocks.createSectorAction).toHaveBeenCalledWith({
        name: "Doca",
        color: "peach",
      }),
    );
    await waitFor(() => expect(nameInput()).toHaveValue(""));
    expect(nameInput()).toHaveFocus();
  });

  it("a cor escolhida é a que vai; depois de adicionar a próxima sugestão evita a que acabou de entrar", async () => {
    setup({ sectors: SECTORS }, "peach");

    await userEvent.click(colorRadio("pink"));
    await userEvent.type(nameInput(), "Norte");
    await userEvent.click(addButton());

    await waitFor(() =>
      expect(mocks.createSectorAction).toHaveBeenCalledWith({
        name: "Norte",
        color: "pink",
      }),
    );
    await waitFor(() => expect(nameInput()).toHaveValue(""));
    // A marcada volta a ser uma ainda sem uso (nem lilás, nem azul, nem a rosa que acabou de entrar).
    expect(colorRadio("pink")).not.toBeChecked();
    expect(colorRadio("lilac")).not.toBeChecked();
    expect(colorRadio("sky")).not.toBeChecked();
  });

  it("recusa do servidor no nome: a mensagem fica no campo, o texto digitado fica e o foco volta", async () => {
    mocks.createSectorAction.mockResolvedValue(
      fail("NAME_TAKEN", "Já existe um setor com este nome.", {
        name: "Já existe um setor com este nome.",
      }),
    );
    setup();

    await userEvent.type(nameInput(), "Doca");
    await userEvent.click(addButton());

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Já existe um setor com este nome.",
    );
    expect(nameInput()).toHaveValue("Doca");
    expect(nameInput()).toBeInvalid();
    expect(nameInput()).toHaveFocus();
  });

  it("recusa sem campo (servidor fora do ar): mostra a mensagem geral no mesmo lugar", async () => {
    mocks.createSectorAction.mockResolvedValue(
      fail("INTERNAL", "Não foi possível concluir. Tente de novo."),
    );
    setup();

    await userEvent.type(nameInput(), "Doca");
    await userEvent.click(addButton());

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Não foi possível concluir. Tente de novo.",
    );
  });

  it("enquanto grava, um segundo envio não chama o servidor de novo", async () => {
    let finish: (value: unknown) => void = () => {};
    mocks.createSectorAction.mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    setup();

    await userEvent.type(nameInput(), "Doca{Enter}");
    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(addButton()).toBeDisabled());

    expect(mocks.createSectorAction).toHaveBeenCalledTimes(1);
    finish(ok({ id: "novo" }));
    await waitFor(() => expect(addButton()).toBeEnabled());
  });
});

describe("StepSectors: lista", () => {
  it("sem setores mostra o vazio e nenhuma lista", () => {
    const { container } = render(
      <StepSectors
        sectors={[]}
        suggestedColor="peach"
        run={directRun}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    expect(container.querySelector('[data-slot="setup-empty"]')).not.toBeNull();
    expect(
      screen.queryByRole("list", { name: "Setores cadastrados" }),
    ).not.toBeInTheDocument();
  });

  it("um cartão por setor, com Editar e Excluir pelo nome do setor", async () => {
    const { onEdit, onDelete } = setup({ sectors: SECTORS });

    const list = screen.getByRole("list", { name: "Setores cadastrados" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(2);

    await userEvent.click(screen.getByRole("button", { name: "Editar Pátio" }));
    await userEvent.click(screen.getByRole("button", { name: "Excluir Doca" }));

    expect(onEdit).toHaveBeenCalledWith(SECTORS[1]);
    expect(onDelete).toHaveBeenCalledWith(SECTORS[0]);
  });
});
