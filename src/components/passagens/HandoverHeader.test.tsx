import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { HandoverHeader } from "./HandoverHeader";

const mocks = vi.hoisted(() => ({ push: vi.fn(), toastError: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push }),
}));
vi.mock("sonner", () => ({ toast: { error: mocks.toastError } }));

const SECTOR_ID = "11111111-1111-4111-8111-111111111111";
const MANHA = "22222222-2222-4222-8222-222222222222";
const TARDE = "33333333-3333-4333-8333-333333333333";
const SHIFTS = [
  { id: MANHA, name: "Turno Manhã", startsAt: "06:00", endsAt: "14:00" },
  { id: TARDE, name: "Turno Tarde", startsAt: "14:00", endsAt: "22:00" },
];

async function chooseShift(name: string) {
  await userEvent.click(screen.getByRole("combobox", { name: "Turno" }));
  await userEvent.click(
    await screen.findByRole("option", { name: new RegExp(name) }),
  );
}

function headerProps(
  props: Partial<Parameters<typeof HandoverHeader>[0]> = {},
): Parameters<typeof HandoverHeader>[0] {
  return {
    sectorId: SECTOR_ID,
    sectorName: "ULD",
    sectorColor: "lilac",
    shifts: SHIFTS,
    shiftId: MANHA,
    operationalDate: "2026-11-20",
    today: "2026-11-20",
    minDate: "2026-10-20",
    sectorParam: null,
    beforeNavigate: vi.fn().mockResolvedValue(true),
    ...props,
  };
}

function setup(
  props: Partial<Parameters<typeof HandoverHeader>[0]> = {},
  sibling?: ReactNode,
) {
  return render(
    <>
      <HandoverHeader {...headerProps(props)} />
      {sibling}
    </>,
  );
}

// Uma troca que fica "salvando" até o teste decidir (o `beforeNavigate` pendente).
function pendingSave() {
  let finish: (value: boolean) => void = () => {};
  const beforeNavigate = vi.fn().mockReturnValue(
    new Promise<boolean>((resolve) => {
      finish = resolve;
    }),
  );
  return { beforeNavigate, finish: (value: boolean) => finish(value) };
}

