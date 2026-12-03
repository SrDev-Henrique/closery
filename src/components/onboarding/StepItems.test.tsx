import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { fail, ok } from "@/features/admin/result";

import {
  directRun,
  itemOf,
  readySnapshot,
  snapshotOf,
} from "../../../test/onboardingWorld";
import { pickOption } from "../../../test/pickOption";
import { StepItems } from "./StepItems";
import { itemNameTakenMessage, REQUIRED_MESSAGES } from "./stepCopy";

const mocks = vi.hoisted(() => ({
  createItemAction: vi.fn(),
  copyItemsAction: vi.fn(),
}));
vi.mock("@/features/onboarding/actions", () => ({
  createItemAction: mocks.createItemAction,
  copyItemsAction: mocks.copyItemsAction,
}));

function setup(
  world = readySnapshot(),
  props: Partial<Parameters<typeof StepItems>[0]> = {},
) {
  const onSelectSector = vi.fn();
  const onEdit = vi.fn();
  const onDelete = vi.fn();
  const view = render(
    <StepItems
      sectors={world.sectors}
      items={world.items}
      truncated={false}
      selectedId={world.sectors[0]?.id ?? null}
      onSelectSector={onSelectSector}
      run={directRun}
      onEdit={onEdit}
      onDelete={onDelete}
      {...props}
    />,
  );
  return { ...view, onSelectSector, onEdit, onDelete };
}

const nameInput = () => screen.getByLabelText("Nome do item");
const unitSelect = () => screen.getByLabelText("Unidade");
const addButton = () => screen.getByRole("button", { name: "Adicionar" });
const kindRadio = (name: "Controle" | "Estoque") =>
  screen.getByRole("radio", { name });

beforeEach(() => {
  vi.resetAllMocks();
  mocks.createItemAction.mockResolvedValue(ok({ id: "novo" }));
  mocks.copyItemsAction.mockResolvedValue(ok({ count: 2 }));
});

