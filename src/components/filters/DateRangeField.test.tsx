import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DATE_DEBOUNCE_MS } from "@/features/handovers/limits";
import { DateRangeField, isCompleteIsoDate } from "./DateRangeField";

const TODAY = "2026-11-27";

function setup(
  props: Partial<{
    from: string;
    to: string;
    skin: "pill" | "card";
    maxDays: number | null;
    labels: { from: string; to: string };
  }> = {},
) {
  const onRange = vi.fn();
  const view = render(
    <DateRangeField
      from={props.from ?? "2026-11-20"}
      to={props.to ?? TODAY}
      today={TODAY}
      skin={props.skin ?? "pill"}
      maxDays={props.maxDays}
      labels={props.labels}
      onRange={onRange}
    />,
  );
  return { onRange, ...view };
}

function type(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

function wait(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe("isCompleteIsoDate", () => {
  it.each([
    ["2026-11-10", true],
    ["1000-01-01", true],
    ["2024-02-29", true],
    ["", false],
    ["2026-11", false],
    ["0002-11-10", false],
    ["0020-11-10", false],
    ["0202-11-10", false],
    ["0999-12-31", false],
    ["2026-02-30", false],
    ["2025-02-29", false],
    ["2026-1-1", false],
    ["20261-11-10", false],
    ["2026-13-01", false],
  ])("%j -> %s", (value, expected) => {
    expect(isCompleteIsoDate(value)).toBe(expected);
  });
});

describe("DateRangeField — estrutura e peles", () => {
  it("mostra as datas da URL, com max = hoje e sem min", () => {
    setup();
    for (const label of ["De", "Até"] as const) {
      const input = screen.getByLabelText(label);
      expect(input).toHaveAttribute("type", "date");
      expect(input).toHaveAttribute("max", TODAY);
      expect(input).not.toHaveAttribute("min");
    }
    expect(screen.getByLabelText("De")).toHaveValue("2026-11-20");
    expect(screen.getByLabelText("Até")).toHaveValue(TODAY);
  });

  it("pele pill: pílula de 44px em card, rótulo ao lado, 14px, anel no rótulo", () => {
    setup({ skin: "pill" });
    for (const label of ["De", "Até"]) {
      const field = screen.getByText(label).closest("label");
      expect(field).toHaveClass(
        "h-11",
        "rounded-full",
        "bg-card",
        "px-4",
        "gap-2.5",
        "focus-within:ring-2",
        "focus-within:ring-ring",
      );
      expect(field).not.toHaveClass("flex-col");
      expect(field?.querySelector("input")).toHaveClass("text-sm");
    }
  });

  it("pele card: cartão accent de raio 18 em grade de 2 colunas, rótulo acima, input de 16px, anel no rótulo", () => {
    setup({ skin: "card" });
    const group = screen.getByRole("group", { name: "Intervalo" });
    expect(group).toHaveClass("grid", "grid-cols-2", "gap-2");
    for (const label of ["De", "Até"]) {
      const field = screen.getByText(label).closest("label");
      expect(field).toHaveClass(
        "flex-col",
        "gap-1",
        "rounded-[18px]",
        "bg-accent",
        "px-3.5",
        "py-2.5",
        "focus-within:ring-2",
        "focus-within:ring-ring",
      );
      expect(field?.querySelector("input")).toHaveClass("text-base");
    }
  });

  it("o rótulo mono usa muted-foreground (contraste guardado em themeContrast)", () => {
    setup();
    expect(screen.getByText("De")).toHaveClass(
      "font-mono",
      "uppercase",
      "text-muted-foreground",
    );
  });
});

describe("DateRangeField — a pausa de digitação", () => {
  it("navega só depois da pausa, com as duas datas completas e em ordem", () => {
    const { onRange } = setup();
    type("De", "2026-11-10");
    wait(DATE_DEBOUNCE_MS - 1);
    expect(onRange).not.toHaveBeenCalled();
    wait(1);
    expect(onRange).toHaveBeenCalledTimes(1);
    expect(onRange).toHaveBeenCalledWith("2026-11-10", TODAY);
  });

  it("não navega a cada dígito: os anos intermediários do Chromium ficam no rascunho", () => {
    const { onRange } = setup();
    for (const partial of ["0002-11-10", "0020-11-10", "0202-11-10"]) {
      type("De", partial);
      wait(200);
    }
    wait(DATE_DEBOUNCE_MS * 2);
    expect(onRange).not.toHaveBeenCalled();
    expect(screen.getByLabelText("De")).toHaveValue("0202-11-10");
    type("De", "2026-11-10");
    wait(DATE_DEBOUNCE_MS);
    expect(onRange).toHaveBeenCalledTimes(1);
    expect(onRange).toHaveBeenCalledWith("2026-11-10", TODAY);
  });

  it("uma nova digitação reinicia a pausa", () => {
    const { onRange } = setup();
    type("De", "2026-11-10");
    wait(DATE_DEBOUNCE_MS - 100);
    type("De", "2026-11-11");
    wait(DATE_DEBOUNCE_MS - 100);
    expect(onRange).not.toHaveBeenCalled();
    wait(100);
    expect(onRange).toHaveBeenCalledTimes(1);
    expect(onRange).toHaveBeenCalledWith("2026-11-11", TODAY);
  });

  it("data apagada (vazia) não navega e o rascunho fica vazio", () => {
    const { onRange } = setup();
    type("De", "");
    wait(DATE_DEBOUNCE_MS * 2);
    expect(onRange).not.toHaveBeenCalled();
    expect(screen.getByLabelText("De")).toHaveValue("");
  });

  it("De depois de Até: a pausa não navega nem troca os campos", () => {
    const { onRange } = setup({ from: "2026-11-01", to: "2026-11-10" });
    type("De", "2026-11-15");
    wait(DATE_DEBOUNCE_MS * 2);
    expect(onRange).not.toHaveBeenCalled();
    expect(screen.getByLabelText("De")).toHaveValue("2026-11-15");
    expect(screen.getByLabelText("Até")).toHaveValue("2026-11-10");
  });

  it("Até no futuro: a pausa não navega (o campo só navega depois do blur, já cortado)", () => {
    const { onRange } = setup();
    type("Até", "2026-12-05");
    wait(DATE_DEBOUNCE_MS * 2);
    expect(onRange).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Até")).toHaveValue("2026-12-05");
  });

  it("De = Até é um dia, válido", () => {
    const { onRange } = setup();
    type("De", TODAY);
    wait(DATE_DEBOUNCE_MS);
    expect(onRange).toHaveBeenCalledWith(TODAY, TODAY);
  });

  it("a pausa não repete a navegação depois de enviada", () => {
    const { onRange } = setup();
    type("De", "2026-11-10");
    wait(DATE_DEBOUNCE_MS);
    wait(DATE_DEBOUNCE_MS * 3);
    expect(onRange).toHaveBeenCalledTimes(1);
  });

  it("desmontar cancela a pausa", () => {
    const { onRange, unmount } = setup();
    type("De", "2026-11-10");
    unmount();
    wait(DATE_DEBOUNCE_MS * 2);
    expect(onRange).not.toHaveBeenCalled();
  });
});

describe("DateRangeField — blur e Enter", () => {
  it("blur com De depois de Até ordena as pontas, mostra no campo e navega", () => {
    const { onRange } = setup({ from: "2026-11-01", to: "2026-11-10" });
    type("De", "2026-11-15");
    fireEvent.blur(screen.getByLabelText("De"));
    expect(onRange).toHaveBeenCalledTimes(1);
    expect(onRange).toHaveBeenCalledWith("2026-11-10", "2026-11-15");
    expect(screen.getByLabelText("De")).toHaveValue("2026-11-10");
    expect(screen.getByLabelText("Até")).toHaveValue("2026-11-15");
  });

  it("Enter faz o mesmo que o blur e cancela a pausa pendente", () => {
    const { onRange } = setup({ from: "2026-11-01", to: "2026-11-10" });
    type("De", "2026-11-05");
    fireEvent.keyDown(screen.getByLabelText("De"), { key: "Enter" });
    expect(onRange).toHaveBeenCalledTimes(1);
    expect(onRange).toHaveBeenCalledWith("2026-11-05", "2026-11-10");
    wait(DATE_DEBOUNCE_MS * 3);
    expect(onRange).toHaveBeenCalledTimes(1);
  });

  it("outra tecla não navega", () => {
    const { onRange } = setup({ from: "2026-11-01", to: "2026-11-10" });
    type("De", "2026-11-05");
    fireEvent.keyDown(screen.getByLabelText("De"), { key: "a" });
    expect(onRange).not.toHaveBeenCalled();
  });

  it("blur com a outra data incompleta não navega e não mexe nos campos", () => {
    const { onRange } = setup();
    type("Até", "");
    type("De", "2026-11-10");
    fireEvent.blur(screen.getByLabelText("De"));
    expect(onRange).not.toHaveBeenCalled();
    expect(screen.getByLabelText("De")).toHaveValue("2026-11-10");
    expect(screen.getByLabelText("Até")).toHaveValue("");
  });

  it("blur com ano parcial não navega", () => {
    const { onRange } = setup();
    type("De", "0202-11-10");
    fireEvent.blur(screen.getByLabelText("De"));
    expect(onRange).not.toHaveBeenCalled();
    expect(screen.getByLabelText("De")).toHaveValue("0202-11-10");
  });

  it("De no futuro é cortado em hoje no campo", () => {
    const { onRange } = setup();
    type("De", "2026-12-05");
    fireEvent.blur(screen.getByLabelText("De"));
    expect(onRange).toHaveBeenCalledWith(TODAY, TODAY);
    expect(screen.getByLabelText("De")).toHaveValue(TODAY);
    expect(screen.getByLabelText("Até")).toHaveValue(TODAY);
  });

  it("o intervalo inteiro no futuro vira hoje a hoje, nunca vai para a URL", () => {
    const { onRange } = setup();
    type("De", "2026-12-05");
    type("Até", "2026-12-10");
    fireEvent.blur(screen.getByLabelText("Até"));
    expect(onRange).toHaveBeenCalledTimes(1);
    expect(onRange).toHaveBeenCalledWith(TODAY, TODAY);
    expect(screen.getByLabelText("De")).toHaveValue(TODAY);
    expect(screen.getByLabelText("Até")).toHaveValue(TODAY);
  });

  it("Até no futuro é cortado em hoje", () => {
    const { onRange } = setup({ to: "2026-11-25" });
    type("Até", "2026-12-05");
    fireEvent.blur(screen.getByLabelText("Até"));
    expect(onRange).toHaveBeenCalledWith("2026-11-20", TODAY);
    expect(screen.getByLabelText("Até")).toHaveValue(TODAY);
  });

  it("93 dias passam inteiros; 94 cortam o início no campo (a mesma função do servidor)", () => {
    const { onRange } = setup();
    type("De", "2026-08-27");
    fireEvent.blur(screen.getByLabelText("De"));
    expect(onRange).toHaveBeenLastCalledWith("2026-08-27", TODAY);
    expect(screen.getByLabelText("De")).toHaveValue("2026-08-27");

    type("De", "2026-08-26");
    fireEvent.blur(screen.getByLabelText("De"));
    expect(screen.getByLabelText("De")).toHaveValue("2026-08-27");
  });

  it("um intervalo longo corta o início no campo e navega com o corte", () => {
    const { onRange } = setup();
    type("De", "2026-06-01");
    fireEvent.blur(screen.getByLabelText("De"));
    expect(onRange).toHaveBeenCalledTimes(1);
    expect(onRange).toHaveBeenCalledWith("2026-08-27", TODAY);
    expect(screen.getByLabelText("De")).toHaveValue("2026-08-27");
  });

  it("URL já cortada com De alargado: volta ao valor cortado e não navega de novo", () => {
    const { onRange } = setup({ from: "2026-08-27", to: TODAY });
    type("De", "2026-08-01");
    fireEvent.blur(screen.getByLabelText("De"));
    expect(screen.getByLabelText("De")).toHaveValue("2026-08-27");
    expect(onRange).not.toHaveBeenCalled();
  });

  it("blur sem mudança não navega", () => {
    const { onRange } = setup();
    fireEvent.blur(screen.getByLabelText("De"));
    expect(onRange).not.toHaveBeenCalled();
  });
});

describe("DateRangeField — a URL manda", () => {
  it("quando a URL muda, o rascunho acompanha sem remontar o campo", () => {
    const onRange = vi.fn();
    const view = (from: string, to: string) => (
      <DateRangeField
        from={from}
        to={to}
        today={TODAY}
        skin="pill"
        onRange={onRange}
      />
    );
    const { rerender } = render(view("2026-11-01", "2026-11-10"));
    const input = screen.getByLabelText("De");
    type("De", "2026-11-03");

    // O servidor corrigiu o intervalo: o campo mostra o corrigido, o mesmo elemento.
    rerender(view("2026-08-27", TODAY));
    expect(screen.getByLabelText("De")).toBe(input);
    expect(input).toHaveValue("2026-08-27");
    expect(screen.getByLabelText("Até")).toHaveValue(TODAY);
  });

  it("depois da resposta da URL a pausa não manda a mesma data de novo", () => {
    const onRange = vi.fn();
    const view = (from: string, to: string) => (
      <DateRangeField
        from={from}
        to={to}
        today={TODAY}
        skin="pill"
        onRange={onRange}
      />
    );
    const { rerender } = render(view("2026-11-01", "2026-11-10"));
    type("De", "2026-11-03");
    wait(DATE_DEBOUNCE_MS);
    expect(onRange).toHaveBeenCalledTimes(1);
    rerender(view("2026-11-03", "2026-11-10"));
    wait(DATE_DEBOUNCE_MS * 3);
    expect(onRange).toHaveBeenCalledTimes(1);
  });
});

describe("DateRangeField — maxDays", () => {
  it("padrão: 94 dias cortam o início em 93 (o de Passagens)", () => {
    const { onRange } = setup();
    type("De", "2026-08-26");
    fireEvent.blur(screen.getByLabelText("De"));
    expect(onRange).toHaveBeenCalledWith("2026-08-27", TODAY);
    expect(screen.getByLabelText("De")).toHaveValue("2026-08-27");
  });

  it("maxDays null: mais de 200 dias passam inteiros no blur e vão para a URL", () => {
    const { onRange } = setup({ maxDays: null });
    type("De", "2026-05-11");
    fireEvent.blur(screen.getByLabelText("De"));
    expect(onRange).toHaveBeenCalledTimes(1);
    expect(onRange).toHaveBeenCalledWith("2026-05-11", TODAY);
    expect(screen.getByLabelText("De")).toHaveValue("2026-05-11");
    expect(screen.getByLabelText("Até")).toHaveValue(TODAY);
  });

  it("maxDays null: a pausa de digitação também navega com o intervalo longo", () => {
    const { onRange } = setup({ maxDays: null });
    type("De", "2026-01-05");
    wait(DATE_DEBOUNCE_MS);
    expect(onRange).toHaveBeenCalledWith("2026-01-05", TODAY);
  });

  it("maxDays null ainda ordena as pontas e corta o futuro", () => {
    const { onRange } = setup({
      maxDays: null,
      from: "2026-11-01",
      to: "2026-11-10",
    });
    type("De", "2026-11-15");
    fireEvent.blur(screen.getByLabelText("De"));
    expect(onRange).toHaveBeenLastCalledWith("2026-11-10", "2026-11-15");

    type("Até", "2026-12-05");
    fireEvent.blur(screen.getByLabelText("Até"));
    expect(onRange).toHaveBeenLastCalledWith("2026-11-10", TODAY);
    expect(screen.getByLabelText("Até")).toHaveValue(TODAY);
  });

  it("maxDays null: o intervalo inteiro no futuro vira hoje a hoje, nunca vai para a URL", () => {
    const { onRange } = setup({ maxDays: null });
    type("De", "2026-12-05");
    type("Até", "2026-12-10");
    fireEvent.blur(screen.getByLabelText("Até"));
    expect(onRange).toHaveBeenCalledTimes(1);
    expect(onRange).toHaveBeenCalledWith(TODAY, TODAY);
  });

  it("maxDays 30: 30 dias passam inteiros e 31 cortam o início", () => {
    const { onRange } = setup({ maxDays: 30 });
    type("De", "2026-10-29");
    fireEvent.blur(screen.getByLabelText("De"));
    expect(onRange).toHaveBeenLastCalledWith("2026-10-29", TODAY);
    expect(screen.getByLabelText("De")).toHaveValue("2026-10-29");

    type("De", "2026-10-28");
    fireEvent.blur(screen.getByLabelText("De"));
    expect(screen.getByLabelText("De")).toHaveValue("2026-10-29");
  });
});

describe("DateRangeField — labels", () => {
  it("o padrão é De e Até", () => {
    setup();
    expect(screen.getByText("De")).toBeInTheDocument();
    expect(screen.getByText("Até")).toBeInTheDocument();
  });

  it("labels troca os rótulos dos dois campos e o resto fica igual", () => {
    const { onRange } = setup({
      labels: { from: "Entregue de", to: "Entregue até" },
    });
    expect(screen.getByLabelText("Entregue de")).toHaveValue("2026-11-20");
    expect(screen.getByLabelText("Entregue até")).toHaveValue(TODAY);
    expect(screen.queryByLabelText("De")).toBeNull();
    expect(screen.queryByLabelText("Até")).toBeNull();
    expect(
      screen.getByRole("group", { name: "Intervalo" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Entregue de")).toHaveClass(
      "font-mono",
      "uppercase",
      "text-muted-foreground",
    );

    type("Entregue de", "2026-11-10");
    wait(DATE_DEBOUNCE_MS);
    expect(onRange).toHaveBeenCalledTimes(1);
    expect(onRange).toHaveBeenCalledWith("2026-11-10", TODAY);
  });

  it("os rótulos novos valem nas duas peles", () => {
    setup({
      skin: "card",
      labels: { from: "Entregue de", to: "Entregue até" },
    });
    const field = screen.getByText("Entregue até").closest("label");
    expect(field).toHaveClass("flex-col", "rounded-[18px]", "bg-accent");
    expect(field?.querySelector("input")).toHaveValue(TODAY);
  });
});
