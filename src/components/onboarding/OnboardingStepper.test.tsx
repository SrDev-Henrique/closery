import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  pendingsByStep,
  SETUP_STEP_LABELS,
  SETUP_STEPS,
  type SetupStep,
} from "@/features/onboarding/validation";

import {
  MotionTree,
  recordStyle,
  stubReducedMotion,
} from "../../../test/motion";
import { OnboardingStepper } from "./OnboardingStepper";
import { buildStepper, type StepperItem } from "./stepperModel";

const COUNTS = { sectors: 2, shifts: 4, items: 3, destinations: 1, invites: 0 };

// Doca sem itens e nenhum destino: pendência em Itens e em Destinos.
const PENDING = pendingsByStep({
  sectors: [{ id: "s1", name: "Doca", shiftCount: 2, itemCount: 0 }],
  destinationCount: 0,
});
const CLEAN = pendingsByStep({
  sectors: [{ id: "s1", name: "Doca", shiftCount: 2, itemCount: 2 }],
  destinationCount: 1,
});

function itemsOf(
  current: SetupStep,
  furthest: SetupStep,
  options: { pending?: boolean; tried?: SetupStep[] } = {},
): StepperItem[] {
  return buildStepper({
    current,
    furthest,
    pendings: options.pending ? PENDING : CLEAN,
    tried: new Set(options.tried ?? []),
    counts: COUNTS,
  });
}

function stepButton(step: SetupStep): HTMLElement {
  return screen.getByRole("button", {
    name: new RegExp(`^${SETUP_STEP_LABELS[step]},`),
  });
}

let restoreMedia: () => void = () => {};
afterEach(() => {
  restoreMedia();
  restoreMedia = () => {};
});

describe("OnboardingStepper", () => {
  it("é uma navegação com a lista das seis etapas, cada uma um botão", () => {
    render(
      <OnboardingStepper
        items={itemsOf("setores", "setores")}
        onGo={vi.fn()}
      />,
    );

    const nav = screen.getByRole("navigation", {
      name: "Etapas da configuração",
    });
    expect(within(nav).getAllByRole("listitem")).toHaveLength(
      SETUP_STEPS.length,
    );
    expect(within(nav).getAllByRole("button")).toHaveLength(SETUP_STEPS.length);
  });

  it("só a etapa atual leva aria-current=step", () => {
    render(
      <OnboardingStepper items={itemsOf("itens", "destinos")} onGo={vi.fn()} />,
    );

    const current = screen
      .getAllByRole("button")
      .filter((button) => button.getAttribute("aria-current") === "step");
    expect(current).toEqual([stepButton("itens")]);
  });

  it("o estado de cada etapa vai no nome acessível, não só na cor ou no marcador", () => {
    const items = itemsOf("turnos", "destinos");
    render(<OnboardingStepper items={items} onGo={vi.fn()} />);

    for (const item of items) {
      expect(stepButton(item.step)).toHaveAccessibleName(
        new RegExp(`${item.stateText}`),
      );
    }
    // As quatro situações aparecem em texto diferente.
    const states = new Set(items.map((item) => item.stateText));
    expect(states.size).toBeGreaterThanOrEqual(3);
  });

  it("etapa com pendência avisa no nome acessível e mostra a mensagem", () => {
    const items = itemsOf("itens", "itens", {
      pending: true,
      tried: ["itens"],
    });
    render(<OnboardingStepper items={items} onGo={vi.fn()} />);

    const current = items.find((item) => item.isCurrent);
    expect(current?.hasPending).toBe(true);
    expect(stepButton("itens")).toHaveAccessibleName(
      new RegExp(String(current?.stateText)),
    );
    expect(stepButton("itens")).toHaveTextContent(String(current?.description));
  });

  it("clicar numa etapa já alcançada leva até ela", async () => {
    const onGo = vi.fn();
    render(
      <OnboardingStepper items={itemsOf("itens", "destinos")} onGo={onGo} />,
    );

    await userEvent.click(stepButton("setores"));
    await userEvent.click(stepButton("destinos"));

    expect(onGo).toHaveBeenNthCalledWith(1, "setores");
    expect(onGo).toHaveBeenNthCalledWith(2, "destinos");
  });

  it("clicar na etapa atual não faz nada", async () => {
    const onGo = vi.fn();
    render(
      <OnboardingStepper items={itemsOf("turnos", "turnos")} onGo={onGo} />,
    );

    await userEvent.click(stepButton("turnos"));

    expect(onGo).not.toHaveBeenCalled();
  });

  it("etapa que ainda não dá para alcançar fica aria-disabled, fora do Tab e sem efeito ao clicar", async () => {
    const onGo = vi.fn();
    render(
      <OnboardingStepper items={itemsOf("turnos", "turnos")} onGo={onGo} />,
    );

    for (const step of ["itens", "destinos", "revisao", "convites"] as const) {
      const button = stepButton(step);
      expect(button).toHaveAttribute("aria-disabled", "true");
      expect(button).toHaveAttribute("tabindex", "-1");
      await userEvent.click(button);
    }
    // As alcançadas não são desativadas.
    expect(stepButton("setores")).not.toHaveAttribute("aria-disabled");
    expect(stepButton("turnos")).not.toHaveAttribute("aria-disabled");
    expect(onGo).not.toHaveBeenCalled();
  });

  it("o Tab percorre só as etapas alcançadas e depois sai da lista", async () => {
    render(
      <>
        <OnboardingStepper items={itemsOf("turnos", "turnos")} onGo={vi.fn()} />
        <button type="button">Depois</button>
      </>,
    );

    await userEvent.tab();
    expect(stepButton("setores")).toHaveFocus();
    await userEvent.tab();
    expect(stepButton("turnos")).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole("button", { name: "Depois" })).toHaveFocus();
  });

  it("Enter na etapa alcançada com o teclado também leva até ela", async () => {
    const onGo = vi.fn();
    render(<OnboardingStepper items={itemsOf("itens", "itens")} onGo={onGo} />);

    stepButton("setores").focus();
    await userEvent.keyboard("{Enter}");

    expect(onGo).toHaveBeenCalledWith("setores");
  });

  it("o anel e a linha são desenho: nada deles entra na árvore de acessibilidade", () => {
    const { container } = render(
      <OnboardingStepper items={itemsOf("turnos", "turnos")} onGo={vi.fn()} />,
    );

    for (const part of container.querySelectorAll(
      '[data-slot="onboarding-step-ring"], [data-slot="onboarding-step-line"]',
    )) {
      expect(part).toHaveAttribute("aria-hidden", "true");
    }
  });
});

