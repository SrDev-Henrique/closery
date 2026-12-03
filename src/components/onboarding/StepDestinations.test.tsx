import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { fail, ok } from "@/features/admin/result";

import { destinationOf, directRun } from "../../../test/onboardingWorld";
import { StepDestinations } from "./StepDestinations";
import { REQUIRED_MESSAGES } from "./stepCopy";

const mocks = vi.hoisted(() => ({ createDestinationAction: vi.fn() }));
vi.mock("@/features/onboarding/actions", () => ({
  createDestinationAction: mocks.createDestinationAction,
}));

const DESTINATIONS = [
  destinationOf(),
  destinationOf({ id: "d2", name: "Oficina" }),
];

function setup(props: Partial<Parameters<typeof StepDestinations>[0]> = {}) {
  const onEdit = vi.fn();
  const onDelete = vi.fn();
  render(
    <StepDestinations
      destinations={DESTINATIONS}
      total={DESTINATIONS.length}
      run={directRun}
      onEdit={onEdit}
      onDelete={onDelete}
      {...props}
    />,
  );
  return { onEdit, onDelete };
}

const nameInput = () => screen.getByLabelText("Nome do destino");
const addButton = () => screen.getByRole("button", { name: "Adicionar" });

beforeEach(() => {
  vi.resetAllMocks();
  mocks.createDestinationAction.mockResolvedValue(ok({ id: "novo" }));
});

describe("StepDestinations", () => {
  it("nome vazio não chega ao servidor: erro no campo, foco nele", async () => {
    setup();

    await userEvent.click(addButton());

    expect(await screen.findByRole("alert")).toHaveTextContent(
      REQUIRED_MESSAGES.destination,
    );
    expect(nameInput()).toBeInvalid();
    expect(nameInput()).toHaveFocus();
    expect(mocks.createDestinationAction).not.toHaveBeenCalled();
  });

  it("entrega o nome; depois de adicionar, o campo volta vazio com o foco", async () => {
    setup();

    await userEvent.type(nameInput(), "Balcão");
    await userEvent.click(addButton());

    await waitFor(() =>
      expect(mocks.createDestinationAction).toHaveBeenCalledWith({
        name: "Balcão",
      }),
    );
    await waitFor(() => expect(nameInput()).toHaveValue(""));
    expect(nameInput()).toHaveFocus();
  });

  it("recusa do servidor no nome fica no campo e o texto digitado permanece", async () => {
    mocks.createDestinationAction.mockResolvedValue(
      fail("NAME_TAKEN", "Já existe um destino com este nome.", {
        name: "Já existe um destino com este nome.",
      }),
    );
    setup();

    await userEvent.type(nameInput(), "Oficina");
    await userEvent.click(addButton());

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Já existe um destino com este nome.",
    );
    expect(nameInput()).toHaveValue("Oficina");
    expect(nameInput()).toBeInvalid();
  });

  it("lista os destinos com Editar e Excluir pelo nome", async () => {
    const { onEdit, onDelete } = setup();

    const list = screen.getByRole("list", { name: "Destinos cadastrados" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(2);

    await userEvent.click(
      screen.getByRole("button", { name: "Editar Oficina" }),
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Excluir Almoxarifado" }),
    );

    expect(onEdit).toHaveBeenCalledWith(DESTINATIONS[1]);
    expect(onDelete).toHaveBeenCalledWith(DESTINATIONS[0]);
  });

  it("sem destinos mostra o vazio e nenhuma lista", () => {
    setup({ destinations: [], total: 0 });

    expect(
      screen.queryByRole("list", { name: "Destinos cadastrados" }),
    ).not.toBeInTheDocument();
  });

  it("lista cortada no teto diz quantos mostra de quantos há", () => {
    setup({ total: 250 });

    expect(
      screen.getByText("Mostrando 2 de 250 destinos."),
    ).toBeInTheDocument();
  });

  it("lista completa não traz o aviso de corte", () => {
    setup();

    expect(screen.queryByText(/Mostrando/)).not.toBeInTheDocument();
  });
});
