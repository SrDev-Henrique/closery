import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import {
  type AvatarCombo,
  faceKey,
  type StoredAvatar,
} from "@/lib/avatarParts";

import { AvatarPicker } from "./AvatarPicker";
import type { AvatarRendererState } from "./useAvatarRenderer";

const DRAFT: AvatarCombo = {
  hair: 11,
  eyes: 3,
  brows: 8,
  nose: 2,
  lips: 20,
  beard: 0,
  glasses: 0,
  body: 6,
  bg: "ffd5dc",
};

const READY: AvatarRendererState = {
  status: "ready",
  render: (combo) => `data:image/svg+xml;x=${faceKey(combo)}-${combo.bg}`,
};

// O seletor é controlado: o harness guarda o rascunho como a tela faz.
function Harness({
  taken = [],
  renderer = READY,
  layout,
  autoFocusTab,
  onChange,
}: {
  taken?: readonly StoredAvatar[];
  renderer?: AvatarRendererState;
  layout?: "card" | "dialog";
  autoFocusTab?: boolean;
  onChange?: (next: AvatarCombo) => void;
}) {
  const [draft, setDraft] = useState(DRAFT);
  return (
    <AvatarPicker
      draft={draft}
      onChange={(next) => {
        onChange?.(next);
        setDraft(next);
      }}
      taken={taken}
      renderer={renderer}
      layout={layout}
      autoFocusTab={autoFocusTab}
    />
  );
}

describe("AvatarPicker", () => {
  it.each([
    "card",
    "dialog",
  ] as const)("no layout '%s' tem as nove abas e a grade da aba aberta", (layout) => {
    const { container } = render(<Harness layout={layout} />);

    expect(
      within(
        screen.getByRole("tablist", { name: "Partes do avatar" }),
      ).getAllByRole("tab"),
    ).toHaveLength(9);
    expect(
      within(screen.getByRole("radiogroup", { name: "Cabelo" })).getAllByRole(
        "radio",
      ),
    ).toHaveLength(30);
    expect(
      container.querySelector('[data-slot="avatar-picker"]'),
    ).toHaveAttribute("data-layout", layout);
  });

  it("o layout padrão é o do cartão", () => {
    const { container } = render(<Harness />);

    expect(
      container.querySelector('[data-slot="avatar-picker"]'),
    ).toHaveAttribute("data-layout", "card");
  });

  it("escolher uma opção avisa só aquela parte trocada, e a opção fica marcada", async () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);

    await userEvent.click(screen.getByRole("radio", { name: "Cabelo 5" }));

    expect(onChange).toHaveBeenCalledWith({ ...DRAFT, hair: 5 });
    expect(screen.getByRole("radio", { name: "Cabelo 5" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
  });

  it("a cor que outra pessoa usa com este rosto vem bloqueada: o clique não escolhe e a aba pede atenção", async () => {
    const onChange = vi.fn();
    render(
      <Harness
        taken={[{ face: faceKey(DRAFT), bg: "c0aede" }]}
        onChange={onChange}
      />,
    );
    // O rascunho em si é livre: a aba Fundo só pede atenção quando o rascunho está em uso.
    expect(screen.getByRole("tab", { name: "Fundo" })).not.toHaveAttribute(
      "data-attention",
    );
    await userEvent.click(screen.getByRole("tab", { name: "Fundo" }));

    const blocked = screen.getByRole("radio", {
      name: "Fundo cor 2, em uso por outra pessoa",
    });
    expect(blocked).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(blocked);

    expect(onChange).not.toHaveBeenCalled();
    expect(blocked).toHaveAttribute("aria-checked", "false");
  });

  it("rascunho em uso (a corrida): a aba Fundo ganha o aviso, que o leitor de tela também lê", () => {
    render(<Harness taken={[{ face: faceKey(DRAFT), bg: DRAFT.bg }]} />);

    const tab = screen.getByRole("tab", { name: /Fundo/ });
    expect(tab).toHaveAttribute("data-attention");
    expect(tab).toHaveAccessibleName(/precisa de atenção/);
  });

  it("autoFocusTab leva o foco à primeira aba ao montar; sem ele o foco fica onde estava", () => {
    const { unmount } = render(<Harness autoFocusTab />);
    expect(screen.getByRole("tab", { name: "Cabelo" })).toHaveFocus();
    unmount();

    render(<Harness />);
    expect(screen.getByRole("tab", { name: "Cabelo" })).not.toHaveFocus();
  });

  it("só a aba aberta e a opção marcada entram na ordem de Tab (tabindex itinerante)", () => {
    render(<Harness />);

    const tabs = screen.getAllByRole("tab");
    expect(tabs.filter((tab) => tab.tabIndex === 0)).toHaveLength(1);
    const radios = screen.getAllByRole("radio");
    expect(radios.filter((radio) => radio.tabIndex === 0)).toHaveLength(1);
  });

  it("as setas andam entre as abas e entre as opções e escolhem a opção", async () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);

    screen.getByRole("tab", { name: "Cabelo" }).focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: "Olhos" })).toHaveFocus();
    expect(screen.getByRole("tab", { name: "Olhos" })).toHaveAttribute(
      "aria-selected",
      "true",
    );

    screen.getByRole("radio", { name: "Olhos 3" }).focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(onChange).toHaveBeenCalledWith({ ...DRAFT, eyes: 4 });
    expect(screen.getByRole("radio", { name: "Olhos 4" })).toHaveFocus();
  });

  it("enquanto o desenho carrega, as opções do rosto são esqueletos; o Fundo já tem cor", async () => {
    const { container } = render(<Harness renderer={{ status: "loading" }} />);

    expect(container.querySelector("img")).toBeNull();
    expect(
      container.querySelectorAll('[data-slot="skeleton"]').length,
    ).toBeGreaterThan(0);

    await userEvent.click(screen.getByRole("tab", { name: "Fundo" }));
    expect(container.querySelectorAll('[data-slot="skeleton"]')).toHaveLength(
      0,
    );
  });

  it("se o desenho não carrega, avisa em alerta (a escolha por cor continua)", () => {
    render(<Harness renderer={{ status: "error" }} />);

    expect(screen.getByRole("alert")).toBeInTheDocument();
  });
});
