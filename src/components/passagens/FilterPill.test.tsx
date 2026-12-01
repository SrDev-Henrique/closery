import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { MotionTree } from "../../../test/motion";
import { FilterPill } from "./FilterPill";

const OPTIONS = [
  { value: "todos", label: "Todos os itens" },
  { value: "stretch", label: "Stretch (unidade)" },
];

function renderPill(value: string, popupMinWidth?: number) {
  const onSelect = vi.fn();
  render(
    <MotionTree>
      <FilterPill
        label="Item"
        value={value}
        options={OPTIONS}
        onSelect={onSelect}
        popupMinWidth={popupMinWidth}
      />
    </MotionTree>,
  );
  return onSelect;
}

describe("FilterPill", () => {
  it("o valor padrão (primeira opção) fica na pílula neutra e mostra rótulo e valor", () => {
    renderPill("todos");
    const trigger = screen.getByRole("combobox", { name: "Item" });
    expect(trigger).toHaveTextContent("Item");
    expect(trigger).toHaveTextContent("Todos os itens");
    expect(trigger).not.toHaveClass("bg-primary");
  });

  it("um valor ativo vira pílula primary com texto primary-foreground", () => {
    renderPill("stretch");
    expect(screen.getByRole("combobox", { name: "Item" })).toHaveClass(
      "bg-primary",
      "text-primary-foreground",
    );
  });

  it("popupMinWidth chega ao popup somando os 12px de padding (320 vira 332) e o gatilho não ganha minWidth", async () => {
    const user = userEvent.setup();
    renderPill("todos", 320);
    const trigger = screen.getByRole("combobox", { name: "Item" });
    expect(trigger.style.minWidth).toBe("");
    await user.click(trigger);
    await waitFor(() =>
      expect(screen.getByRole("listbox").parentElement?.style.minWidth).toBe(
        "332px",
      ),
    );
  });

  it("escolher uma opção chama onSelect com o valor", async () => {
    const user = userEvent.setup();
    const onSelect = renderPill("todos");
    await user.click(screen.getByRole("combobox", { name: "Item" }));
    await user.click(
      await screen.findByRole("option", { name: "Stretch (unidade)" }),
    );
    expect(onSelect).toHaveBeenCalledWith("stretch");
  });
});
