import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ChipGroup } from "./ChipGroup";

const OPTIONS = [
  { value: "all", label: "Todos os status" },
  { value: "open", label: "Abertas" },
  { value: "stale", label: "Não canceladas" },
];

function group(size?: "md" | "sm", onChange = vi.fn()) {
  return render(
    <ChipGroup
      label="Status"
      value="open"
      options={OPTIONS}
      onChange={onChange}
      size={size}
    />,
  );
}

describe("ChipGroup size", () => {
  it("o padrão é md: 44 de altura em todas as larguras e nenhuma área de toque extra", () => {
    group();
    for (const radio of screen.getAllByRole("radio")) {
      expect(radio).toHaveClass("h-11", "min-w-11");
      expect(radio).not.toHaveClass("h-10");
      expect(radio.className).not.toMatch(/after:/);
    }
  });

  it("md explícito é igual ao padrão (Passagens não muda)", () => {
    group("md");
    for (const radio of screen.getAllByRole("radio")) {
      expect(radio).toHaveClass("h-11", "min-w-11");
      expect(radio.className).not.toMatch(/after:/);
    }
  });

  it("sm: 40 em md+ e 44 visuais abaixo de 860 (T7), sem área de toque por ::after", () => {
    group("sm");
    for (const radio of screen.getAllByRole("radio")) {
      expect(radio).toHaveClass(
        "h-10",
        "min-w-10",
        "max-md:h-11",
        "max-md:min-w-11",
      );
      expect(radio).not.toHaveClass("h-11");
      expect(radio).not.toHaveClass("min-w-11");
      expect(radio.className).not.toMatch(/after:/);
    }
  });

  it("sm mantém a forma, o corpo, o foco e as cores de marcado do md", () => {
    group("sm");
    const checked = screen.getByRole("radio", { name: "Abertas" });
    const other = screen.getByRole("radio", { name: "Todos os status" });
    expect(checked).toBeChecked();
    for (const radio of [checked, other]) {
      expect(radio).toHaveClass(
        "rounded-full",
        "px-4",
        "font-heading",
        "text-sm",
        "font-bold",
        "focus-visible:outline-solid",
        "focus-visible:ring-2",
        "focus-visible:ring-ring",
      );
    }
    expect(checked).toHaveClass("bg-primary", "text-primary-foreground");
    expect(other).toHaveClass("bg-accent", "text-foreground");
  });

  it("sm continua apertando com o PressButton", () => {
    group("sm");
    for (const radio of screen.getAllByRole("radio")) {
      expect(radio).toHaveAttribute("data-press", "motion");
    }
  });

  it("sm: escolher um chip chama onChange com o valor", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    group("sm", onChange);
    await user.click(screen.getByRole("radio", { name: "Não canceladas" }));
    expect(onChange).toHaveBeenCalledWith("stale");
  });

  it("sm sem opções deixa o grupo vazio; nome longo mantém o chip inteiro e marcado", () => {
    const { rerender } = render(
      <ChipGroup
        label="Quem criou"
        value="todas"
        options={[]}
        onChange={vi.fn()}
        size="sm"
      />,
    );
    expect(
      screen.getByRole("radiogroup", { name: "Quem criou" }),
    ).toBeEmptyDOMElement();

    const long =
      "Ana Teste Bruno Teste Carla Teste Diego Teste Ana Teste Bruno Teste Carla Teste";
    rerender(
      <ChipGroup
        label="Quem criou"
        value="long"
        options={[{ value: "long", label: long }]}
        onChange={vi.fn()}
        size="sm"
      />,
    );
    expect(screen.getByRole("radio", { name: long })).toBeChecked();
  });
});