describe("HandoverHeader", () => {
  beforeEach(() => {
    mocks.push.mockReset();
    mocks.toastError.mockReset();
  });

  it("mostra o setor em texto, o turno escolhido e a data", async () => {
    setup();

    expect(screen.getByText("Setor")).toBeInTheDocument();
    expect(screen.getByText("ULD")).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Turno" })).toHaveTextContent(
      "Turno Manhã",
    );
    await userEvent.click(screen.getByRole("combobox", { name: "Turno" }));
    expect(
      await screen.findByRole("option", { name: /Turno Tarde/ }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Data")).toHaveValue("2026-11-20");
  });

  it("não deixa <label> sem controle: o Setor é só texto e todo rótulo aponta para um campo", () => {
    setup();

    expect(screen.getByText("Setor").closest("label")).toBeNull();
    const labels = Array.from(document.querySelectorAll("label"));
    expect(labels.length).toBeGreaterThan(0);
    for (const label of labels) {
      expect(label.control, label.textContent ?? "").not.toBeNull();
    }
  });

  it("a data só aceita de hoje até 31 dias atrás (min e max do campo)", () => {
    setup();

    expect(screen.getByLabelText("Data")).toHaveAttribute("min", "2026-10-20");
    expect(screen.getByLabelText("Data")).toHaveAttribute("max", "2026-11-20");
  });

  it("trocar o turno salva e navega mantendo a data", async () => {
    const beforeNavigate = vi.fn().mockResolvedValue(true);
    setup({ beforeNavigate });

    await chooseShift("Turno Tarde");

    await waitFor(() =>
      expect(mocks.push).toHaveBeenCalledWith(
        `/passagens/nova?turno=${TARDE}&data=2026-11-20`,
      ),
    );
    expect(beforeNavigate).toHaveBeenCalledTimes(1);
  });

  it("enquanto salva a troca, o turno fica travado; fora disso, abre", async () => {
    let finish: (value: boolean) => void = () => {};
    const beforeNavigate = vi.fn().mockReturnValue(
      new Promise<boolean>((resolve) => {
        finish = resolve;
      }),
    );
    setup({ beforeNavigate });

    const trigger = screen.getByRole("combobox", { name: "Turno" });
    expect(trigger).toBeEnabled();

    await chooseShift("Turno Tarde");
    await waitFor(() => expect(trigger).toBeDisabled());
    await userEvent.click(trigger);
    expect(screen.queryByRole("option")).not.toBeInTheDocument();

    await act(async () => finish(false));
    await waitFor(() => expect(trigger).toBeEnabled());
    await userEvent.click(trigger);
    expect(await screen.findAllByRole("option")).toHaveLength(2);
  });

  it("trocar a data navega mantendo o turno", async () => {
    setup();

    fireEvent.change(screen.getByLabelText("Data"), {
      target: { value: "2026-11-19" },
    });
    fireEvent.blur(screen.getByLabelText("Data"));

    await waitFor(() =>
      expect(mocks.push).toHaveBeenCalledWith(
        `/passagens/nova?turno=${MANHA}&data=2026-11-19`,
      ),
    );
  });

  it("digitar uma data parcial não navega; sair do campo navega uma vez com a data completa", async () => {
    setup();
    const date = screen.getByLabelText("Data");

    // Digitando o dia "15": depois do "1" o navegador já emite uma data válida.
    fireEvent.change(date, { target: { value: "2026-11-01" } });
    expect(date).toHaveValue("2026-11-01");
    expect(mocks.push).not.toHaveBeenCalled();
    fireEvent.change(date, { target: { value: "2026-11-15" } });
    expect(mocks.push).not.toHaveBeenCalled();

    fireEvent.blur(date);

    await waitFor(() => expect(mocks.push).toHaveBeenCalledTimes(1));
    expect(mocks.push).toHaveBeenCalledWith(
      `/passagens/nova?turno=${MANHA}&data=2026-11-15`,
    );
  });

  it("Enter confirma a data digitada", async () => {
    setup();
    const date = screen.getByLabelText("Data");

    fireEvent.change(date, { target: { value: "2026-11-18" } });
    fireEvent.keyDown(date, { key: "Enter" });

    await waitFor(() => expect(mocks.push).toHaveBeenCalledTimes(1));
    expect(mocks.push).toHaveBeenCalledWith(
      `/passagens/nova?turno=${MANHA}&data=2026-11-18`,
    );
  });

  it("o admin leva o setor na URL", async () => {
    setup({ sectorParam: SECTOR_ID });

    await chooseShift("Turno Tarde");

    await waitFor(() =>
      expect(mocks.push).toHaveBeenCalledWith(
        `/passagens/nova?turno=${TARDE}&data=2026-11-20&setor=${SECTOR_ID}`,
      ),
    );
  });

  it("se não conseguir salvar, não navega e avisa", async () => {
    setup({ beforeNavigate: vi.fn().mockResolvedValue(false) });

    await chooseShift("Turno Tarde");

    await waitFor(() =>
      expect(mocks.toastError).toHaveBeenCalledWith(
        "Não foi possível salvar. Tente de novo antes de trocar de turno.",
      ),
    );
    expect(mocks.push).not.toHaveBeenCalled();
    expect(screen.getByRole("combobox", { name: "Turno" })).toHaveTextContent(
      "Turno Manhã",
    );
  });

  it("sem beforeNavigate navega direto", async () => {
    setup({ beforeNavigate: undefined });

    await chooseShift("Turno Tarde");

    await waitFor(() => expect(mocks.push).toHaveBeenCalledTimes(1));
  });

  it("data futura, antiga demais ou vazia é ignorada", () => {
    setup();
    const date = screen.getByLabelText("Data");

    for (const value of ["2026-11-21", "2026-10-19", ""]) {
      fireEvent.change(date, { target: { value } });
      fireEvent.blur(date);
    }

    expect(mocks.push).not.toHaveBeenCalled();
  });

  it("escolher o que já está escolhido não navega", async () => {
    setup();

    fireEvent.change(screen.getByLabelText("Data"), {
      target: { value: "2026-11-20" },
    });
    fireEvent.blur(screen.getByLabelText("Data"));
    await chooseShift("Turno Manhã");

    expect(mocks.push).not.toHaveBeenCalled();
  });

  describe("escolha no seletor (sem blur)", () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it("uma única mudança navega uma vez depois do debounce", async () => {
      setup();
      fireEvent.change(screen.getByLabelText("Data"), {
        target: { value: "2026-11-19" },
      });
      expect(mocks.push).not.toHaveBeenCalled();

      await act(async () => {
        await vi.advanceTimersByTimeAsync(1000);
      });

      expect(mocks.push).toHaveBeenCalledTimes(1);
      expect(mocks.push).toHaveBeenCalledWith(
        `/passagens/nova?turno=${MANHA}&data=2026-11-19`,
      );
    });

    it("digitar em sequência dentro do debounce navega só com o valor final", async () => {
      setup();
      const date = screen.getByLabelText("Data");
      fireEvent.change(date, { target: { value: "2026-11-01" } });
      await act(async () => {
        await vi.advanceTimersByTimeAsync(300);
      });
      fireEvent.change(date, { target: { value: "2026-11-15" } });
      await act(async () => {
        await vi.advanceTimersByTimeAsync(1000);
      });

      expect(mocks.push).toHaveBeenCalledTimes(1);
      expect(mocks.push).toHaveBeenCalledWith(
        `/passagens/nova?turno=${MANHA}&data=2026-11-15`,
      );
    });

    it("avisa o formulário que há troca pendente", async () => {
      const onPendingChange = vi.fn();
      setup({ onPendingChange });
      fireEvent.change(screen.getByLabelText("Data"), {
        target: { value: "2026-11-19" },
      });

      expect(onPendingChange).toHaveBeenLastCalledWith(true);
    });
  });
});

