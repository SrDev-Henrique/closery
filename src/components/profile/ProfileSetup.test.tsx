import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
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
}));

vi.mock("@/features/profile/actions", () => ({
  saveProfileAction: mocks.saveProfileAction,
}));
vi.mock("sonner", () => ({ toast: { success: mocks.toastSuccess } }));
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

beforeEach(() => {
  vi.resetAllMocks();
  mocks.saveProfileAction.mockResolvedValue({ ok: true });
});

describe("ProfileSetup (primeiro acesso)", () => {
  it("o formulário nasce preenchido: nome atual, e-mail e papel só de leitura, sem avatar", () => {
    render(<ProfileSetup data={operator()} />);

    expect(screen.getByLabelText("Nome")).toHaveValue("Carla Teste");
    // O e-mail aparece no campo de leitura e na prévia.
    expect(screen.getAllByText("carla@example.test")).toHaveLength(2);
    expect(screen.getByText("Operador · ULD")).toBeInTheDocument();
    // E-mail e papel não são campos: a pessoa não tem o que editar neles.
    expect(screen.queryByLabelText("E-mail")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Papel")).not.toBeInTheDocument();
    expect(screen.getByText("OPCIONAL")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Sem avatar, a equipe vê suas iniciais. Dá para criar depois, em Conta.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Entrar no Closery/ }),
    ).toBeInTheDocument();
  });

  it("a nota dos campos de leitura depende do papel: operador, primeiro administrador e outro administrador", () => {
    const { rerender } = render(<ProfileSetup data={operator()} />);
    expect(
      screen.getByText(
        "O e-mail é o da sua conta, e o papel e o setor vêm do convite. Para mudar, fale com um administrador.",
      ),
    ).toBeInTheDocument();

    rerender(
      <ProfileSetup
        data={operator({ role: "admin", sector: null, firstAdmin: true })}
      />,
    );
    expect(screen.getByText("Administrador")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Você é o primeiro administrador. O e-mail muda pelo suporte, e o papel não muda.",
      ),
    ).toBeInTheDocument();

    rerender(
      <ProfileSetup
        data={operator({ role: "admin", sector: null, firstAdmin: false })}
      />,
    );
    expect(
      screen.getByText(
        "O e-mail é o da sua conta, e o papel vem do convite. Para mudar, fale com outro administrador.",
      ),
    ).toBeInTheDocument();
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

    await userEvent.click(screen.getByRole("button", { name: "Criar avatar" }));
    expect(
      screen.getByText("Dá para mudar tudo isso depois, em Conta."),
    ).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: /Entrar no Closery/ }),
    );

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
    expect(screen.getByRole("status")).toHaveTextContent(
      "Rosto em uso: troque o fundo",
    );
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
    expect(screen.getByRole("status")).toHaveTextContent(
      "Rosto em uso: troque o fundo",
    );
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

  it("com o avatar existente da equipe, o vazio avisa que o rosto pode se repetir", () => {
    render(
      <ProfileSetup
        data={operator({ taken: [{ face: faceKey(SUGGESTED), bg: "c0aede" }] })}
      />,
    );

    expect(
      screen.getByText(/Pode repetir o rosto de alguém da equipe/),
    ).toBeInTheDocument();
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
    expect(screen.getByRole("status")).toHaveTextContent(
      "Combinação disponível",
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
