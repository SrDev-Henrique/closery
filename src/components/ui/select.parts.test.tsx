import { Select as BaseSelect } from "@base-ui/react/select";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { type ReactNode, useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  MotionTree,
  scaleOf,
  stubReducedMotion,
  styleOnInsert,
} from "../../../test/motion";
import { SelectItem, SelectPopup } from "./select";

const POPUP = '[data-slot="select-popup"]';

function Harness({
  popup = {},
  onValueChange = vi.fn(),
  children,
}: {
  popup?: Partial<Parameters<typeof SelectPopup>[0]>;
  onValueChange?: (value: string) => void;
  children?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <MotionTree>
      <BaseSelect.Root
        value="t1"
        onValueChange={(next) => onValueChange(String(next))}
        open={open}
        onOpenChange={(next) => setOpen(next)}
      >
        <BaseSelect.Trigger aria-label="Turno">Turno</BaseSelect.Trigger>
        <SelectPopup open={open} {...popup}>
          {children ?? (
            <>
              <SelectItem value="t1">
                <BaseSelect.ItemText>Turno 1</BaseSelect.ItemText>
                <span>06:00–14:00</span>
              </SelectItem>
              <SelectItem value="t2">
                <BaseSelect.ItemText>Turno 2</BaseSelect.ItemText>
                <span>14:00–22:00</span>
              </SelectItem>
              <SelectItem value="t3" disabled>
                <BaseSelect.ItemText>Turno 3</BaseSelect.ItemText>
              </SelectItem>
            </>
          )}
        </SelectPopup>
      </BaseSelect.Root>
    </MotionTree>
  );
}

async function openPopup() {
  const user = userEvent.setup();
  await user.click(screen.getByRole("combobox", { name: "Turno" }));
  const list = await screen.findByRole("listbox");
  const popup = list.parentElement as HTMLElement;
  return { user, list, popup, positioner: popup.parentElement as HTMLElement };
}

function element(selector: string): HTMLElement {
  const found = document.querySelector<HTMLElement>(selector);
  if (!found) throw new Error(`${selector} ausente`);
  return found;
}

describe("SelectPopup", () => {
  it("o painel é o do menu: bg-menu, shadow-menu, raio 22 e padding 6", async () => {
    render(<Harness />);
    const { popup } = await openPopup();
    expect(popup).toHaveClass(
      "bg-menu",
      "shadow-menu",
      "p-1.5",
      "rounded-[22px]",
    );
    expect(popup).toHaveAttribute("data-slot", "select-popup");
  });

  it("abre embaixo e alinhado à esquerda, sem cobrir o gatilho", async () => {
    render(<Harness />);
    const { positioner } = await openPopup();
    expect(positioner).toHaveAttribute("data-side", "bottom");
    expect(positioner).toHaveAttribute("data-align", "start");
  });

  it("align='end' alinha o painel à direita do gatilho", async () => {
    render(<Harness popup={{ align: "end" }} />);
    const { positioner } = await openPopup();
    expect(positioner).toHaveAttribute("data-align", "end");
  });

  it("a largura padrão do conteúdo é 220: o painel tem 232 de largura mínima", async () => {
    render(<Harness />);
    const { popup } = await openPopup();
    expect(popup.style.minWidth).toBe("232px");
  });

  it("width numérico é a do conteúdo e o painel soma o padding de 6+6", async () => {
    render(<Harness popup={{ width: 320 }} />);
    const { popup } = await openPopup();
    expect(popup.style.minWidth).toBe("332px");
  });

  it("width 0 é o limite de baixo: só o padding de 12", async () => {
    render(<Harness popup={{ width: 0 }} />);
    const { popup } = await openPopup();
    expect(popup.style.minWidth).toBe("12px");
  });

  it("width='anchor' usa a largura do gatilho e não fixa minWidth", async () => {
    render(<Harness popup={{ width: "anchor" }} />);
    const { popup } = await openPopup();
    expect(popup).toHaveClass("w-(--anchor-width)");
    expect(popup.style.minWidth).toBe("");
  });

  it("className de quem usa soma à base sem tirar o bg-menu", async () => {
    render(<Harness popup={{ className: "max-w-(--available-width)" }} />);
    const { popup } = await openPopup();
    expect(popup).toHaveClass("max-w-(--available-width)", "bg-menu");
  });

  it("a lista é uma coluna com 1px entre as opções", async () => {
    render(<Harness />);
    const { list } = await openPopup();
    expect(list).toHaveClass("flex", "flex-col", "gap-px");
  });

  it("Esc fecha o painel e o portal desmonta", async () => {
    render(<Harness />);
    const { user } = await openPopup();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
  });
});

