import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import { PRESS_SCALE, PRESS_SCALE_ICON } from "@/lib/motion";
import {
  MotionTree,
  scaleOf,
  stubReducedMotion,
  wait,
} from "../../../test/motion";
import { ChipGroup } from "./ChipGroup";
import { FilterSheet } from "./FilterSheet";
import { FiltersButton } from "./FiltersButton";

let restoreMedia: () => void = () => {};

afterEach(() => {
  restoreMedia();
  restoreMedia = () => {};
});

function press(element: HTMLElement) {
  fireEvent.pointerDown(element, { pointerType: "mouse", button: 0 });
}

function release(element: HTMLElement) {
  fireEvent.pointerUp(element, { pointerType: "mouse", button: 0 });
}

function inTree(node: React.ReactNode) {
  return (
    <MotionTree>
      <TooltipProvider>{node}</TooltipProvider>
    </MotionTree>
  );
}

describe("FiltersButton — rótulo e aperto", () => {
  it("o rótulo e o tooltip usam o singular e o plural: Filtros, Filtros (1 ativo), Filtros (3 ativos)", async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      inTree(<FiltersButton count={0} onClick={vi.fn()} />),
    );
    expect(screen.getByRole("button", { name: "Filtros" })).toBeInTheDocument();

    rerender(inTree(<FiltersButton count={1} onClick={vi.fn()} />));
    expect(
      screen.getByRole("button", { name: "Filtros (1 ativo)" }),
    ).toBeInTheDocument();

    rerender(inTree(<FiltersButton count={3} onClick={vi.fn()} />));
    const button = screen.getByRole("button", { name: "Filtros (3 ativos)" });
    await user.hover(button);
    await waitFor(() =>
      expect(
        document.querySelector("[data-slot=tooltip-content]"),
      ).toHaveTextContent("Filtros (3 ativos)"),
    );
  });

  it("o selo mostra a contagem, é decorativo e some com zero filtros", () => {
    const { rerender } = render(
      inTree(<FiltersButton count={0} onClick={vi.fn()} />),
    );
    expect(document.querySelector("[aria-hidden=true].bg-primary")).toBeNull();

    rerender(inTree(<FiltersButton count={4} onClick={vi.fn()} />));
    expect(
      document.querySelector("[aria-hidden=true].bg-primary"),
    ).toHaveTextContent("4");
  });

  it("não declara aria-haspopup (com ele o aperto sumiria)", () => {
    render(inTree(<FiltersButton count={0} onClick={vi.fn()} />));
    expect(screen.getByRole("button", { name: "Filtros" })).not.toHaveAttribute(
      "aria-haspopup",
    );
  });

  it("apertado encolhe para PRESS_SCALE_ICON (0,94) e volta ao soltar", async () => {
    restoreMedia = stubReducedMotion(false);
    render(inTree(<FiltersButton count={2} onClick={vi.fn()} />));
    const button = screen.getByRole("button", { name: "Filtros (2 ativos)" });

    press(button);
    await waitFor(() =>
      expect(scaleOf(button.style.transform)).toBe(PRESS_SCALE_ICON),
    );
    release(button);
    await waitFor(() => expect(button.style.transform).toBe("none"));
  });

  it("com movimento reduzido não encolhe e o clique abre a folha", async () => {
    restoreMedia = stubReducedMotion(true);
    const onClick = vi.fn();
    render(inTree(<FiltersButton count={0} onClick={onClick} />));
    const button = screen.getByRole("button", { name: "Filtros" });

    press(button);
    await wait(250);
    expect(button.style.transform).toBe("");
    release(button);
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("o teclado também aciona (Enter e Espaço)", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(inTree(<FiltersButton count={0} onClick={onClick} />));
    screen.getByRole("button", { name: "Filtros" }).focus();
    await user.keyboard("{Enter}");
    await user.keyboard(" ");
    expect(onClick).toHaveBeenCalledTimes(2);
  });
});

