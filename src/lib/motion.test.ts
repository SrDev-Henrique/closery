import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import {
  CARD_DRAG_OPACITY,
  CARD_PENDING,
  COLOR_FADE,
  chevronMotion,
  dialogMotion,
  knobTransition,
  MOTION_DEFAULT_TRANSITION,
  MOTION_DURATION,
  MOTION_EASE,
  MOTION_MAX_SECONDS,
  MOTION_SPRING,
  overlayMotion,
  PENDING_OPACITY,
  PRESS_SCALE,
  PRESS_SCALE_COUNTER,
  PRESS_SCALE_ICON,
  pendingTransition,
  popupMotion,
  sheetMotion,
  stepperLineTransition,
  stepperRingTransition,
  tooltipMotion,
} from "./motion";

// Os tokens e os presets de movimento (emenda do Motion, ui-rules §9): curtos, saída mais curta que a
// entrada, e o ramo reduzido de cada preset sem deslize nem escala.

const REDUCED_FADE = {
  duration: MOTION_DURATION.instant,
  ease: MOTION_EASE.out,
};
const EXIT = { duration: MOTION_DURATION.exit, ease: MOTION_EASE.in };
const FADE_ONLY = {
  initial: { opacity: 0 },
  open: { opacity: 1, transition: REDUCED_FADE },
  closed: { opacity: 0, transition: REDUCED_FADE },
};

describe("tokens de movimento", () => {
  it("toda duração é positiva e cabe no teto (curto)", () => {
    for (const [name, seconds] of Object.entries(MOTION_DURATION)) {
      expect(seconds, name).toBeGreaterThan(0);
      expect(seconds, name).toBeLessThanOrEqual(MOTION_MAX_SECONDS);
    }
  });

  it("toda mola cabe no teto e tem pouca ou nenhuma sobra", () => {
    for (const [name, spring] of Object.entries(MOTION_SPRING)) {
      expect(spring.type, name).toBe("spring");
      expect(spring.visualDuration, name).toBeGreaterThan(0);
      expect(spring.visualDuration, name).toBeLessThanOrEqual(
        MOTION_MAX_SECONDS,
      );
      expect(spring.bounce, name).toBeGreaterThanOrEqual(0);
      expect(spring.bounce, name).toBeLessThanOrEqual(0.25);
    }
  });

  it("a saída é mais curta que a entrada (do painel e do véu)", () => {
    expect(MOTION_DURATION.exit).toBeLessThan(
      MOTION_SPRING.panel.visualDuration,
    );
    expect(MOTION_DURATION.exit).toBeLessThan(MOTION_DURATION.base);
  });

  it("as curvas são cubic-bezier com x entre 0 e 1", () => {
    for (const [name, curve] of Object.entries(MOTION_EASE)) {
      expect(curve, name).toHaveLength(4);
      for (const x of [curve[0], curve[2]]) {
        expect(x, name).toBeGreaterThanOrEqual(0);
        expect(x, name).toBeLessThanOrEqual(1);
      }
    }
  });

  it("o aperto encolhe pouco: de 0,95 a 1 (sem chegar a 1)", () => {
    expect(PRESS_SCALE).toBeGreaterThanOrEqual(0.95);
    expect(PRESS_SCALE).toBeLessThan(1);
  });

  it("o aperto do botão só de ícone é mais fundo que o do botão com texto, mas ainda curto (0,9 a 1)", () => {
    expect(PRESS_SCALE_ICON).toBe(0.94);
    expect(PRESS_SCALE_ICON).toBeLessThan(PRESS_SCALE);
    expect(PRESS_SCALE_ICON).toBeGreaterThanOrEqual(0.9);
  });

  it("o aperto dos botões − e + do contador é o mais fundo (0,9): o alvo é só o número, e o retorno tem que se ver", () => {
    expect(PRESS_SCALE_COUNTER).toBe(0.9);
    expect(PRESS_SCALE_COUNTER).toBeLessThan(PRESS_SCALE_ICON);
    expect(PRESS_SCALE_COUNTER).toBeLessThan(PRESS_SCALE);
    // O PressButton só aceita (0, 1]: um valor fora disso cairia no PRESS_SCALE sem aviso.
    expect(PRESS_SCALE_COUNTER).toBeGreaterThan(0);
    expect(PRESS_SCALE_COUNTER).toBeLessThanOrEqual(1);
  });

  it("a transição padrão e a troca de cor são tweens dos tokens", () => {
    expect(MOTION_DEFAULT_TRANSITION).toEqual({
      duration: MOTION_DURATION.base,
      ease: MOTION_EASE.out,
    });
    expect(COLOR_FADE).toEqual({
      duration: MOTION_DURATION.fade,
      ease: MOTION_EASE.inOut,
    });
  });

  it("o módulo é puro: do Motion, só tipos", () => {
    const source = readFileSync(join(import.meta.dirname, "motion.ts"), "utf8");
    expect(source.match(/^import .*$/gm) ?? []).toEqual([
      'import type { Transition } from "motion/react";',
    ]);
  });
});

