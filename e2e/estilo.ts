import type { Locator, Page } from "@playwright/test";

import { THEME_STORAGE_KEY } from "@/lib/theme";

import {
  contrastRatio,
  flattenBackground,
  parseCssColor,
  type RingStyle,
} from "../test/styleProbe";

// Leituras da página para as provas de estilo do E2E (spec §9). A parte pura (cor, composição, contraste, anel) está em
// test/styleProbe.ts, com teste no Vitest; aqui só o que depende do navegador.

/** O valor de um token de cor como o navegador o resolve (`rgb(…)`/`rgba(…)`), na página e no tema de agora. */
export async function tokenColor(page: Page, token: string): Promise<string> {
  return page.evaluate((name) => {
    const probe = document.createElement("span");
    probe.style.color = `var(${name})`;
    document.body.append(probe);
    const value = getComputedStyle(probe).color;
    probe.remove();
    return value;
  }, token);
}

/** Grava o tema no localStorage; vale no próximo carregamento (o tema é lido antes da primeira pintura). */
export async function setStoredTheme(
  page: Page,
  theme: "dark" | "light",
): Promise<void> {
  await page.evaluate(
    ([key, value]) => localStorage.setItem(key, value),
    [THEME_STORAGE_KEY, theme],
  );
}

/** O contraste do texto do elemento contra o fundo real (as camadas de fundo até a raiz, compostas). */
export async function contrastOf(target: Locator): Promise<number> {
  const probe = await target.evaluate((element) => {
    const layers: string[] = [];
    for (let node: Element | null = element; node; node = node.parentElement) {
      layers.push(getComputedStyle(node).backgroundColor);
    }
    return { color: getComputedStyle(element).color, layers };
  });
  return contrastRatio(
    parseCssColor(probe.color),
    flattenBackground(probe.layers),
  );
}

/** O que o campo mostra no foco: a sombra e o contorno computados (o campo precisa estar com o foco). */
export async function ringOf(target: Locator): Promise<RingStyle> {
  return target.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      boxShadow: style.boxShadow,
      outlineStyle: style.outlineStyle,
      outlineWidth: style.outlineWidth,
      outlineColor: style.outlineColor,
    };
  });
}

/** Quantos px faltam entre a borda de baixo do elemento e a de baixo da janela (o toast: 24 ou 96). */
export async function distanceFromBottom(target: Locator): Promise<number> {
  return target.evaluate(
    (element) => window.innerHeight - element.getBoundingClientRect().bottom,
  );
}

/**
 * O anel de foco aparece: um `box-shadow` visível (do elemento ou do `::after`) ou um contorno com largura. Sem foco devolve
 * `false`. É a prova genérica (qualquer anel conta); a cor e a largura de cada peça são do `themeContrast` e do `hasRing`.
 */
export async function focusRingVisible(target: Locator): Promise<boolean> {
  return target.evaluate((element) => {
    const visibleShadow = (shadow: string) =>
      shadow !== "none" &&
      shadow
        .replaceAll("rgba(0, 0, 0, 0) 0px 0px 0px 0px", "")
        .replace(/[,\s]/g, "") !== "";
    const own = getComputedStyle(element);
    const after = getComputedStyle(element, "::after");
    return (
      visibleShadow(own.boxShadow) ||
      visibleShadow(after.boxShadow) ||
      (own.outlineStyle !== "none" && Number.parseFloat(own.outlineWidth) > 0)
    );
  });
}