describe("OnboardingStepper: movimento", () => {
  function ring(container: HTMLElement, step: SetupStep): HTMLElement {
    const node = container.querySelector<HTMLElement>(
      `[data-step="${step}"] [data-slot="onboarding-step-ring"]`,
    );
    if (!node) throw new Error(`sem anel em ${step}`);
    return node;
  }

  function mount(reduce: boolean) {
    restoreMedia = stubReducedMotion(reduce);
    const view = render(
      <MotionTree>
        <OnboardingStepper
          items={itemsOf("setores", "setores")}
          onGo={vi.fn()}
        />
      </MotionTree>,
    );
    const move = () =>
      view.rerender(
        <MotionTree>
          <OnboardingStepper
            items={itemsOf("turnos", "turnos")}
            onGo={vi.fn()}
          />
        </MotionTree>,
      );
    return { ...view, move };
  }

  it("na carga o anel já nasce no lugar: a atual visível, as outras apagadas (nada anima na hidratação)", () => {
    const { container } = mount(false);

    expect(ring(container, "setores").style.opacity).toBe("1");
    expect(ring(container, "turnos").style.opacity).toBe("0");
  });

  it("ao trocar de etapa o anel da nova aparece pela mola, passando por valores entre 0 e 1", async () => {
    const { container, move } = mount(false);

    const seen = await recordStyle(
      ring(container, "turnos"),
      "opacity",
      900,
      move,
    );

    const values = seen.map(Number);
    expect(values.some((value) => value > 0 && value < 1)).toBe(true);
    expect(values.at(-1)).toBe(1);
  });

  it("com movimento reduzido a troca é na hora: nenhum valor no meio", async () => {
    const { container, move } = mount(true);

    const seen = await recordStyle(
      ring(container, "turnos"),
      "opacity",
      500,
      move,
    );

    expect(seen.map(Number).every((value) => value === 0 || value === 1)).toBe(
      true,
    );
    expect(Number(seen.at(-1))).toBe(1);
  });
});
