import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";

import { PeriodSegmented } from "./PeriodSegmented";

function setup(props: Partial<ComponentProps<typeof PeriodSegmented>> = {}) {
  const onPeriod = vi.fn();
  render(<PeriodSegmented value="7" onPeriod={onPeriod} {...props} />);
  return { onPeriod };
}

describe("PeriodSegmented sobre o Segmented equal", () => {
  it("é um radiogroup 'Período' com as três opções e os nomes longos na barra", () => {
    setup();
    const group = screen.getByRole("radiogroup", { name: "Período" });
    expect(group).toHaveAttribute("data-layout", "equal");
    expect(
      screen.getByRole("radio", { name: "Últimos 7 dias" }),
    ).toHaveAttribute("aria-checked", "true");
    expect(
      screen.getByRole("radio", { name: "Últimos 30 dias" }),
    ).toBeVisible();
    expect(screen.getByRole("radio", { name: "Intervalo" })).toBeVisible();
    expect(screen.getAllByRole("radio")).toHaveLength(3);
  });

  it("no sheet os nomes e os rótulos são os curtos", () => {
    setup({ variant: "sheet", value: "30" });
    expect(screen.getByRole("radio", { name: "7 dias" })).toHaveTextContent(
      "7 dias",
    );
    expect(screen.getByRole("radio", { name: "30 dias" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(
      screen.queryByRole("radio", { name: "Últimos 7 dias" }),
    ).not.toBeInTheDocument();
  });

  it("escolher uma opção chama onPeriod com o período", async () => {
    const user = userEvent.setup();
    const { onPeriod } = setup();
    await user.click(screen.getByRole("radio", { name: "Últimos 30 dias" }));
    expect(onPeriod).toHaveBeenCalledWith("30");
    await user.click(screen.getByRole("radio", { name: "Intervalo" }));
    expect(onPeriod).toHaveBeenLastCalledWith("range");
  });

  it("na barra os rótulos não têm padding lateral: 'Últimos 30 dias' cabe no terço de 107px sem reticências", () => {
    setup();
    for (const radio of screen.getAllByRole("radio")) {
      expect(radio).toHaveClass("px-0");
      expect(radio).not.toHaveClass("px-1.5");
    }
  });

  it("no sheet os rótulos curtos mantêm o padding do Segmented", () => {
    setup({ variant: "sheet" });
    for (const radio of screen.getAllByRole("radio")) {
      expect(radio).not.toHaveClass("px-0");
    }
  });

  it("a barra tem 330px, fundo seg e rótulos de 14px", () => {
    setup();
    const group = screen.getByRole("radiogroup", { name: "Período" });
    expect(group).toHaveClass("w-[330px]", "h-11", "bg-seg");
    for (const radio of screen.getAllByRole("radio")) {
      expect(radio).toHaveClass("text-sm");
      expect(radio).not.toHaveClass("text-[15px]");
    }
  });

  it("o sheet ocupa 100% em fundo accent e os rótulos curtos têm 13px", () => {
    setup({ variant: "sheet" });
    const group = screen.getByRole("radiogroup", { name: "Período" });
    expect(group).toHaveClass("w-full", "h-11", "bg-accent");
    expect(group).not.toHaveClass("bg-seg");
    for (const radio of screen.getAllByRole("radio")) {
      expect(radio).toHaveClass("text-[13px]");
      expect(radio).not.toHaveClass("text-[15px]");
    }
  });

  it("o rótulo tem altura de linha natural nas duas peles (o text-* não derruba o leading)", () => {
    for (const variant of ["bar", "sheet"] as const) {
      const { unmount } = render(
        <PeriodSegmented value="7" onPeriod={vi.fn()} variant={variant} />,
      );
      for (const radio of screen.getAllByRole("radio")) {
        expect(radio).toHaveClass("leading-[normal]");
      }
      unmount();
    }
  });

  it("o alvo é de 44px em todas as larguras e o anel de foco vai só na pílula (barra e sheet)", () => {
    for (const variant of ["bar", "sheet"] as const) {
      const { unmount } = render(
        <PeriodSegmented value="7" onPeriod={vi.fn()} variant={variant} />,
      );
      for (const radio of screen.getAllByRole("radio")) {
        expect(radio).toHaveClass(
          "-my-1",
          "h-11",
          "focus-visible:ring-0",
          "focus-visible:outline-none",
          "after:inset-y-1",
          "after:rounded-full",
          "focus-visible:after:outline-solid",
          "focus-visible:after:outline-transparent",
          "focus-visible:after:ring-2",
          "focus-visible:after:ring-ring",
        );
        expect(radio).not.toHaveClass("focus-visible:ring-inset");
      }
      unmount();
    }
  });

  it("cada opção centraliza o texto", () => {
    setup();
    for (const radio of screen.getAllByRole("radio")) {
      expect(radio).toHaveClass("flex", "items-center", "justify-center");
    }
  });

  it("não desenha as datas do Intervalo mesmo com o Intervalo marcado", () => {
    setup({ value: "range" });
    expect(screen.getByRole("radio", { name: "Intervalo" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(screen.queryByLabelText("De")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Até")).not.toBeInTheDocument();
  });

  it("o thumb divide o trilho em três: 100%/N e posição pelo índice", () => {
    setup({ value: "30" });
    const thumb = document.querySelector<HTMLElement>(
      "[data-slot=sector-picker-thumb]",
    );
    expect(thumb).toHaveClass("w-[calc(100%/var(--n))]");
    expect(screen.getByRole("radiogroup", { name: "Período" })).toHaveStyle(
      "--n: 3",
    );
    expect(thumb?.style.getPropertyValue("--i")).toBe("1");
  });
});
