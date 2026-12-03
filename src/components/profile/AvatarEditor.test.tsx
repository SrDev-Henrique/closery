import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import {
  type AvatarCombo,
  faceKey,
  isTaken,
  type StoredAvatar,
} from "@/lib/avatarParts";

import { AvatarEditor } from "./AvatarEditor";
import { avatarHint } from "./avatarOptions";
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
  render: (combo) =>
    `data:image/svg+xml;charset=utf-8,${faceKey(combo)}-${combo.bg}`,
};

// O editor é controlado: o harness guarda o rascunho como a tela faz, e `onChange` espia o que sai.
function Harness({
  initial,
  taken = [],
  renderer = READY,
  teamHasAvatars = taken.length > 0,
  onChange,
}: {
  initial: AvatarCombo | null;
  taken?: readonly StoredAvatar[];
  renderer?: AvatarRendererState;
  teamHasAvatars?: boolean;
  onChange?: (next: AvatarCombo | null) => void;
}) {
  const [draft, setDraft] = useState(initial);
  return (
    <AvatarEditor
      draft={draft}
      onChange={(next) => {
        onChange?.(next);
        setDraft(next);
      }}
      taken={taken}
      teamHasAvatars={teamHasAvatars}
      renderer={renderer}
    />
  );
}

const IN_USE: StoredAvatar[] = [
  { face: faceKey(DRAFT), bg: "c0aede" },
  { face: faceKey(DRAFT), bg: "b6e3f4" },
];