describe("ChipGroup — o chip aperta com o PressButton", () => {
  const OPTIONS = [
    { value: "todos", label: "Todos os turnos" },
    { value: "manha", label: "Turno Manhã" },
  ];

  it("continua um radiogroup: marcado por aria-checked, escolher chama onChange com o valor", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      inTree(
        <ChipGroup
          label="Turno"
          value="todos"
          options={OPTIONS}
          onChange={onChange}
        />,
      ),
    );
    expect(
      screen.getByRole("radiogroup", { name: "Turno" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("radio", { name: "Todos os turnos" }),
    ).toHaveAttribute("aria-checked", "true");
    await user.click(screen.getByRole("radio", { name: "Turno Manhã" }));
    expect(onChange).toHaveBeenCalledWith("manha");
  });

  it("apertado encolhe para PRESS_SCALE (0,97) e mantém a altura de 44px do alvo", async () => {
    restoreMedia = stubReducedMotion(false);
    render(
      inTree(
        <ChipGroup
          label="Turno"
          value="todos"
          options={OPTIONS}
          onChange={vi.fn()}
        />,
      ),
    );
    const chip = screen.getByRole("radio", { name: "Turno Manhã" });
    expect(chip).toHaveClass("h-11", "min-w-11", "rounded-full");
    expect(chip).toHaveAttribute("data-press", "motion");

    press(chip);
    await waitFor(() =>
      expect(scaleOf(chip.style.transform)).toBe(PRESS_SCALE),
    );
    release(chip);
    await waitFor(() => expect(chip.style.transform).toBe("none"));
  });

  it("com movimento reduzido o chip não encolhe e a escolha continua valendo", async () => {
    restoreMedia = stubReducedMotion(true);
    const onChange = vi.fn();
    render(
      inTree(
        <ChipGroup
          label="Turno"
          value="todos"
          options={OPTIONS}
          onChange={onChange}
        />,
      ),
    );
    const chip = screen.getByRole("radio", { name: "Turno Manhã" });

    press(chip);
    await wait(250);
    expect(chip.style.transform).toBe("");
    release(chip);
    fireEvent.click(chip);
    expect(onChange).toHaveBeenCalledWith("manha");
  });

  it("uma lista vazia de opções não desenha chip nenhum", () => {
    render(
      inTree(
        <ChipGroup label="Turno" value="" options={[]} onChange={vi.fn()} />,
      ),
    );
    expect(screen.queryAllByRole("radio")).toHaveLength(0);
  });
});

describe("FilterSheet — o rodapé aperta com o PressButton", () => {
  function sheet(onClear = vi.fn(), onOpenChange = vi.fn()) {
    return inTree(
      <FilterSheet
        open
        onOpenChange={onOpenChange}
        title="Filtros"
        ariaLabel="Filtros do histórico"
        clearLabel="Limpar"
        clearDisabled={false}
        onClear={onClear}
        confirmLabel="Ver 3 passagens"
      >
        <p>corpo</p>
      </FilterSheet>,
    );
  }

  it("Limpar e Ver N apertam para PRESS_SCALE (0,97)", async () => {
    restoreMedia = stubReducedMotion(false);
    render(sheet());
    for (const name of ["Limpar", "Ver 3 passagens"]) {
      const button = screen.getByRole("button", { name });
      expect(button).toHaveAttribute("data-press", "motion");
      press(button);
      await waitFor(() =>
        expect(scaleOf(button.style.transform), name).toBe(PRESS_SCALE),
      );
      release(button);
      await waitFor(() => expect(button.style.transform, name).toBe("none"));
    }
  });

  it("os cliques continuam valendo: Limpar chama onClear e Ver N fecha a folha", async () => {
    const user = userEvent.setup();
    const onClear = vi.fn();
    const onOpenChange = vi.fn();
    render(sheet(onClear, onOpenChange));

    await user.click(screen.getByRole("button", { name: "Limpar" }));
    expect(onClear).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole("button", { name: "Ver 3 passagens" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("com movimento reduzido o rodapé não encolhe", async () => {
    restoreMedia = stubReducedMotion(true);
    render(sheet());
    const button = screen.getByRole("button", { name: "Limpar" });

    press(button);
    await wait(250);
    expect(button.style.transform).toBe("");
    release(button);
  });

  it("o botão de fechar (só ícone) não vira PressButton: segue com o alvo e o círculo de hoje", () => {
    render(sheet());
    const close = screen.getByRole("button", { name: "Fechar filtros" });
    expect(close).not.toHaveAttribute("data-press");
    expect(close).toHaveClass("size-11");
  });
});