describe("StepItems: formulário", () => {
  it("o tipo e a unidade já vêm marcados com os mais comuns; só o nome está vazio", () => {
    setup();

    expect(kindRadio("Controle")).toBeChecked();
    expect(kindRadio("Estoque")).not.toBeChecked();
    expect(unitSelect()).toHaveTextContent("Unidade");
    expect(nameInput()).toHaveValue("");
  });

  it("a unidade é uma escolha fechada (nunca um campo de texto): a lista traz as oito unidades e não oferece 'Outro'", async () => {
    setup();

    expect(screen.queryByRole("option")).not.toBeInTheDocument();
    await userEvent.click(unitSelect());

    const list = await screen.findByRole("listbox");
    expect(within(list).getAllByRole("option")).toHaveLength(8);
    expect(
      within(list).queryByRole("option", { name: /Outro/ }),
    ).not.toBeInTheDocument();
    expect(
      within(list).getByRole("option", { name: "Unidade", selected: true }),
    ).toBeInTheDocument();
  });

  it("a ajuda do tipo acompanha o tipo marcado", async () => {
    setup();
    const form = screen.getByRole("form", { name: "Novo item em Doca" });
    const before = form.textContent;

    await userEvent.click(kindRadio("Estoque"));

    expect(form.textContent).not.toBe(before);
  });

  it("nome vazio não chega ao servidor: erro no campo, foco nele e a ação não é chamada", async () => {
    setup();

    await userEvent.click(addButton());

    expect(await screen.findByRole("alert")).toHaveTextContent(
      REQUIRED_MESSAGES.item,
    );
    expect(nameInput()).toBeInvalid();
    expect(nameInput()).toHaveFocus();
    expect(mocks.createItemAction).not.toHaveBeenCalled();
  });

  it("entrega o setor, o nome, o tipo e a unidade escolhidos", async () => {
    setup();

    await userEvent.type(nameInput(), "Redes avariadas");
    await userEvent.click(kindRadio("Estoque"));
    await pickOption(unitSelect(), "Rolo");
    await userEvent.click(addButton());

    await waitFor(() =>
      expect(mocks.createItemAction).toHaveBeenCalledWith({
        sectorId: "s1",
        name: "Redes avariadas",
        unitChoice: "rolo",
        unitOther: "",
        kind: "stock",
      }),
    );
  });

  it("depois de adicionar, o nome volta vazio com o foco e o tipo e a unidade ficam (para cadastrar vários do mesmo tipo)", async () => {
    setup();

    await userEvent.type(nameInput(), "Cintas");
    await userEvent.click(kindRadio("Estoque"));
    await pickOption(unitSelect(), "Caixa");
    await userEvent.click(addButton());

    await waitFor(() => expect(nameInput()).toHaveValue(""));
    expect(nameInput()).toHaveFocus();
    expect(kindRadio("Estoque")).toBeChecked();
    expect(unitSelect()).toHaveTextContent("Caixa");
  });

  it("nome repetido no setor: a mensagem nomeia o setor e o texto digitado fica", async () => {
    mocks.createItemAction.mockResolvedValue(fail("NAME_TAKEN", "repetido"));
    setup();

    await userEvent.type(nameInput(), "Cintas");
    await userEvent.click(addButton());

    expect(await screen.findByRole("alert")).toHaveTextContent(
      itemNameTakenMessage("Doca"),
    );
    expect(nameInput()).toHaveValue("Cintas");
    expect(nameInput()).toHaveFocus();
  });

  it("digitar de novo tira o erro", async () => {
    setup();
    await userEvent.click(addButton());
    expect(screen.getByRole("alert")).toBeInTheDocument();

    await userEvent.type(nameInput(), "C");

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});

describe("StepItems: lista, abas e cópia", () => {
  it("lista os itens do setor com Editar e Excluir pelo nome do item", async () => {
    const { onEdit, onDelete } = setup();
    const item = readySnapshot().items[0];

    const list = screen.getByRole("list", { name: "Itens de Doca" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(1);

    await userEvent.click(
      screen.getByRole("button", { name: `Editar ${item?.name}` }),
    );
    await userEvent.click(
      screen.getByRole("button", { name: `Excluir ${item?.name}` }),
    );

    expect(onEdit).toHaveBeenCalledWith(
      item,
      expect.objectContaining({ id: "s1" }),
    );
    expect(onDelete).toHaveBeenCalledWith(
      item,
      expect.objectContaining({ id: "s1" }),
    );
  });

  it("a unidade de um item com unidade própria aparece como foi gravada", () => {
    const world = snapshotOf({
      sectors: [{ id: "s1", name: "Doca" }],
      items: [itemOf("s1", { name: "Lacres", unit: "maço" })],
    });
    setup(world);

    expect(screen.getByText("maço")).toBeInTheDocument();
  });

  it("trocar de aba chama onSelectSector", async () => {
    const world = snapshotOf({
      sectors: [
        { id: "s1", name: "Doca" },
        { id: "s2", name: "Pátio" },
      ],
      items: [itemOf("s1")],
    });
    const { onSelectSector } = setup(world);

    await userEvent.click(screen.getByRole("tab", { name: /Pátio/ }));

    expect(onSelectSector).toHaveBeenCalledWith("s2");
  });

  it("setor sem itens oferece copiar de outro que já tem e entrega os dois setores", async () => {
    const world = snapshotOf({
      sectors: [
        { id: "s1", name: "Doca" },
        { id: "s2", name: "Pátio" },
      ],
      items: [itemOf("s1")],
    });
    setup(world, { selectedId: "s2" });

    await userEvent.click(
      screen.getByRole("button", { name: /Copiar os itens de Doca/ }),
    );

    await waitFor(() =>
      expect(mocks.copyItemsAction).toHaveBeenCalledWith({
        fromSectorId: "s1",
        toSectorId: "s2",
      }),
    );
  });

  it("depois de copiar, o botão que a pessoa clicou some e o foco vai ao campo 'Nome do item'", async () => {
    const world = snapshotOf({
      sectors: [
        { id: "s1", name: "Doca" },
        { id: "s2", name: "Pátio" },
      ],
      items: [itemOf("s1")],
    });
    const view = setup(world, { selectedId: "s2" });
    const copy = screen.getByRole("button", {
      name: /Copiar os itens de Doca/,
    });

    await userEvent.click(copy);
    // Os dados novos chegam: o vazio (e o botão de copiar com ele) sai da tela.
    view.rerender(
      <StepItems
        sectors={world.sectors}
        items={[...world.items, itemOf("s2", { id: "s2-item-1" })]}
        truncated={false}
        selectedId="s2"
        onSelectSector={vi.fn()}
        run={directRun}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    await waitFor(() =>
      expect(screen.getByLabelText("Nome do item")).toHaveFocus(),
    );
    expect(copy).not.toBeInTheDocument();
  });

  it("copiar que falha não mexe no foco: o botão segue na tela para tentar de novo", async () => {
    mocks.copyItemsAction.mockResolvedValue(
      fail("COPY_UNAVAILABLE", "Não dá para copiar agora."),
    );
    const world = snapshotOf({
      sectors: [
        { id: "s1", name: "Doca" },
        { id: "s2", name: "Pátio" },
      ],
      items: [itemOf("s1")],
    });
    setup(world, { selectedId: "s2" });
    const copy = screen.getByRole("button", {
      name: /Copiar os itens de Doca/,
    });

    await userEvent.click(copy);

    await waitFor(() => expect(copy).toBeEnabled());
    expect(screen.getByLabelText("Nome do item")).not.toHaveFocus();
    expect(copy).toBeInTheDocument();
  });

  it("sem de onde copiar, o vazio não oferece a cópia", () => {
    const world = snapshotOf({
      sectors: [
        { id: "s1", name: "Doca" },
        { id: "s2", name: "Pátio" },
      ],
    });
    setup(world, { selectedId: "s2" });

    expect(
      screen.queryByRole("button", { name: /Copiar os itens/ }),
    ).not.toBeInTheDocument();
  });

  it("sem setores não há formulário", () => {
    setup(snapshotOf(), { selectedId: null });

    expect(screen.queryByLabelText("Nome do item")).not.toBeInTheDocument();
  });

  it("lista cortada no teto diz quantos mostra de quantos há", () => {
    const world = readySnapshot();
    setup(world, { truncated: true });

    expect(
      screen.getByText(
        `Mostrando ${world.items.length} de ${world.sectors[0]?.itemCount} itens.`,
      ),
    ).toBeInTheDocument();
  });
});