describe("sheetMotion", () => {
  it.each([
    ["right", { x: 40 }, { x: 0 }],
    ["left", { x: -40 }, { x: 0 }],
    ["top", { y: -40 }, { y: 0 }],
    ["bottom", { y: 40 }, { y: 0 }],
  ] as const)("painel à %s: chega de 40px com fade e sai pelo mesmo lado", (side, away, home) => {
    const preset = sheetMotion(side, "sheet", false);
    expect(preset.initial).toEqual({ ...away, opacity: 0 });
    expect(preset.open).toEqual({
      ...home,
      opacity: 1,
      transition: {
        default: MOTION_SPRING.panel,
        opacity: { duration: MOTION_DURATION.fast, ease: MOTION_EASE.out },
      },
    });
    expect(preset.closed).toEqual({ ...away, opacity: 0, transition: EXIT });
  });

  it.each([
    ["left", "-105%"],
    ["right", "105%"],
  ] as const)("gaveta à %s: vem da borda (%s), opaca, e sai com fade (a opacidade é o que o Base UI espera)", (side, away) => {
    const preset = sheetMotion(side, "drawer", false);
    expect(preset.initial).toEqual({ x: away, opacity: 1 });
    expect(preset.open).toMatchObject({ x: "0%", opacity: 1 });
    expect(preset.closed).toEqual({ x: away, opacity: 0, transition: EXIT });
  });

  it("gaveta em cima ou embaixo anda no y", () => {
    expect(sheetMotion("top", "drawer", false).initial).toEqual({
      y: "-105%",
      opacity: 1,
    });
    expect(sheetMotion("bottom", "drawer", false).closed).toMatchObject({
      y: "105%",
      opacity: 0,
    });
  });

  it.each([
    "top",
    "right",
    "bottom",
    "left",
  ] as const)("com movimento reduzido (%s): só o fade curto, sem x nem y", (side) => {
    expect(sheetMotion(side, "sheet", true)).toEqual(FADE_ONLY);
    expect(sheetMotion(side, "drawer", true)).toEqual(FADE_ONLY);
  });
});

describe("overlayMotion", () => {
  it("o véu entra em fade e sai mais rápido", () => {
    expect(overlayMotion(false)).toEqual({
      initial: { opacity: 0 },
      open: {
        opacity: 1,
        transition: { duration: MOTION_DURATION.base, ease: MOTION_EASE.out },
      },
      closed: { opacity: 0, transition: EXIT },
    });
  });

  it("com movimento reduzido, o fade curto", () => {
    expect(overlayMotion(true)).toEqual(FADE_ONLY);
  });
});

