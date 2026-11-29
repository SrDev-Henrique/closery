import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Segmented } from "./segmented";

const OPTIONS = [
  { id: "uld", name: "ULD", label: "ULD", color: "lilac" as const },
  { id: "carga", name: "Carga", label: "Carga", color: "peach" as const },
  { id: "todos", name: "Todos os setores", label: "Todos", color: null },
];

describe("Segmented (layout equal)", () => {
  it("é um radiogroup com os nomes acessíveis e os rótulos visíveis", () => {
    render(
      <Segmented
        options={OPTIONS}
        value="uld"
        onValueChange={vi.fn()}
        label="Setor"
      />,
    );
    const group = screen.getByRole("radiogroup", { name: "Setor" });
    expect(group).toHaveStyle("--n: 3");
    expect(screen.getByRole("radio", { name: "ULD" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(
      screen.getByRole("radio", { name: "Todos os setores" }),
    ).toHaveTextContent("Todos");
    expect(
      document.querySelector("[data-slot=sector-picker-thumb]"),
    ).toHaveAttribute("aria-hidden", "true");
  });

  it("chama onValueChange com o id da opção escolhida", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <Segmented
        options={OPTIONS}
        value="uld"
        onValueChange={onValueChange}
        label="Setor"
      />,
    );
    await user.click(screen.getByRole("radio", { name: "Carga" }));
    expect(onValueChange).toHaveBeenCalledWith("carga");
  });

  it("desativado não muda o valor e deixa os segmentos mais claros", () => {
    render(
      <Segmented
        options={OPTIONS}
        value="uld"
        onValueChange={vi.fn()}
        label="Setor"
        disabled
      />,
    );
    expect(screen.getByRole("radiogroup", { name: "Setor" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    expect(screen.getByRole("radio", { name: "ULD" })).toHaveClass(
      "opacity-60",
    );
  });
});

describe("Segmented (layout fit)", () => {
  it("mede offsetLeft/offsetWidth do botão ativo e posiciona o thumb", async () => {
    const { container } = render(
      <Segmented
        options={OPTIONS}
        value="carga"
        onValueChange={vi.fn()}
        label="Setor"
        layout="fit"
      />,
    );
    const checked = screen.getByRole("radio", { name: "Carga" });
    Object.defineProperty(checked, "offsetLeft", {
      value: 96,
      configurable: true,
    });
    Object.defineProperty(checked, "offsetWidth", {
      value: 124,
      configurable: true,
    });
    window.dispatchEvent(new Event("resize"));

    const thumb = container.querySelector<HTMLElement>(
      "[data-slot=sector-picker-thumb]",
    );
    expect(screen.getByRole("radiogroup", { name: "Setor" })).toHaveAttribute(
      "data-layout",
      "fit",
    );
    await waitFor(() => expect(thumb?.style.left).toBe("96px"));
    expect(thumb?.style.width).toBe("124px");
    expect(thumb).toHaveClass("transition-[left,width]");
    expect(screen.getByRole("radio", { name: "ULD" })).toHaveClass("px-5");
  });
});
