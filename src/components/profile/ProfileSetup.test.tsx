import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Component, type ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { INTERNAL_ERROR_MESSAGE } from "@/features/admin/result";
import {
  AVATAR_RACE_MESSAGE,
  AVATAR_TAKEN_MESSAGE,
} from "@/features/profile/messages";
import type { ProfileFormData } from "@/features/profile/profileView";
import { type AvatarCombo, faceKey } from "@/lib/avatarParts";

import { ProfileSetup } from "./ProfileSetup";

const mocks = vi.hoisted(() => ({
  saveProfileAction: vi.fn(),
  toastSuccess: vi.fn(),
  replace: vi.fn(),
}));

vi.mock("@/features/profile/actions", () => ({
  saveProfileAction: mocks.saveProfileAction,
}));
vi.mock("sonner", () => ({ toast: { success: mocks.toastSuccess } }));
// Só o `useRouter` é trocado: o `unstable_rethrow` é o de verdade (é ele que devolve o redirect ao Next).
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => ({ replace: mocks.replace }),
}));
// O desenho do DiceBear (grande) fica fora do teste de comportamento: a imagem é só uma string.
vi.mock("./useAvatarRenderer", () => ({
  useAvatarRenderer: () => ({
    status: "ready",
    render: (combo: AvatarCombo) => `data:image/svg+xml;x=${faceKey(combo)}`,
  }),
}));

