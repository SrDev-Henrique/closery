import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { fail, ok } from "@/features/admin/result";

import {
  directRun,
  readySnapshot,
  shiftOf,
  snapshotOf,
} from "../../../test/onboardingWorld";
import { StepShifts } from "./StepShifts";
import { overlapRowNote, overlapsOf } from "./setupRules";
import { REQUIRED_MESSAGES, shiftNameTakenMessage } from "./stepCopy";

const mocks = vi.hoisted(() => ({
  createShiftAction: vi.fn(),
  copyShiftsAction: vi.fn(),
}));
vi.mock("@/features/onboarding/actions", () => ({
  createShiftAction: mocks.createShiftAction,
  copyShiftsAction: mocks.copyShiftsAction,
}));

const DOCA_SHIFTS = [
  shiftOf("s1"),
  shiftOf("s1", {
    id: "s1-turno-2",
    name: "Turno 2",
    startsAt: "14:00",
    endsAt: "22:00",
    sortOrder: 2,
  }),
];

function setup(
  world = readySnapshot(),
  props: Partial<Parameters<typeof StepShifts>[0]> = {},
) {
  const onSelectSector = vi.fn();
  const onEdit = vi.fn();
  const onDelete = vi.fn();
  const view = render(
    <StepShifts
      sectors={world.sectors}
      shifts={world.shifts}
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

const nameInput = () => screen.getByLabelText("Nome do turno");
const startInput = () => screen.getByLabelText("Início");
const endInput = () => screen.getByLabelText("Fim");
const addButton = () => screen.getByRole("button", { name: "Adicionar" });

beforeEach(() => {
  vi.resetAllMocks();
  mocks.createShiftAction.mockResolvedValue(ok({ id: "novo" }));
  mocks.copyShiftsAction.mockResolvedValue(ok({ count: 2 }));
});

describe("StepShifts: formulário", () => {
  it("sem setores não há formulário: só o convite para cadastrar um", () => {
    setup(snapshotOf(), { selectedId: null });

    expect(screen.queryByRole("form")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Nome do turno")).not.toBeInTheDocument();
  });

  it("nasce preenchido: um nome novo e o início onde o último turno termina", () => {
    setup();

    const taken = DOCA_SHIFTS.map((shift) => shift.name);
    expect(nameInput()).not.toHaveValue("");
    expect(taken).not.toContain((nameInput() as HTMLInputElement).value);
    expect(startInput()).toHaveValue("22:00");
    expect(endInput()).not.toHaveValue("");
  });

  it("de um setor sem turnos nasce com horário e nome também (nunca em branco)", () => {
    const world = snapshotOf({
      sectors: [{ id: "s1", name: "Doca" }],
    });
    setup(world);

    expect(nameInput()).not.toHaveValue("");
    expect(startInput()).not.toHaveValue("");
    expect(endInput()).not.toHaveValue("");
  });

  it("adicionar sem mexer em nada entrega o que já veio preenchido", async () => {
    setup();
    const name = (nameInput() as HTMLInputElement).value;
    const startsAt = (startInput() as HTMLInputElement).value;
    const endsAt = (endInput() as HTMLInputElement).value;

    await userEvent.click(addButton());

    await waitFor(() =>
      expect(mocks.createShiftAction).toHaveBeenCalledWith({
        sectorId: "s1",
        name,
        startsAt,
        endsAt,
      }),
    );
  });

  it("depois de adicionar o formulário volta a nascer contando o turno novo, com o foco no nome", async () => {
    setup();
    const before = (nameInput() as HTMLInputElement).value;
    const beforeStart = (startInput() as HTMLInputElement).value;

    await userEvent.click(addButton());

    await waitFor(() => expect(nameInput()).not.toHaveValue(before));
    // O próximo começa onde o que acabou de entrar termina.
    expect(startInput()).not.toHaveValue(beforeStart);
    expect(nameInput()).toHaveFocus();
  });

  it("nome vazio não chega ao servidor: erro no campo, foco nele", async () => {
    setup();

    await userEvent.clear(nameInput());
    await userEvent.click(addButton());

    expect(await screen.findByRole("alert")).toHaveTextContent(
      REQUIRED_MESSAGES.shift,
    );
    expect(nameInput()).toBeInvalid();
    expect(nameInput()).toHaveFocus();
    expect(mocks.createShiftAction).not.toHaveBeenCalled();
  });

  it("horário vazio é recusado na tela, com a mensagem de horário", async () => {
    setup();

    fireEvent.change(endInput(), { target: { value: "" } });
    await userEvent.click(addButton());

    expect(await screen.findByRole("alert")).toHaveTextContent(
      REQUIRED_MESSAGES.shiftTimes,
    );
    expect(startInput()).toBeInvalid();
    expect(endInput()).toBeInvalid();
    expect(mocks.createShiftAction).not.toHaveBeenCalled();
  });

  it("início igual ao fim é recusado na tela (um turno de 0 hora não existe)", async () => {
    setup();

    fireEvent.change(startInput(), { target: { value: "08:00" } });
    fireEvent.change(endInput(), { target: { value: "08:00" } });
    await userEvent.click(addButton());

    expect(await screen.findByRole("alert")).toHaveTextContent(
      REQUIRED_MESSAGES.shiftSameTime,
    );
    expect(mocks.createShiftAction).not.toHaveBeenCalled();
  });

  it("fim menor que o início (passa da meia-noite) vale e segue para o servidor", async () => {
    setup();

    fireEvent.change(startInput(), { target: { value: "22:00" } });
    fireEvent.change(endInput(), { target: { value: "06:00" } });
    await userEvent.click(addButton());

    await waitFor(() =>
      expect(mocks.createShiftAction).toHaveBeenCalledWith(
        expect.objectContaining({ startsAt: "22:00", endsAt: "06:00" }),
      ),
    );
  });

  it("horário que sobrepõe outro turno só avisa: o aviso aparece e dá para adicionar mesmo assim", async () => {
    setup();

    fireEvent.change(startInput(), { target: { value: "10:00" } });
    fireEvent.change(endInput(), { target: { value: "12:00" } });

    const warning = await screen.findByRole("status");
    expect(warning).toHaveTextContent(/Turno 1/);
    await userEvent.click(addButton());

    await waitFor(() =>
      expect(mocks.createShiftAction).toHaveBeenCalledWith(
        expect.objectContaining({ startsAt: "10:00", endsAt: "12:00" }),
      ),
    );
  });

  it("sem sobreposição não há aviso", () => {
    setup();

    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("nome repetido no setor: a mensagem nomeia o setor e o foco volta ao nome", async () => {
    mocks.createShiftAction.mockResolvedValue(fail("NAME_TAKEN", "repetido"));
    setup();

    await userEvent.click(addButton());

    expect(await screen.findByRole("alert")).toHaveTextContent(
      shiftNameTakenMessage("Doca"),
    );
    expect(nameInput()).toBeInvalid();
    expect(nameInput()).toHaveFocus();
  });

  it("recusa de horário pelo servidor aparece no campo de horário", async () => {
    mocks.createShiftAction.mockResolvedValue(
      fail("INVALID_INPUT", "Confira os campos.", {
        endsAt: "Horário inválido.",
      }),
    );
    setup();

    await userEvent.click(addButton());

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Horário inválido.",
    );
    expect(endInput()).toBeInvalid();
  });
});

describe("StepShifts: lista, abas e cópia", () => {
  it("lista os turnos do setor com Editar e Excluir pelo nome do turno", async () => {
    const { onEdit, onDelete } = setup();

    const list = screen.getByRole("list", { name: "Turnos de Doca" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(2);

    await userEvent.click(
      screen.getByRole("button", { name: "Editar Turno 2" }),
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Excluir Turno 1" }),
    );

    expect(onEdit).toHaveBeenCalledWith(
      DOCA_SHIFTS[1],
      expect.objectContaining({ id: "s1" }),
    );
    expect(onDelete).toHaveBeenCalledWith(
      DOCA_SHIFTS[0],
      expect.objectContaining({ id: "s1" }),
    );
  });

  it("só os turnos do setor escolhido aparecem", () => {
    const world = snapshotOf({
      sectors: [
        { id: "s1", name: "Doca" },
        { id: "s2", name: "Pátio" },
      ],
      shifts: [
        shiftOf("s1"),
        shiftOf("s2", { id: "s2-turno-1", name: "Manhã" }),
      ],
    });
    setup(world, { selectedId: "s2" });

    expect(
      screen.getByRole("list", { name: "Turnos de Pátio" }),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("list", { name: "Turnos de Pátio" })).getByText(
        "Manhã",
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("list", { name: "Turnos de Doca" }),
    ).not.toBeInTheDocument();
  });

  it("turnos que se sobrepõem trazem a nota na linha", () => {
    const overlapping = [
      shiftOf("s1"),
      shiftOf("s1", {
        id: "s1-turno-2",
        name: "Turno 2",
        startsAt: "10:00",
        endsAt: "18:00",
        sortOrder: 2,
      }),
    ];
    const world = snapshotOf({
      sectors: [{ id: "s1", name: "Doca" }],
      shifts: overlapping,
    });
    setup(world);

    const note = overlapRowNote(
      overlapsOf(overlapping[0] ?? shiftOf("s1"), overlapping),
    );
    expect(note).not.toBeNull();
    expect(screen.getByText(String(note))).toBeInTheDocument();
  });

  it("trocar de aba chama onSelectSector com o setor", async () => {
    const world = snapshotOf({
      sectors: [
        { id: "s1", name: "Doca" },
        { id: "s2", name: "Pátio" },
      ],
      shifts: [shiftOf("s1")],
    });
    const { onSelectSector } = setup(world);

    await userEvent.click(screen.getByRole("tab", { name: /Pátio/ }));

    expect(onSelectSector).toHaveBeenCalledWith("s2");
  });

  it("setor sem turnos mostra o vazio e oferece copiar de outro setor que já tem", async () => {
    const world = snapshotOf({
      sectors: [
        { id: "s1", name: "Doca" },
        { id: "s2", name: "Pátio" },
      ],
      shifts: [shiftOf("s1")],
    });
    setup(world, { selectedId: "s2" });

    await userEvent.click(
      screen.getByRole("button", { name: /Copiar os turnos de Doca/ }),
    );

    await waitFor(() =>
      expect(mocks.copyShiftsAction).toHaveBeenCalledWith({
        fromSectorId: "s1",
        toSectorId: "s2",
      }),
    );
  });

  it("depois de copiar, o botão que a pessoa clicou some e o foco vai ao campo 'Nome do turno'", async () => {
    const world = snapshotOf({
      sectors: [
        { id: "s1", name: "Doca" },
        { id: "s2", name: "Pátio" },
      ],
      shifts: [shiftOf("s1")],
    });
    const view = setup(world, { selectedId: "s2" });
    const copy = screen.getByRole("button", {
      name: /Copiar os turnos de Doca/,
    });

    await userEvent.click(copy);
    // Os dados novos chegam: o vazio (e o botão de copiar com ele) sai da tela.
    view.rerender(
      <StepShifts
        sectors={world.sectors}
        shifts={[...world.shifts, shiftOf("s2", { id: "s2-turno-1" })]}
        truncated={false}
        selectedId="s2"
        onSelectSector={vi.fn()}
        run={directRun}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    await waitFor(() => expect(nameInput()).toHaveFocus());
    expect(copy).not.toBeInTheDocument();
  });

  it("copiar que falha não mexe no foco: o botão segue na tela para tentar de novo", async () => {
    mocks.copyShiftsAction.mockResolvedValue(
      fail("COPY_UNAVAILABLE", "Não dá para copiar agora."),
    );
    const world = snapshotOf({
      sectors: [
        { id: "s1", name: "Doca" },
        { id: "s2", name: "Pátio" },
      ],
      shifts: [shiftOf("s1")],
    });
    setup(world, { selectedId: "s2" });
    const copy = screen.getByRole("button", {
      name: /Copiar os turnos de Doca/,
    });

    await userEvent.click(copy);

    await waitFor(() => expect(copy).toBeEnabled());
    expect(nameInput()).not.toHaveFocus();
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
      screen.queryByRole("button", { name: /Copiar os turnos/ }),
    ).not.toBeInTheDocument();
  });

  it("a cópia não dispara duas vezes com cliques seguidos", async () => {
    let finish: (value: unknown) => void = () => {};
    mocks.copyShiftsAction.mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    const world = snapshotOf({
      sectors: [
        { id: "s1", name: "Doca" },
        { id: "s2", name: "Pátio" },
      ],
      shifts: [shiftOf("s1")],
    });
    setup(world, { selectedId: "s2" });
    const copy = screen.getByRole("button", {
      name: /Copiar os turnos de Doca/,
    });

    await userEvent.click(copy);
    await userEvent.click(copy);

    expect(mocks.copyShiftsAction).toHaveBeenCalledTimes(1);
    finish(ok({ count: 1 }));
    await waitFor(() => expect(copy).toBeEnabled());
  });

  it("lista cortada no teto diz quantos mostra de quantos há", () => {
    const world = readySnapshot();
    setup(world, { truncated: true });

    expect(
      screen.getByText(
        `Mostrando ${world.shifts.length} de ${world.sectors[0]?.shiftCount} turnos.`,
      ),
    ).toBeInTheDocument();
  });

  it("a linha do dia é só desenho (fora da árvore de acessibilidade) e um turno que passa da meia-noite vira dois trechos", () => {
    const overnight = snapshotOf({
      sectors: [{ id: "s1", name: "Doca" }],
      shifts: [
        shiftOf("s1", { name: "Noite", startsAt: "22:00", endsAt: "06:00" }),
      ],
    });
    const { container } = setup(overnight);

    const line = container.querySelector('[data-slot="day-line"]');
    expect(line).toHaveAttribute("aria-hidden", "true");
    expect(line?.querySelectorAll('[data-slot="day-line-bar"]')).toHaveLength(
      2,
    );
  });
});