describe("SelectItem", () => {
  it("é uma opção de 42px, raio 14, padding 0 14px 0 10px e gap 10", async () => {
    render(<Harness />);
    await openPopup();
    expect(screen.getByRole("option", { name: /Turno 2/ })).toHaveClass(
      "min-h-[42px]",
      "rounded-[14px]",
      "pr-3.5",
      "pl-2.5",
      "gap-2.5",
      "text-[14.5px]",
      "leading-[normal]",
      "group/option",
    );
  });

  it("className de quem usa vence a base: a opção do turno tem 46", async () => {
    render(
      <Harness>
        <SelectItem value="t1" className="min-h-[46px]">
          <BaseSelect.ItemText>Turno 1</BaseSelect.ItemText>
        </SelectItem>
      </Harness>,
    );
    await openPopup();
    const option = screen.getByRole("option", { name: "Turno 1" });
    expect(option).toHaveClass("min-h-[46px]");
    expect(option).not.toHaveClass("min-h-[42px]");
  });

  it("o Check de 16px fica reservado em todas as opções e só a marcada o mostra", async () => {
    render(<Harness />);
    await openPopup();
    const selected = screen.getByRole("option", { name: /Turno 1/ });
    const other = screen.getByRole("option", { name: /Turno 2/ });
    expect(selected).toHaveAttribute("data-selected");
    expect(selected).toHaveClass("data-[selected]:font-semibold");
    for (const option of [selected, other]) {
      const indicator = option.querySelector<HTMLElement>("span[aria-hidden]");
      expect(indicator?.querySelector("svg")).toBeTruthy();
      expect(indicator).not.toHaveAttribute("hidden");
      expect(indicator).toHaveClass(
        "size-4",
        "opacity-0",
        "group-data-[selected]/option:opacity-100",
      );
    }
    expect(other).not.toHaveAttribute("data-selected");
  });

  it("mostra o conteúdo passado depois do Check (nome e horário)", async () => {
    render(<Harness />);
    await openPopup();
    const option = screen.getByRole("option", { name: /Turno 2/ });
    expect(option).toHaveTextContent("Turno 2");
    expect(option).toHaveTextContent("14:00–22:00");
  });

  it("clicar escolhe o valor e fecha o painel", async () => {
    const onValueChange = vi.fn();
    render(<Harness onValueChange={onValueChange} />);
    const { user } = await openPopup();
    await user.click(screen.getByRole("option", { name: /Turno 2/ }));
    expect(onValueChange).toHaveBeenCalledWith("t2");
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
  });

  it("opção desabilitada não escolhe nada e fica aria-disabled", async () => {
    const onValueChange = vi.fn();
    render(<Harness onValueChange={onValueChange} />);
    const { user } = await openPopup();
    const disabled = screen.getByRole("option", { name: "Turno 3" });
    expect(disabled).toHaveAttribute("aria-disabled", "true");
    await user.click(disabled);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("o teclado leva à opção e Enter a escolhe", async () => {
    const onValueChange = vi.fn();
    render(<Harness onValueChange={onValueChange} />);
    const { user } = await openPopup();
    await user.keyboard("{ArrowDown}");
    await user.keyboard("{Enter}");
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });
});

describe("SelectPopup — Motion", () => {
  let restoreMedia: () => void = () => {};

  afterEach(() => {
    restoreMedia();
    restoreMedia = () => {};
  });

  it("o painel entra crescendo de 0,96 com fade e para no lugar", async () => {
    restoreMedia = stubReducedMotion(false);
    const user = userEvent.setup();
    render(<Harness />);
    const first = styleOnInsert(POPUP, ["transform", "opacity"]);
    await user.click(screen.getByRole("combobox", { name: "Turno" }));

    const start = await first;
    expect(start.opacity).toBe("0");
    expect(scaleOf(start.transform ?? "")).toBe(0.96);
    await waitFor(() => {
      expect(element(POPUP).style.opacity).toBe("1");
      expect(element(POPUP).style.transform).toBe("none");
    });
  });

  it("com movimento reduzido o painel só faz fade (sem escala)", async () => {
    restoreMedia = stubReducedMotion(true);
    const user = userEvent.setup();
    render(<Harness />);
    const first = styleOnInsert(POPUP, ["transform", "opacity"]);
    await user.click(screen.getByRole("combobox", { name: "Turno" }));

    expect(await first).toEqual({ transform: "", opacity: "0" });
    await waitFor(() => expect(element(POPUP).style.opacity).toBe("1"));
    expect(element(POPUP).style.transform).toBe("");
  });
});
