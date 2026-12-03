import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { type AvatarStatus, AvatarStatusChip } from "./AvatarStatusChip";

const STATES: AvatarStatus[] = ["available", "taken", "current"];

describe("AvatarStatusChip", () => {
  it.each(
    STATES,
  )("'%s' é um status com o estado marcado e um ícone decorativo", (state) => {
    render(<AvatarStatusChip state={state} />);

    const chip = screen.getByRole("status");
    expect(chip).toHaveAttribute("data-state", state);
    expect(chip.textContent?.trim()).not.toBe("");
    expect(chip.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("cada estado diz uma coisa diferente (a cor nunca é a única leitura)", () => {
    const texts = STATES.map((state) => {
      const { unmount } = render(<AvatarStatusChip state={state} />);
      const text = screen.getByRole("status").textContent;
      unmount();
      return text;
    });

    expect(new Set(texts).size).toBe(STATES.length);
  });

  it("o estado em uso troca o ícone do 'disponível' pelo cadeado", () => {
    const icons = (["available", "taken"] as const).map((state) => {
      const { container, unmount } = render(<AvatarStatusChip state={state} />);
      const icon = container.querySelector("svg")?.getAttribute("class") ?? "";
      unmount();
      return icon;
    });

    expect(icons[0]).not.toBe(icons[1]);
  });

  it("aceita classe de quem usa", () => {
    render(<AvatarStatusChip state="current" className="shrink-0" />);

    expect(screen.getByRole("status")).toHaveClass("shrink-0");
  });
});