describe("HandoverHeader: turno e data lado a lado", () => {
  beforeEach(() => {
    mocks.push.mockReset();
    mocks.toastError.mockReset();
  });

  it("o turno cresce (1 1 240px) e a data é de 220px (0 1 220px) na mesma linha que quebra", () => {
    setup();

    const shiftField = screen.getByRole("combobox", { name: "Turno" })
      .parentElement as HTMLElement;
    const dateField = screen.getByLabelText("Data").closest("label");
    expect(shiftField).toHaveClass("min-w-0", "flex-[1_1_240px]");
    expect(dateField).toHaveClass("flex-[0_1_220px]");
    expect(shiftField.parentElement).toBe(dateField?.parentElement);
    expect(shiftField.parentElement).toHaveClass(
      "flex",
      "flex-wrap",
      "gap-2.5",
    );
  });
});

describe("HandoverHeader: o foco volta ao gatilho do turno (P121)", () => {
  beforeEach(() => {
    mocks.push.mockReset();
    mocks.toastError.mockReset();
  });

  it("a troca falhou: com o turno reabilitado, o gatilho recupera o foco", async () => {
    const save = pendingSave();
    setup({ beforeNavigate: save.beforeNavigate });
    const trigger = screen.getByRole("combobox", { name: "Turno" });

    await chooseShift("Turno Tarde");
    await waitFor(() => expect(trigger).toBeDisabled());
    await act(async () => save.finish(false));

    await waitFor(() => expect(trigger).toBeEnabled());
    expect(trigger).toHaveFocus();
  });

  it("a troca deu certo: quando a navegação termina, o gatilho recupera o foco", async () => {
    setup();
    const trigger = screen.getByRole("combobox", { name: "Turno" });

    await chooseShift("Turno Tarde");

    await waitFor(() => expect(mocks.push).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(trigger).toBeEnabled());
    expect(trigger).toHaveFocus();
  });

  it("o formulário remonta ao trocar de turno: o gatilho novo recebe o foco", async () => {
    const save = pendingSave();
    const first = setup({ beforeNavigate: save.beforeNavigate });

    await chooseShift("Turno Tarde");
    await waitFor(() =>
      expect(screen.getByRole("combobox", { name: "Turno" })).toBeDisabled(),
    );
    first.unmount();

    setup({ shiftId: TARDE });

    expect(screen.getByRole("combobox", { name: "Turno" })).toHaveFocus();
  });

  it("quem foi para outro campo durante o salvamento não perde o foco", async () => {
    const save = pendingSave();
    setup(
      { beforeNavigate: save.beforeNavigate },
      <input aria-label="Outro campo" />,
    );
    const trigger = screen.getByRole("combobox", { name: "Turno" });
    const other = screen.getByRole("textbox", { name: "Outro campo" });

    await chooseShift("Turno Tarde");
    await waitFor(() => expect(trigger).toBeDisabled());
    act(() => other.focus());
    await act(async () => save.finish(false));

    await waitFor(() => expect(trigger).toBeEnabled());
    expect(other).toHaveFocus();
    expect(trigger).not.toHaveFocus();
  });

  it("a troca de data não puxa o foco para o turno", async () => {
    const save = pendingSave();
    setup({ beforeNavigate: save.beforeNavigate });
    const trigger = screen.getByRole("combobox", { name: "Turno" });
    const date = screen.getByLabelText("Data");

    act(() => date.focus());
    fireEvent.change(date, { target: { value: "2026-11-19" } });
    fireEvent.blur(date);
    await waitFor(() => expect(trigger).toBeDisabled());
    await act(async () => save.finish(false));

    await waitFor(() => expect(trigger).toBeEnabled());
    expect(trigger).not.toHaveFocus();
  });

  it("um cabeçalho montado sem troca nenhuma não toma o foco", () => {
    setup();

    expect(screen.getByRole("combobox", { name: "Turno" })).not.toHaveFocus();
    expect(document.body).toHaveFocus();
  });
});