describe("AvatarEditor sem avatar", () => {
  it("mostra o convite para criar, sem abas nem Remover", () => {
    render(<Harness initial={null} />);

    expect(screen.getByRole("heading", { name: "Avatar" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Criar avatar" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("tablist")).not.toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Remover" })).toBeNull();
  });

  it("a frase do vazio muda quando já há avatares na equipe", () => {
    const { container, unmount } = render(
      <Harness initial={null} teamHasAvatars={false} />,
    );
    const alone = container.querySelector(
      '[data-slot="avatar-empty-hint"]',
    )?.textContent;
    unmount();

    const { container: withTeam } = render(
      <Harness initial={null} teamHasAvatars />,
    );
    const shared = withTeam.querySelector(
      '[data-slot="avatar-empty-hint"]',
    )?.textContent;

    expect(alone).toBeTruthy();
    expect(shared).toBeTruthy();
    expect(shared).not.toBe(alone);
  });

  it("Criar avatar começa pela combinação sugerida e abre as abas na primeira", async () => {
    const onChange = vi.fn();
    render(<Harness initial={null} onChange={onChange} />);

    await userEvent.click(screen.getByRole("button", { name: "Criar avatar" }));

    expect(onChange).toHaveBeenCalledWith(DRAFT);
    expect(screen.getByRole("tab", { name: "Cabelo" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(
      screen.queryByRole("button", { name: "Criar avatar" }),
    ).not.toBeInTheDocument();
  });

  it("depois de Criar avatar o foco vai para a aba Cabelo (o botão apertado saiu da tela)", async () => {
    render(<Harness initial={null} />);

    await userEvent.click(screen.getByRole("button", { name: "Criar avatar" }));

    expect(screen.getByRole("tab", { name: "Cabelo" })).toHaveFocus();
  });

  it("Criar avatar com a aba Fundo aberta de antes: volta a abrir em Cabelo, com o foco nela", async () => {
    render(<Harness initial={DRAFT} />);
    await userEvent.click(screen.getByRole("tab", { name: "Fundo" }));
    await userEvent.click(screen.getByRole("button", { name: "Remover" }));

    await userEvent.click(screen.getByRole("button", { name: "Criar avatar" }));

    expect(screen.getByRole("tab", { name: "Cabelo" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByRole("tab", { name: "Cabelo" })).toHaveFocus();
  });

  it("Criar avatar com a sugerida em uso sorteia outra que ninguém usa", async () => {
    const onChange = vi.fn();
    const suggestedEverywhere: StoredAvatar[] = [
      { face: faceKey(DRAFT), bg: DRAFT.bg },
    ];
    render(
      <Harness
        initial={null}
        taken={suggestedEverywhere}
        onChange={onChange}
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: "Criar avatar" }));

    const created = onChange.mock.calls[0]?.[0] as AvatarCombo;
    expect(created).not.toBeNull();
    expect(isTaken(created, suggestedEverywhere)).toBe(false);
  });
});

describe("AvatarEditor com rascunho", () => {
  it("abas das partes do rosto e o Fundo, a primeira selecionada, com status disponível", () => {
    render(<Harness initial={DRAFT} />);

    const tabs = within(
      screen.getByRole("tablist", { name: "Partes do avatar" }),
    ).getAllByRole("tab");
    expect(tabs.map((tab) => tab.textContent)).toEqual([
      "Cabelo",
      "Olhos",
      "Sobrancelhas",
      "Nariz",
      "Boca",
      "Barba",
      "Óculos",
      "Roupa",
      "Fundo",
    ]);
    expect(tabs[0]).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("status")).toHaveAttribute(
      "data-state",
      "available",
    );
    expect(
      screen.getByRole("button", { name: "Aleatório" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Remover" })).toBeInTheDocument();
  });

  it("a grade do cabelo tem 30 opções, a atual marcada, cada uma com a imagem do avatar", () => {
    render(<Harness initial={DRAFT} />);

    const group = screen.getByRole("radiogroup", { name: "Cabelo" });
    const radios = within(group).getAllByRole("radio");
    expect(radios).toHaveLength(30);
    expect(screen.getByRole("radio", { name: "Cabelo 11" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(
      radios.filter((radio) => radio.getAttribute("aria-checked") === "true"),
    ).toHaveLength(1);
    expect(radios[0]?.querySelector("img")?.getAttribute("src")).toContain(
      faceKey({ ...DRAFT, hair: 1 }),
    );
  });

  it("escolher uma opção troca só aquela parte do rascunho", async () => {
    const onChange = vi.fn();
    render(<Harness initial={DRAFT} onChange={onChange} />);

    await userEvent.click(screen.getByRole("radio", { name: "Cabelo 5" }));

    expect(onChange).toHaveBeenCalledWith({ ...DRAFT, hair: 5 });
    expect(screen.getByRole("radio", { name: "Cabelo 5" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
  });

  it("Barba e Óculos oferecem 'Sem' e trocam para sem", async () => {
    const onChange = vi.fn();
    render(<Harness initial={{ ...DRAFT, beard: 4 }} onChange={onChange} />);

    await userEvent.click(screen.getByRole("tab", { name: "Barba" }));
    const radios = within(
      screen.getByRole("radiogroup", { name: "Barba" }),
    ).getAllByRole("radio");
    expect(radios).toHaveLength(13);
    expect(
      screen.getByRole("radio", { name: "Barba sem" }),
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole("radio", { name: "Barba sem" }));
    expect(onChange).toHaveBeenCalledWith({ ...DRAFT, beard: 0 });
  });

  it("as setas trocam de aba e levam o foco; Home e End vão às pontas", async () => {
    render(<Harness initial={DRAFT} />);

    const hair = screen.getByRole("tab", { name: "Cabelo" });
    hair.focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: "Olhos" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByRole("tab", { name: "Olhos" })).toHaveFocus();

    await userEvent.keyboard("{End}");
    expect(screen.getByRole("tab", { name: "Fundo" })).toHaveFocus();
    await userEvent.keyboard("{Home}");
    expect(screen.getByRole("tab", { name: "Cabelo" })).toHaveFocus();
  });

  it("só a aba selecionada entra na ordem de Tab (tabindex itinerante)", () => {
    render(<Harness initial={DRAFT} />);

    const tabs = screen.getAllByRole("tab");
    expect(tabs.filter((tab) => tab.tabIndex === 0)).toHaveLength(1);
    expect(screen.getByRole("tab", { name: "Cabelo" })).toHaveProperty(
      "tabIndex",
      0,
    );
    const radios = screen.getAllByRole("radio");
    expect(radios.filter((radio) => radio.tabIndex === 0)).toHaveLength(1);
  });

  it("as setas na grade escolhem a opção seguinte", async () => {
    const onChange = vi.fn();
    render(<Harness initial={DRAFT} onChange={onChange} />);

    screen.getByRole("radio", { name: "Cabelo 11" }).focus();
    await userEvent.keyboard("{ArrowRight}");

    expect(onChange).toHaveBeenLastCalledWith({ ...DRAFT, hair: 12 });
    expect(screen.getByRole("radio", { name: "Cabelo 12" })).toHaveFocus();
  });

  it("Remover volta para sem avatar", async () => {
    const onChange = vi.fn();
    render(<Harness initial={DRAFT} onChange={onChange} />);

    await userEvent.click(screen.getByRole("button", { name: "Remover" }));

    expect(onChange).toHaveBeenCalledWith(null);
    expect(
      screen.getByRole("button", { name: "Criar avatar" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("tablist")).not.toBeInTheDocument();
  });

  it("depois de Remover o foco vai para o Criar avatar (o botão apertado saiu da tela)", async () => {
    render(<Harness initial={DRAFT} />);

    await userEvent.click(screen.getByRole("button", { name: "Remover" }));

    expect(screen.getByRole("button", { name: "Criar avatar" })).toHaveFocus();
  });

  it("escolher uma opção não rouba o foco do que a pessoa está usando", async () => {
    render(<Harness initial={DRAFT} />);
    await userEvent.click(screen.getByRole("tab", { name: "Olhos" }));

    await userEvent.click(screen.getByRole("radio", { name: "Olhos 5" }));

    expect(screen.getByRole("radio", { name: "Olhos 5" })).toHaveFocus();
  });

  it("Aleatório entrega uma combinação válida que ninguém usa", async () => {
    const onChange = vi.fn();
    render(<Harness initial={DRAFT} taken={IN_USE} onChange={onChange} />);

    await userEvent.click(screen.getByRole("button", { name: "Aleatório" }));

    const next = onChange.mock.calls[0]?.[0] as AvatarCombo;
    expect(next).toEqual(expect.objectContaining({ bg: expect.any(String) }));
    expect(isTaken(next, IN_USE)).toBe(false);
  });
});

describe("AvatarEditor: fundos em uso", () => {
  it("o Fundo mostra 16 cores; as de outra pessoa com este rosto ficam bloqueadas, com o selo de em uso e a contagem", async () => {
    const { container } = render(<Harness initial={DRAFT} taken={IN_USE} />);

    await userEvent.click(screen.getByRole("tab", { name: "Fundo" }));

    const radios = within(
      screen.getByRole("radiogroup", { name: "Fundo" }),
    ).getAllByRole("radio");
    expect(radios).toHaveLength(16);
    const blocked = radios.filter(
      (radio) => radio.getAttribute("aria-disabled") === "true",
    );
    expect(blocked.map((radio) => radio.getAttribute("aria-label"))).toEqual([
      "Fundo cor 1, em uso por outra pessoa",
      "Fundo cor 2, em uso por outra pessoa",
    ]);
    // O selo de "em uso" está só nas bloqueadas, e a dica acompanha a contagem delas.
    expect(
      container.querySelectorAll('[data-slot="avatar-tile-taken"]'),
    ).toHaveLength(2);
    for (const radio of blocked) {
      expect(
        radio.querySelector('[data-slot="avatar-tile-taken"]'),
      ).not.toBeNull();
    }
    expect(
      container.querySelector('[data-slot="avatar-hint"]')?.textContent,
    ).toBe(avatarHint("bg", blocked.length));
  });

  it("clicar numa cor em uso não muda nada; numa livre, troca o fundo", async () => {
    const onChange = vi.fn();
    render(<Harness initial={DRAFT} taken={IN_USE} onChange={onChange} />);
    await userEvent.click(screen.getByRole("tab", { name: "Fundo" }));

    await userEvent.click(
      screen.getByRole("radio", {
        name: "Fundo cor 2, em uso por outra pessoa",
      }),
    );
    expect(onChange).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole("radio", { name: "Fundo cor 3" }));
    expect(onChange).toHaveBeenCalledWith({ ...DRAFT, bg: "d1d4f9" });
  });

  it("as setas pulam a cor em uso", async () => {
    const onChange = vi.fn();
    render(
      <Harness
        initial={{ ...DRAFT, bg: "d1d4f9" }}
        taken={IN_USE}
        onChange={onChange}
      />,
    );
    await userEvent.click(screen.getByRole("tab", { name: "Fundo" }));

    screen.getByRole("radio", { name: "Fundo cor 3" }).focus();
    // De volta ao começo, as duas primeiras estão em uso: a seta de cima/esquerda pula para a última.
    await userEvent.keyboard("{ArrowLeft}");

    expect(onChange).toHaveBeenLastCalledWith({ ...DRAFT, bg: "cfd8dc" });
  });

  it("a combinação do rascunho em uso (corrida): o status vira 'em uso' e só a aba Fundo avisa", () => {
    render(
      <Harness
        initial={DRAFT}
        taken={[{ face: faceKey(DRAFT), bg: DRAFT.bg }]}
      />,
    );

    expect(screen.getByRole("status")).toHaveAttribute("data-state", "taken");
    const flagged = screen
      .getAllByRole("tab")
      .filter((tab) => tab.hasAttribute("data-attention"));
    expect(flagged).toHaveLength(1);
    expect(flagged[0]).toBe(screen.getByRole("tab", { name: /Fundo/ }));
  });

  it("sem a combinação em uso, nenhuma aba avisa", () => {
    render(<Harness initial={DRAFT} taken={IN_USE} />);

    expect(screen.getByRole("status")).toHaveAttribute(
      "data-state",
      "available",
    );
    expect(
      screen
        .getAllByRole("tab")
        .some((tab) => tab.hasAttribute("data-attention")),
    ).toBe(false);
  });

  it("um rosto sem ninguém: a dica do Fundo é a de nenhuma cor bloqueada", async () => {
    const { container } = render(<Harness initial={DRAFT} taken={[]} />);

    await userEvent.click(screen.getByRole("tab", { name: "Fundo" }));

    expect(
      container.querySelector('[data-slot="avatar-hint"]')?.textContent,
    ).toBe(avatarHint("bg", 0));
    expect(
      container.querySelectorAll('[data-slot="avatar-tile-taken"]'),
    ).toHaveLength(0);
  });
});

describe("AvatarEditor: o desenho do DiceBear", () => {
  it("enquanto o desenho não chega, os tiles do rosto são esqueletos (sem imagem)", () => {
    const { container } = render(
      <Harness initial={DRAFT} renderer={{ status: "loading" }} />,
    );

    expect(screen.getAllByRole("radio")).toHaveLength(30);
    expect(container.querySelectorAll("img")).toHaveLength(0);
  });

  it("as cores do Fundo não esperam o desenho", async () => {
    render(<Harness initial={DRAFT} renderer={{ status: "loading" }} />);

    await userEvent.click(screen.getByRole("tab", { name: "Fundo" }));

    expect(screen.getAllByRole("radio")).toHaveLength(16);
  });

  it("se o desenho não carregou, avisa com role alert; com o desenho pronto ou a caminho, nada de alerta", () => {
    const { unmount } = render(
      <Harness initial={DRAFT} renderer={{ status: "error" }} />,
    );
    expect(screen.getByRole("alert")).toBeInTheDocument();
    unmount();

    render(<Harness initial={DRAFT} renderer={{ status: "loading" }} />);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