describe("dialogMotion", () => {
  it("o painel sobe 8px com fade: entra pela mola do painel (a opacidade num fade curto) e sai pela opacidade", () => {
    const preset = dialogMotion(false);
    expect(preset.initial).toEqual({ opacity: 0, y: 8 });
    expect(preset.open).toEqual({
      opacity: 1,
      y: 0,
      transition: {
        default: MOTION_SPRING.panel,
        opacity: { duration: MOTION_DURATION.fast, ease: MOTION_EASE.out },
      },
    });
    expect(preset.closed).toEqual({ opacity: 0, y: 8, transition: EXIT });
  });

  it("só anda no y e pouco: nada de x nem de escala", () => {
    const { initial, open, closed } = dialogMotion(false);
    for (const target of [initial, open, closed]) {
      expect(target).not.toHaveProperty("x");
      expect(target).not.toHaveProperty("scale");
    }
    expect(Math.abs(initial.y as number)).toBeLessThanOrEqual(8);
  });

  it("a saída é mais curta que a entrada e as duas cabem no teto (o Base UI espera a opacidade para desmontar)", () => {
    const { open, closed } = dialogMotion(false);
    const enter = (open.transition as { opacity: { duration: number } }).opacity
      .duration;
    const exit = (closed.transition as { duration: number }).duration;
    expect(exit).toBeGreaterThan(0);
    expect(exit).toBeLessThanOrEqual(MOTION_MAX_SECONDS);
    expect(enter).toBeLessThanOrEqual(MOTION_MAX_SECONDS);
  });

  it("com movimento reduzido, só o fade curto (sem y)", () => {
    const preset = dialogMotion(true);
    expect(preset).toEqual(FADE_ONLY);
    expect(preset.initial).not.toHaveProperty("y");
  });
});

describe("popupMotion", () => {
  it("o popup entra crescendo de 0,96 com fade, pela mola do painel, e sai pela opacidade", () => {
    const preset = popupMotion(false);
    expect(preset.initial).toEqual({ opacity: 0, scale: 0.96 });
    expect(preset.open).toEqual({
      opacity: 1,
      scale: 1,
      transition: {
        default: MOTION_SPRING.panel,
        opacity: { duration: MOTION_DURATION.fast, ease: MOTION_EASE.out },
      },
    });
    expect(preset.closed).toEqual({
      opacity: 0,
      scale: 0.96,
      transition: EXIT,
    });
  });

  it("a saída é mais curta que a entrada (o Base UI espera a opacidade para desmontar)", () => {
    const { open, closed } = popupMotion(false);
    const enter = (open.transition as { opacity: { duration: number } }).opacity
      .duration;
    const exit = (closed.transition as { duration: number }).duration;
    expect(exit).toBeGreaterThan(0);
    expect(exit).toBeLessThanOrEqual(MOTION_MAX_SECONDS);
    expect(enter).toBeLessThanOrEqual(MOTION_MAX_SECONDS);
  });

  it("com movimento reduzido, só o fade curto (sem escala nem mola)", () => {
    expect(popupMotion(true)).toEqual(FADE_ONLY);
  });
});

describe("chevronMotion", () => {
  it("fechado fica em 0°; aberto gira 180° pela mola do painel", () => {
    expect(chevronMotion(false, false)).toEqual({
      animate: { rotate: 0 },
      transition: MOTION_SPRING.panel,
    });
    expect(chevronMotion(true, false)).toEqual({
      animate: { rotate: 180 },
      transition: MOTION_SPRING.panel,
    });
  });

  it("com movimento reduzido, a troca é na hora (duração zero, sem mola)", () => {
    expect(chevronMotion(true, true)).toEqual({
      animate: { rotate: 180 },
      transition: { duration: 0 },
    });
    expect(chevronMotion(false, true).animate).toEqual({ rotate: 0 });
  });
});