const SUGGESTED: AvatarCombo = {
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

function operator(overrides: Partial<ProfileFormData> = {}): ProfileFormData {
  return {
    name: "Carla Teste",
    email: "carla@example.test",
    role: "operator",
    sector: { name: "ULD", color: "lilac" },
    firstAdmin: false,
    avatar: null,
    taken: [],
    ...overrides,
  };
}

// O que o `redirect()` do Next lança: um erro com este `digest`, que o Next reconhece e trata no limite
// de erro da raiz. Aqui o limite é o do teste, que guarda o que chegou a ele.
function redirectError(): Error {
  return Object.assign(new Error("NEXT_REDIRECT"), {
    digest: "NEXT_REDIRECT;replace;/;307;",
  });
}

class CatchRedirect extends Component<
  { onCatch: (error: unknown) => void; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    this.props.onCatch(error);
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

beforeEach(() => {
  vi.resetAllMocks();
  mocks.saveProfileAction.mockResolvedValue({ ok: true });
});

describe("ProfileSetup (primeiro acesso)", () => {
  it("o formulário nasce preenchido: nome atual, e-mail e papel só de leitura, sem avatar", () => {
    const { container } = render(<ProfileSetup data={operator()} />);

    expect(screen.getByLabelText("Nome")).toHaveValue("Carla Teste");
    // O e-mail aparece no campo de leitura e na prévia.
    expect(screen.getAllByText("carla@example.test")).toHaveLength(2);
    // O papel traz o setor da pessoa, que vem do convite.
    expect(
      container.querySelector(
        '[data-slot="readonly-field"][data-field="role"]',
      ),
    ).toHaveTextContent("ULD");
    // E-mail e papel não são campos: a pessoa não tem o que editar neles.
    expect(screen.queryByLabelText("E-mail")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Papel")).not.toBeInTheDocument();
    // Sem avatar: o convite para criar, sem abas.
    expect(
      screen.getByRole("button", { name: "Criar avatar" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("tablist")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Entrar no Closery/ }),
    ).toBeInTheDocument();
  });

  it("a nota dos campos de leitura depende do papel: operador, primeiro administrador e outro administrador", () => {
    const lockNotes: (string | null | undefined)[] = [];
    const roleValues: (string | null | undefined)[] = [];
    const { container, rerender } = render(<ProfileSetup data={operator()} />);
    const read = () => {
      lockNotes.push(
        container.querySelector('[data-slot="profile-lock-note"]')?.textContent,
      );
      roleValues.push(
        container.querySelector(
          '[data-slot="readonly-field"][data-field="role"]',
        )?.textContent,
      );
    };
    read();

    rerender(
      <ProfileSetup
        data={operator({ role: "admin", sector: null, firstAdmin: true })}
      />,
    );
    read();

    rerender(
      <ProfileSetup
        data={operator({ role: "admin", sector: null, firstAdmin: false })}
      />,
    );
    read();

    // Três textos diferentes e nenhum vazio; o papel do operador difere do do administrador.
    expect(lockNotes.every(Boolean)).toBe(true);
    expect(new Set(lockNotes).size).toBe(3);
    expect(roleValues[0]).not.toBe(roleValues[1]);
    expect(roleValues[1]).toBe(roleValues[2]);
  });

  it("a prévia acompanha o nome digitado", async () => {
    render(<ProfileSetup data={operator()} />);
    const preview = screen.getByRole("region", { name: "Prévia do perfil" });

    const input = screen.getByLabelText("Nome");
    await userEvent.clear(input);
    await userEvent.type(input, "Nova Pessoa");

    expect(within(preview).getByText("Nova Pessoa")).toBeInTheDocument();
    expect(within(preview).getByText("NP")).toBeInTheDocument();
  });

  it("o nome vazio recusa na tela: erro no campo, foco nele e a action não é chamada", async () => {
    render(<ProfileSetup data={operator()} />);

    await userEvent.clear(screen.getByLabelText("Nome"));
    await userEvent.click(
      screen.getByRole("button", { name: /Entrar no Closery/ }),
    );

    expect(screen.getByRole("alert")).toHaveTextContent("Informe seu nome.");
    expect(screen.getByLabelText("Nome")).toBeInvalid();
    expect(screen.getByLabelText("Nome")).toHaveFocus();
    expect(mocks.saveProfileAction).not.toHaveBeenCalled();
  });

  it("só espaços também é nome vazio", async () => {
    render(<ProfileSetup data={operator()} />);

    const input = screen.getByLabelText("Nome");
    await userEvent.clear(input);
    await userEvent.type(input, "     ");
    await userEvent.click(
      screen.getByRole("button", { name: /Entrar no Closery/ }),
    );

    expect(screen.getByRole("alert")).toHaveTextContent("Informe seu nome.");
    expect(mocks.saveProfileAction).not.toHaveBeenCalled();
  });

  it("nome com mais de 40 caracteres (vindo do convite): pede para encurtar", async () => {
    render(<ProfileSetup data={operator({ name: "x".repeat(45) })} />);

    await userEvent.click(
      screen.getByRole("button", { name: /Entrar no Closery/ }),
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "O nome pode ter no máximo 40 caracteres.",
    );
    expect(mocks.saveProfileAction).not.toHaveBeenCalled();
  });

  it("digitar de novo limpa o erro do nome", async () => {
    render(<ProfileSetup data={operator()} />);
    await userEvent.clear(screen.getByLabelText("Nome"));
    await userEvent.click(
      screen.getByRole("button", { name: /Entrar no Closery/ }),
    );
    expect(screen.getByRole("alert")).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText("Nome"), "A");

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Nome")).not.toBeInvalid();
  });

  it("sem avatar, entrega o nome e avatar nulo", async () => {
    render(<ProfileSetup data={operator()} />);

    await userEvent.click(
      screen.getByRole("button", { name: /Entrar no Closery/ }),
    );

    await waitFor(() => {
      expect(mocks.saveProfileAction).toHaveBeenCalledWith({
        name: "Carla Teste",
        avatar: null,
      });
    });
  });

  it("com o avatar criado, entrega a combinação inteira", async () => {
    render(<ProfileSetup data={operator()} />);

    const submit = screen.getByRole("button", { name: /Entrar no Closery/ });
    const note = () =>
      document.querySelector('[data-slot="profile-note"]')?.textContent ?? "";
    const before = note();
    await userEvent.click(screen.getByRole("button", { name: "Criar avatar" }));
    // A nota abaixo do botão acompanha a escolha (com avatar, a frase é outra) e descreve o botão.
    expect(note()).not.toBe("");
    expect(note()).not.toBe(before);
    expect(submit).toHaveAccessibleDescription(note());
    await userEvent.click(submit);

    await waitFor(() => {
      expect(mocks.saveProfileAction).toHaveBeenCalledWith({
        name: "Carla Teste",
        avatar: SUGGESTED,
      });
    });
    // A prévia mostra a imagem do avatar no lugar das iniciais.
    expect(screen.getAllByRole("img", { name: "Seu avatar" })).toHaveLength(1);
  });

  it("no primeiro acesso a action redireciona sozinha: nenhum aviso de sucesso aqui", async () => {
    render(<ProfileSetup data={operator()} />);

    await userEvent.click(
      screen.getByRole("button", { name: /Entrar no Closery/ }),
    );

    await waitFor(() => expect(mocks.saveProfileAction).toHaveBeenCalled());
    expect(mocks.toastSuccess).not.toHaveBeenCalled();
  });

  it("perfil já concluído em outra aba: a action devolve ok sem redirecionar e a tela vai para o Início", async () => {
    render(<ProfileSetup data={operator()} />);

    await userEvent.click(
      screen.getByRole("button", { name: /Entrar no Closery/ }),
    );

    await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith("/"));
    expect(mocks.replace).toHaveBeenCalledTimes(1);
    expect(mocks.toastSuccess).not.toHaveBeenCalled();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("a action que recusa não leva ao Início", async () => {
    mocks.saveProfileAction.mockResolvedValueOnce({
      ok: false,
      code: "INTERNAL",
      message: INTERNAL_ERROR_MESSAGE,
    });
    render(<ProfileSetup data={operator()} />);

    await userEvent.click(
      screen.getByRole("button", { name: /Entrar no Closery/ }),
    );

    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(mocks.replace).not.toHaveBeenCalled();
  });

  it("o redirect do Next (primeiro acesso) segue para o limite do Next: nada de mensagem de erro no formulário", async () => {
    const reported = vi.fn();
    // O React registra no console o erro que o limite pegou; aqui ele é esperado.
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    try {
      mocks.saveProfileAction.mockRejectedValueOnce(redirectError());
      render(
        <CatchRedirect onCatch={reported}>
          <ProfileSetup data={operator()} />
        </CatchRedirect>,
      );

      await userEvent.click(
        screen.getByRole("button", { name: /Entrar no Closery/ }),
      );

      await waitFor(() => expect(reported).toHaveBeenCalledTimes(1));
      expect(reported.mock.calls[0]?.[0]).toMatchObject({
        digest: "NEXT_REDIRECT;replace;/;307;",
      });
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
      expect(screen.queryByText(INTERNAL_ERROR_MESSAGE)).toBeNull();
      expect(mocks.replace).not.toHaveBeenCalled();
    } finally {
      consoleError.mockRestore();
    }
  });

  it("corrida: o servidor recusa a combinação; a mensagem aparece, a cor fica em uso e o salvar seguinte nem chama o servidor", async () => {
    mocks.saveProfileAction.mockResolvedValueOnce({
      ok: false,
      code: "AVATAR_RACE",
      message: AVATAR_RACE_MESSAGE,
      fieldErrors: { avatar: AVATAR_RACE_MESSAGE },
    });
    render(<ProfileSetup data={operator()} />);
    await userEvent.click(screen.getByRole("button", { name: "Criar avatar" }));

    await userEvent.click(
      screen.getByRole("button", { name: /Entrar no Closery/ }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      AVATAR_RACE_MESSAGE,
    );
    expect(screen.getByRole("status")).toHaveAttribute("data-state", "taken");
    await userEvent.click(screen.getByRole("tab", { name: /Fundo/ }));
    expect(
      screen.getByRole("radio", {
        name: "Fundo cor 4, em uso por outra pessoa",
      }),
    ).toHaveAttribute("aria-disabled", "true");

    await userEvent.click(
      screen.getByRole("button", { name: /Entrar no Closery/ }),
    );
    expect(screen.getByRole("alert")).toHaveTextContent(AVATAR_TAKEN_MESSAGE);
    expect(mocks.saveProfileAction).toHaveBeenCalledTimes(1);

    // Trocar para uma cor livre leva o aviso embora e o salvar volta a funcionar.
    await userEvent.click(screen.getByRole("radio", { name: "Fundo cor 5" }));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: /Entrar no Closery/ }),
    );
    await waitFor(() =>
      expect(mocks.saveProfileAction).toHaveBeenCalledTimes(2),
    );
    expect(mocks.saveProfileAction).toHaveBeenLastCalledWith({
      name: "Carla Teste",
      avatar: { ...SUGGESTED, bg: "ffdfbf" },
    });
  });

  it("a pré-checagem do servidor (AVATAR_TAKEN) também bloqueia a cor", async () => {
    mocks.saveProfileAction.mockResolvedValueOnce({
      ok: false,
      code: "AVATAR_TAKEN",
      message: AVATAR_TAKEN_MESSAGE,
      fieldErrors: { avatar: AVATAR_TAKEN_MESSAGE },
    });
    render(<ProfileSetup data={operator()} />);
    await userEvent.click(screen.getByRole("button", { name: "Criar avatar" }));
    await userEvent.click(
      screen.getByRole("button", { name: /Entrar no Closery/ }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      AVATAR_TAKEN_MESSAGE,
    );
    expect(screen.getByRole("status")).toHaveAttribute("data-state", "taken");
  });

  it("erro de campo do servidor (nome) cai no campo, com foco", async () => {
    mocks.saveProfileAction.mockResolvedValueOnce({
      ok: false,
      code: "INVALID_INPUT",
      message: "Informe seu nome.",
      fieldErrors: { name: "Informe seu nome." },
    });
    render(<ProfileSetup data={operator()} />);

    await userEvent.click(
      screen.getByRole("button", { name: /Entrar no Closery/ }),
    );

    await waitFor(() => expect(screen.getByLabelText("Nome")).toBeInvalid());
    expect(screen.getByLabelText("Nome")).toHaveFocus();
  });

  it("falha interna: mostra a mensagem do servidor no rodapé, sem perder o que foi digitado", async () => {
    mocks.saveProfileAction.mockResolvedValueOnce({
      ok: false,
      code: "INTERNAL",
      message: INTERNAL_ERROR_MESSAGE,
    });
    render(<ProfileSetup data={operator()} />);
    await userEvent.clear(screen.getByLabelText("Nome"));
    await userEvent.type(screen.getByLabelText("Nome"), "Outro Nome");

    await userEvent.click(
      screen.getByRole("button", { name: /Entrar no Closery/ }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      INTERNAL_ERROR_MESSAGE,
    );
    expect(screen.getByLabelText("Nome")).toHaveValue("Outro Nome");
  });

  it("a action que lança (rede, servidor fora): mensagem genérica, nada de tela quebrada", async () => {
    mocks.saveProfileAction.mockRejectedValueOnce(new Error("boom"));
    render(<ProfileSetup data={operator()} />);

    await userEvent.click(
      screen.getByRole("button", { name: /Entrar no Closery/ }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      INTERNAL_ERROR_MESSAGE,
    );
  });

  it("salvando: o botão vira 'Salvando…', fica aria-disabled e o segundo clique não envia de novo", async () => {
    let finish: (value: { ok: true }) => void = () => {};
    mocks.saveProfileAction.mockReturnValueOnce(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    render(<ProfileSetup data={operator()} />);

    await userEvent.click(
      screen.getByRole("button", { name: /Entrar no Closery/ }),
    );

    const saving = await screen.findByRole("button", { name: /Salvando…/ });
    expect(saving).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(saving);
    expect(mocks.saveProfileAction).toHaveBeenCalledTimes(1);

    await act(async () => finish({ ok: true }));
    expect(
      await screen.findByRole("button", { name: /Entrar no Closery/ }),
    ).not.toHaveAttribute("aria-disabled");
  });

  it("com o avatar existente da equipe, o vazio muda a frase (quem vem depois pode repetir o rosto)", () => {
    const { container, unmount } = render(<ProfileSetup data={operator()} />);
    const alone = container.querySelector(
      '[data-slot="avatar-empty-hint"]',
    )?.textContent;
    unmount();

    const { container: withTeam } = render(
      <ProfileSetup
        data={operator({ taken: [{ face: faceKey(SUGGESTED), bg: "c0aede" }] })}
      />,
    );
    const shared = withTeam.querySelector(
      '[data-slot="avatar-empty-hint"]',
    )?.textContent;

    expect(alone).toBeTruthy();
    expect(shared).toBeTruthy();
    expect(shared).not.toBe(alone);
  });
});

describe("ProfileSetup (edição na Conta)", () => {
  it("sem a prévia nem o rodapé fixo: o botão é 'Salvar alterações'", () => {
    render(<ProfileSetup data={operator({ avatar: SUGGESTED })} mode="edit" />);

    expect(
      screen.queryByRole("region", { name: "Prévia do perfil" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("contentinfo")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Salvar alterações/ }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Entrar no Closery/ }),
    ).not.toBeInTheDocument();
    // O avatar salvo já abre em edição.
    expect(screen.getByRole("tablist")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveAttribute(
      "data-state",
      "available",
    );
  });

  it("salvar com sucesso avisa com um toast e fica na tela", async () => {
    render(<ProfileSetup data={operator({ avatar: SUGGESTED })} mode="edit" />);
    const input = screen.getByLabelText("Nome");
    await userEvent.clear(input);
    await userEvent.type(input, "Carla Nova");

    await userEvent.click(
      screen.getByRole("button", { name: /Salvar alterações/ }),
    );

    await waitFor(() => {
      expect(mocks.saveProfileAction).toHaveBeenCalledWith({
        name: "Carla Nova",
        avatar: SUGGESTED,
      });
    });
    await waitFor(() =>
      expect(mocks.toastSuccess).toHaveBeenCalledWith("Perfil atualizado."),
    );
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(mocks.replace).not.toHaveBeenCalled();
  });

  it("remover o avatar e salvar entrega avatar nulo", async () => {
    render(<ProfileSetup data={operator({ avatar: SUGGESTED })} mode="edit" />);

    await userEvent.click(screen.getByRole("button", { name: "Remover" }));
    await userEvent.click(
      screen.getByRole("button", { name: /Salvar alterações/ }),
    );

    await waitFor(() => {
      expect(mocks.saveProfileAction).toHaveBeenCalledWith({
        name: "Carla Teste",
        avatar: null,
      });
    });
  });

  it("erro do servidor na edição aparece no formulário e não dispara o toast de sucesso", async () => {
    mocks.saveProfileAction.mockResolvedValueOnce({
      ok: false,
      code: "INTERNAL",
      message: INTERNAL_ERROR_MESSAGE,
    });
    render(<ProfileSetup data={operator()} mode="edit" />);

    await userEvent.click(
      screen.getByRole("button", { name: /Salvar alterações/ }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      INTERNAL_ERROR_MESSAGE,
    );
    expect(mocks.toastSuccess).not.toHaveBeenCalled();
  });
});
