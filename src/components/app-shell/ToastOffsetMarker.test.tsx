import { render } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  TOAST_OFFSET_VAR,
  TOAST_OFFSET_WITH_BAR,
  ToastOffsetMarker,
} from "@/components/app-shell/ToastOffsetMarker";

type Entry = { contentRect: { width: number; height: number } };

// O jsdom não tem ResizeObserver: o stub guarda quem foi observado e deixa o teste disparar a medida.
let observers: FakeObserver[] = [];

class FakeObserver {
  observed: Element[] = [];
  disconnected = false;
  constructor(private readonly callback: (entries: Entry[]) => void) {
    observers.push(this);
  }
  observe(element: Element) {
    this.observed.push(element);
  }
  disconnect() {
    this.disconnected = true;
  }
  unobserve() {}
  fire(...boxes: { width: number; height: number }[]) {
    this.callback(boxes.map((contentRect) => ({ contentRect })));
  }
}

function offset(): string {
  return document.documentElement.style.getPropertyValue(TOAST_OFFSET_VAR);
}

function mountInBar() {
  return render(
    <div data-testid="bar">
      <ToastOffsetMarker />
    </div>,
  );
}

beforeEach(() => {
  observers = [];
  vi.stubGlobal("ResizeObserver", FakeObserver);
  document.documentElement.style.removeProperty(TOAST_OFFSET_VAR);
});

afterEach(() => {
  vi.unstubAllGlobals();
  document.documentElement.style.removeProperty(TOAST_OFFSET_VAR);
});

describe("ToastOffsetMarker", () => {
  it("observa a caixa do pai (a barra) e não grava nada antes da primeira medida", () => {
    const view = mountInBar();

    expect(observers).toHaveLength(1);
    expect(observers[0]?.observed).toEqual([view.getByTestId("bar")]);
    expect(offset()).toBe("");
  });

  it("barra com caixa: o toast sobe para 96px", () => {
    mountInBar();

    observers[0]?.fire({ width: 358, height: 64 });

    expect(TOAST_OFFSET_WITH_BAR).toBe("96px");
    expect(offset()).toBe("96px");
  });

  it("barra escondida (caixa 0×0, o display:none do desktop largo): a variável é apagada", () => {
    mountInBar();
    observers[0]?.fire({ width: 358, height: 64 });

    observers[0]?.fire({ width: 0, height: 0 });

    expect(offset()).toBe("");
  });

  it("altura 0 ou largura 0 sozinhas também contam como sem caixa", () => {
    mountInBar();

    observers[0]?.fire({ width: 358, height: 0 });
    expect(offset()).toBe("");
    observers[0]?.fire({ width: 0, height: 64 });
    expect(offset()).toBe("");
  });

  it("acompanha o aparece-some-aparece da barra (virar o celular, reabrir a sidebar)", () => {
    mountInBar();

    observers[0]?.fire({ width: 358, height: 64 });
    observers[0]?.fire({ width: 0, height: 0 });
    observers[0]?.fire({ width: 920, height: 64 });

    expect(offset()).toBe("96px");
  });

  it("vale a última medida quando chegam várias juntas", () => {
    mountInBar();

    observers[0]?.fire({ width: 0, height: 0 }, { width: 358, height: 64 });

    expect(offset()).toBe("96px");
  });

  it("sem nenhuma medida na entrega, a variável fica como estava (nada grava)", () => {
    mountInBar();

    observers[0]?.fire();

    expect(offset()).toBe("");
  });

  it("ao desmontar (a troca de rota que entrega o turno) para de observar e o toast desce para 24px", () => {
    const view = mountInBar();
    observers[0]?.fire({ width: 358, height: 64 });
    expect(offset()).toBe("96px");

    view.unmount();

    expect(observers[0]?.disconnected).toBe(true);
    expect(offset()).toBe("");
  });

  it("sem ResizeObserver no ambiente não quebra e não grava nada", () => {
    vi.stubGlobal("ResizeObserver", undefined);

    expect(() => mountInBar()).not.toThrow();
    expect(offset()).toBe("");
  });

  it("no servidor é só um <span hidden>, igual ao primeiro render do cliente (nada de largura no render)", () => {
    const markup = renderToStaticMarkup(<ToastOffsetMarker />);

    expect(markup).toBe(
      '<span hidden="" data-slot="toast-offset-marker"></span>',
    );
    expect(offset()).toBe("");
  });
});
