import {
  configure,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, describe, expect, it, vi } from "vitest";

import { type AvatarCombo, faceKey } from "@/lib/avatarParts";

import { ProfileCard } from "./ProfileCard";

vi.mock("@/features/profile/actions", () => ({ saveAvatarAction: vi.fn() }));
vi.mock("sonner", () => ({ toast: { success: vi.fn() } }));
// O desenho do DiceBear (grande) fica fora do teste de comportamento: a imagem é só uma string.
vi.mock("@/components/profile/useAvatarRenderer", () => ({
  useAvatarRenderer: () => ({
    status: "ready",
    render: (combo: AvatarCombo) => `data:image/svg+xml;x=${faceKey(combo)}`,
  }),
}));

// O diálogo abre e fecha com o Motion: com a máquina carregada o 1 s padrão das esperas não basta.
beforeAll(() => {
  configure({ asyncUtilTimeout: 5000 });
});

const SRC = "data:image/svg+xml;charset=utf-8,%3Csvg%3E%3C/svg%3E";

const AVATAR: AvatarCombo = {
  hair: 5,
  eyes: 3,
  brows: 8,
  nose: 2,
  lips: 20,
  beard: 0,
  glasses: 0,
  body: 6,
  bg: "ffd5dc",
};

function setup({
  role = "admin",
  avatar = AVATAR,
}: {
  role?: "admin" | "operator";
  avatar?: AvatarCombo | null;
} = {}) {
  return render(
    <ProfileCard
      name="Ana Teste"
      email="ana@teste.dev"
      role={role}
      avatarSrc={SRC}
      avatar={avatar}
      taken={[]}
    />,
  );
}

describe("ProfileCard", () => {
  it("é a região 'Seu perfil', com o nome e o e-mail da pessoa", () => {
    setup();
    const region = screen.getByRole("region", { name: "Seu perfil" });
    expect(region).toHaveTextContent("Ana Teste");
    expect(region).toHaveTextContent("ana@teste.dev");
  });

  it("o título do cartão é um h2 só para quem usa leitor de tela", () => {
    setup();
    expect(
      screen.getByRole("heading", { level: 2, name: "Seu perfil" }),
    ).toBeInTheDocument();
    // O nome não vira título: só o título do cartão entra no índice de títulos.
    expect(screen.getAllByRole("heading")).toHaveLength(1);
  });

  it("o chip do papel diz ADMIN para o administrador e COLEGA para o operador", () => {
    const { unmount } = setup({ role: "admin" });
    expect(screen.getByText("ADMIN")).toBeInTheDocument();
    expect(screen.queryByText("COLEGA")).not.toBeInTheDocument();
    unmount();

    setup({ role: "operator" });
    expect(screen.getByText("COLEGA")).toBeInTheDocument();
    expect(screen.queryByText("ADMIN")).not.toBeInTheDocument();
  });

  it("a imagem do avatar é decorativa: o nome vem do botão que a envolve", () => {
    const { container } = setup();
    const img = container.querySelector("img");
    expect(img).toHaveAttribute("src", SRC);
    expect(img).toHaveAttribute("alt", "");
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("o diálogo só existe depois de pedir: fechado, nada dele está na tela", () => {
    setup();

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(
      screen.getAllByRole("button", { name: "Editar avatar" }),
    ).toHaveLength(2);
  });
});

describe("ProfileCard: abrir o editor de avatar", () => {
  it("com avatar, os dois controles (o avatar e o botão) se chamam 'Editar avatar'", () => {
    setup();

    const buttons = screen.getAllByRole("button", { name: "Editar avatar" });
    expect(buttons).toHaveLength(2);
    // Um é a imagem do avatar (o botão só de ícone), o outro é o botão com texto.
    expect(
      buttons.filter((button) => button.querySelector("img")),
    ).toHaveLength(1);
    expect(
      screen.queryByRole("button", { name: "Criar avatar" }),
    ).not.toBeInTheDocument();
  });

  it("sem avatar, os dois controles viram 'Criar avatar'", () => {
    setup({ avatar: null });

    expect(
      screen.getAllByRole("button", { name: "Criar avatar" }),
    ).toHaveLength(2);
    expect(
      screen.queryByRole("button", { name: "Editar avatar" }),
    ).not.toBeInTheDocument();
  });

  it("o avatar tem o tooltip com o nome do que faz", async () => {
    setup();
    const avatarButton = screen
      .getAllByRole("button", { name: "Editar avatar" })
      .find((button) => button.querySelector("img"));

    await userEvent.hover(avatarButton as HTMLElement);

    await waitFor(() =>
      expect(
        document.querySelector('[data-slot="tooltip-content"]'),
      ).toHaveTextContent("Editar avatar"),
    );
  });

  it.each([
    ["o botão com texto", (buttons: HTMLElement[]) => buttons[1]],
    ["o avatar", (buttons: HTMLElement[]) => buttons[0]],
  ])("%s abre o diálogo e Esc devolve o foco a quem abriu", async (_, pick) => {
    setup();
    const buttons = screen.getAllByRole("button", { name: "Editar avatar" });
    // A ordem no documento é a do desenho: o avatar primeiro, o botão com texto depois.
    expect(buttons[0]?.querySelector("img")).not.toBeNull();
    const opener = pick(buttons) as HTMLElement;
    expect(opener).toHaveAttribute("aria-expanded", "false");

    await userEvent.click(opener);

    const dialog = await screen.findByRole("dialog", { name: "Editar avatar" });
    expect(
      within(dialog).getByRole("tablist", { name: "Partes do avatar" }),
    ).toBeInTheDocument();
    expect(opener).toHaveAttribute("aria-expanded", "true");

    await userEvent.keyboard("{Escape}");

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    await waitFor(() => expect(opener).toHaveFocus());
    expect(opener).toHaveAttribute("aria-expanded", "false");
  });

  it("sem avatar o diálogo é o de criar", async () => {
    setup({ avatar: null });

    await userEvent.click(
      screen.getAllByRole("button", { name: "Criar avatar" })[1] as HTMLElement,
    );

    expect(
      await screen.findByRole("dialog", { name: "Criar avatar" }),
    ).toBeInTheDocument();
  });
});