describe("tooltipMotion", () => {
  it.each([
    ["top", { y: 4 }],
    ["bottom", { y: -4 }],
    ["left", { x: 4 }],
    ["inline-start", { x: 4 }],
    ["right", { x: -4 }],
    ["inline-end", { x: -4 }],
  ] as const)("à %s: sai do gatilho (4px) crescendo de 0,96 até o lugar", (side, offset) => {
    const preset = tooltipMotion(side, false);
    expect(preset.initial).toEqual({ opacity: 0, scale: 0.96, ...offset });
    expect(preset.animate).toEqual({
      opacity: 1,
      scale: 1,
      x: 0,
      y: 0,
      transition: { duration: MOTION_DURATION.base, ease: MOTION_EASE.out },
    });
  });

  it("com movimento reduzido, só o fade curto (sem deslocamento nem escala)", () => {
    expect(tooltipMotion("top", true)).toEqual({
      initial: { opacity: 0 },
      animate: { opacity: 1, transition: REDUCED_FADE },
    });
  });
});

describe("a área pendente (lista e paginação esperando o servidor)", () => {
  it("escurece até .6 com um tween curto, dentro do teto", () => {
    expect(PENDING_OPACITY).toBe(0.6);
    expect(pendingTransition(false)).toEqual({
      duration: MOTION_DURATION.fast,
      ease: MOTION_EASE.out,
    });
    expect(MOTION_DURATION.fast).toBeLessThanOrEqual(MOTION_MAX_SECONDS);
  });

  it("com movimento reduzido a opacidade troca na hora, sem tween", () => {
    expect(pendingTransition(true)).toEqual({ duration: 0 });
  });
});

describe("knobTransition (o botão do SwitchRow)", () => {
  it("é a mola knob, dentro do teto de movimento", () => {
    expect(knobTransition(false)).toBe(MOTION_SPRING.knob);
    expect(MOTION_SPRING.knob.visualDuration).toBeLessThanOrEqual(
      MOTION_MAX_SECONDS,
    );
  });

  it("com movimento reduzido o botão chega na hora, sem mola", () => {
    expect(knobTransition(true)).toEqual({ duration: 0 });
  });
});

describe("o stepper da Configuração (anel e linha de progresso)", () => {
  it("o anel é a mola thumb, dentro do teto; reduzido, troca na hora", () => {
    expect(stepperRingTransition(false)).toBe(MOTION_SPRING.thumb);
    expect(stepperRingTransition(true)).toEqual({ duration: 0 });
  });

  it("a linha preenche por um tween do teto, escalonado por trecho, com um limite de degraus", () => {
    const first = stepperLineTransition(0, false);
    const third = stepperLineTransition(2, false);
    const last = stepperLineTransition(4, false);

    expect(first).toMatchObject({
      duration: MOTION_DURATION.fade,
      ease: MOTION_EASE.out,
      delay: 0,
    });
    expect(MOTION_DURATION.fade).toBeLessThanOrEqual(MOTION_MAX_SECONDS);
    expect((third as { delay: number }).delay).toBeGreaterThan(0);
    // O trecho 4 não espera mais que o 3: o atraso tem teto.
    expect((last as { delay: number }).delay).toBe(
      (stepperLineTransition(3, false) as { delay: number }).delay,
    );
  });

  it("com movimento reduzido a linha preenche na hora, sem atraso", () => {
    expect(stepperLineTransition(3, true)).toEqual({ duration: 0 });
  });
});

describe("CARD_PENDING", () => {
  it("o cartão em voo fica mais apagado que a lista pendente e encolhe pouco", () => {
    expect(CARD_PENDING.opacity).toBeGreaterThan(0.5);
    expect(CARD_PENDING.opacity).toBeLessThan(PENDING_OPACITY);
    expect(CARD_PENDING.scale).toBeGreaterThanOrEqual(0.95);
    expect(CARD_PENDING.scale).toBeLessThan(1);
  });

  it("o cartão arrastado fica mais apagado que o em voo (.4), para o arrasto se ver", () => {
    expect(CARD_DRAG_OPACITY).toBeGreaterThan(0.3);
    expect(CARD_DRAG_OPACITY).toBeLessThan(CARD_PENDING.opacity);
  });
});
