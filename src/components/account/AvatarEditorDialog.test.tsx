import {
  configure,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Component, type ReactNode, useRef, useState } from "react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { INTERNAL_ERROR_MESSAGE } from "@/features/admin/result";
import {
  AVATAR_RACE_MESSAGE,
  AVATAR_TAKEN_MESSAGE,
} from "@/features/profile/messages";
import {
  type AvatarCombo,
  faceKey,
  type StoredAvatar,
} from "@/lib/avatarParts";

import { AvatarEditorDialog } from "./AvatarEditorDialog";

const mocks = vi.hoisted(() => ({
  saveAvatarAction: vi.fn(),
  toastSuccess: vi.fn(),
}));

vi.mock("@/features/profile/actions", () => ({
  saveAvatarAction: mocks.saveAvatarAction,
}));
vi.mock("sonner", () => ({ toast: { success: mocks.toastSuccess } }));
// O desenho do DiceBear (grande) fica fora do teste de comportamento: a imagem é só uma string.
vi.mock("@/components/profile/useAvatarRenderer", () => ({
  useAvatarRenderer: () => ({
    status: "ready",
    render: (combo: AvatarCombo) => `data:image/svg+xml;x=${faceKey(combo)}`,
  }),
}));

// A combinação com que o editor abre quando a pessoa não tem avatar (a sugerida do catálogo).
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
// O avatar que a pessoa já tem: o rosto sugerido com outro cabelo, no fundo "cor 4".
const SAVED: AvatarCombo = { ...SUGGESTED, hair: 5 };

// Outra pessoa com o mesmo rosto do salvo e o fundo "cor 2": para a pessoa, essa cor está em uso.
const SAME_FACE_ELSEWHERE: StoredAvatar[] = [
  { face: faceKey(SAVED), bg: "c0aede" },
];

function redirectError(): Error {
  return Object.assign(new Error("NEXT_REDIRECT"), {
    digest: "NEXT_REDIRECT;replace;/entrar;307;",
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

// O que o `ProfileCard` faz: guarda o `open` e devolve o foco ao botão que abriu.
function Harness({
  saved = SAVED,
  taken = [],
  onOpenChange,
}: {
  saved?: AvatarCombo | null;
  taken?: readonly StoredAvatar[];
  onOpenChange?: (open: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button ref={opener} type="button" onClick={() => setOpen(true)}>
        Abrir editor
      </button>
      <AvatarEditorDialog
        open={open}
        onOpenChange={(next) => {
          onOpenChange?.(next);
          setOpen(next);
        }}
        finalFocus={() => opener.current}
        name="Ana Teste"
        saved={saved}
        taken={taken}
      />
    </>
  );
}

async function openEditor() {
  await userEvent.click(screen.getByRole("button", { name: "Abrir editor" }));
  return screen.findByRole("dialog");
}

function saveButton() {
  return screen.getByRole("button", { name: /Salvar avatar|Salvando/ });
}

async function closed() {
  await waitFor(() =>
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
  );
}

// O diálogo abre e fecha com o Motion: com a máquina carregada (o conjunto roda em vários processos) o 1 s
// padrão das esperas não basta.
beforeAll(() => {
  configure({ asyncUtilTimeout: 5000 });
});

beforeEach(() => {
  vi.resetAllMocks();
  mocks.saveAvatarAction.mockResolvedValue({ ok: true });
});

describe("AvatarEditorDialog: abrir", () => {
  it("só existe aberto; abre com o avatar salvo, a primeira aba e o foco na aba", async () => {
    render(<Harness />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    const dialog = await openEditor();

    expect(dialog).toHaveAccessibleName("Editar avatar");
    expect(
      within(dialog).getByRole("radio", { name: "Cabelo 5" }),
    ).toHaveAttribute("aria-checked", "true");
    expect(within(dialog).getByRole("tab", { name: "Cabelo" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    // O X vem primeiro na ordem, mas o foco entra na aba (o X abriria o tooltip logo na entrada).
    await waitFor(() =>
      expect(within(dialog).getByRole("tab", { name: "Cabelo" })).toHaveFocus(),
    );
    expect(
      document.querySelector('[data-slot="tooltip-content"]'),
    ).not.toBeInTheDocument();
  });

  it("a prévia é uma imagem com nome e o estado diz que é o avatar atual", async () => {
    render(<Harness />);

    const dialog = await openEditor();

    expect(
      within(dialog).getByRole("img", { name: "Prévia do avatar" }),
    ).toBeInTheDocument();
    expect(within(dialog).getByRole("status")).toHaveAttribute(
      "data-state",
      "current",
    );
  });

  it("sem avatar o diálogo é o de criar: parte da sugerida e já tem o seletor", async () => {
    render(<Harness saved={null} />);

    const dialog = await openEditor();

    expect(dialog).toHaveAccessibleName("Criar avatar");
    expect(
      within(dialog).getByRole("radio", { name: "Cabelo 11" }),
    ).toHaveAttribute("aria-checked", "true");
    expect(within(dialog).getByRole("status")).toHaveAttribute(
      "data-state",
      "available",
    );
    // Quem não tem avatar não tem o que remover nem o que desfazer.
    expect(
      within(dialog).queryByRole("button", { name: "Remover" }),
    ).not.toBeInTheDocument();
    expect(
      within(dialog).queryByRole("button", { name: "Desfazer" }),
    ).not.toBeInTheDocument();
  });

  it("sem avatar e com a sugerida em uso, parte de uma combinação que ninguém usa", async () => {
    const inUse = { face: faceKey(SUGGESTED), bg: SUGGESTED.bg };
    render(<Harness saved={null} taken={[inUse]} />);

    const dialog = await openEditor();
    expect(within(dialog).getByRole("status")).toHaveAttribute(
      "data-state",
      "available",
    );
    await userEvent.click(saveButton());

    await waitFor(() =>
      expect(mocks.saveAvatarAction).toHaveBeenCalledTimes(1),
    );
    const sent = mocks.saveAvatarAction.mock.calls[0]?.[0] as {
      avatar: AvatarCombo;
    };
    expect({ face: faceKey(sent.avatar), bg: sent.avatar.bg }).not.toEqual(
      inUse,
    );
  });
});

describe("AvatarEditorDialog: salvar", () => {
  it("'Salvar avatar' nasce desabilitado: o rascunho é igual ao salvo e clicar não chama o servidor", async () => {
    render(<Harness />);
    await openEditor();

    expect(saveButton()).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(saveButton());

    expect(mocks.saveAvatarAction).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("mudar o rascunho habilita; salvar entrega o avatar inteiro, fecha, avisa e devolve o foco", async () => {
    render(<Harness />);
    await openEditor();

    await userEvent.click(screen.getByRole("radio", { name: "Cabelo 9" }));
    expect(saveButton()).not.toHaveAttribute("aria-disabled");
    expect(screen.getByRole("status")).toHaveAttribute(
      "data-state",
      "available",
    );
    await userEvent.click(saveButton());

    await waitFor(() =>
      expect(mocks.saveAvatarAction).toHaveBeenCalledWith({
        avatar: { ...SAVED, hair: 9 },
      }),
    );
    await closed();
    expect(mocks.toastSuccess).toHaveBeenCalledTimes(1);
    expect(mocks.toastSuccess).toHaveBeenCalledWith(expect.any(String));
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Abrir editor" }),
      ).toHaveFocus(),
    );
  });

  it("o aviso de quem já tinha avatar não é o de quem criou o primeiro", async () => {
    const messages: string[] = [];
    const { unmount } = render(<Harness />);
    await openEditor();
    await userEvent.click(screen.getByRole("radio", { name: "Cabelo 9" }));
    await userEvent.click(saveButton());
    await closed();
    messages.push(mocks.toastSuccess.mock.calls[0]?.[0]);
    unmount();

    render(<Harness saved={null} />);
    await openEditor();
    await userEvent.click(saveButton());
    await waitFor(() => expect(mocks.toastSuccess).toHaveBeenCalledTimes(2));
    messages.push(mocks.toastSuccess.mock.calls[1]?.[0]);

    expect(messages.every((message) => message.length > 0)).toBe(true);
    expect(messages[0]).not.toBe(messages[1]);
    // Criar entrega a sugerida, sem mexer em nada.
    expect(mocks.saveAvatarAction).toHaveBeenLastCalledWith({
      avatar: SUGGESTED,
    });
  });

  it("Remover deixa a pessoa sem avatar e o salvar entrega avatar nulo", async () => {
    render(<Harness />);
    const dialog = await openEditor();

    await userEvent.click(
      within(dialog).getByRole("button", { name: "Remover" }),
    );
    // O seletor sai, o convite para criar entra e o foco vai para ele (o botão apertado desmontou).
    expect(within(dialog).queryByRole("tablist")).not.toBeInTheDocument();
    await waitFor(() =>
      expect(
        within(dialog).getByRole("button", { name: "Criar avatar" }),
      ).toHaveFocus(),
    );
    expect(saveButton()).not.toHaveAttribute("aria-disabled");
    await userEvent.click(saveButton());

    await waitFor(() =>
      expect(mocks.saveAvatarAction).toHaveBeenCalledWith({ avatar: null }),
    );
    await closed();
    expect(mocks.toastSuccess).toHaveBeenCalledTimes(1);
  });

  it("Desfazer volta ao avatar salvo: o salvar desabilita e o botão some", async () => {
    render(<Harness />);
    const dialog = await openEditor();
    await userEvent.click(screen.getByRole("radio", { name: "Cabelo 9" }));

    await userEvent.click(
      within(dialog).getByRole("button", { name: "Desfazer" }),
    );

    expect(screen.getByRole("radio", { name: "Cabelo 5" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(saveButton()).toHaveAttribute("aria-disabled", "true");
    expect(
      within(dialog).queryByRole("button", { name: "Desfazer" }),
    ).not.toBeInTheDocument();
    // O foco não se perde com o botão que sumiu: fica no que continua na tela.
    expect(dialog).toContainElement(document.activeElement as HTMLElement);
  });

  it("Aleatório sorteia uma combinação que ninguém usa e habilita o salvar", async () => {
    render(<Harness taken={SAME_FACE_ELSEWHERE} />);
    const dialog = await openEditor();

    await userEvent.click(
      within(dialog).getByRole("button", { name: "Aleatório" }),
    );
    await userEvent.click(saveButton());

    await waitFor(() =>
      expect(mocks.saveAvatarAction).toHaveBeenCalledTimes(1),
    );
    const sent = mocks.saveAvatarAction.mock.calls[0]?.[0] as {
      avatar: AvatarCombo;
    };
    expect(
      SAME_FACE_ELSEWHERE.some(
        (other) =>
          other.face === faceKey(sent.avatar) && other.bg === sent.avatar.bg,
      ),
    ).toBe(false);
  });

  it("enquanto salva, o botão diz que está salvando e nada fecha o diálogo", async () => {
    let finish: (value: unknown) => void = () => {};
    mocks.saveAvatarAction.mockReturnValueOnce(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    render(<Harness />);
    const dialog = await openEditor();
    await userEvent.click(screen.getByRole("radio", { name: "Cabelo 9" }));

    await userEvent.click(saveButton());

    expect(
      await screen.findByRole("button", { name: /Salvando/ }),
    ).toHaveAttribute("aria-disabled", "true");
    expect(
      within(dialog).getByRole("button", { name: "Cancelar" }),
    ).toBeDisabled();
    expect(
      within(dialog).getByRole("button", { name: "Fechar" }),
    ).toBeDisabled();
    await userEvent.keyboard("{Escape}");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    // Um segundo clique no botão não manda o pedido de novo.
    await userEvent.click(screen.getByRole("button", { name: /Salvando/ }));
    expect(mocks.saveAvatarAction).toHaveBeenCalledTimes(1);

    finish({ ok: true });
    await closed();
    expect(mocks.toastSuccess).toHaveBeenCalledTimes(1);
  });
});

describe("AvatarEditorDialog: descartar", () => {
  it("Cancelar fecha sem salvar, devolve o foco e a próxima abertura volta ao avatar salvo", async () => {
    render(<Harness />);
    const dialog = await openEditor();
    await userEvent.click(screen.getByRole("radio", { name: "Cabelo 9" }));

    await userEvent.click(
      within(dialog).getByRole("button", { name: "Cancelar" }),
    );

    await closed();
    expect(mocks.saveAvatarAction).not.toHaveBeenCalled();
    expect(mocks.toastSuccess).not.toHaveBeenCalled();
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Abrir editor" }),
      ).toHaveFocus(),
    );
    await openEditor();
    expect(screen.getByRole("radio", { name: "Cabelo 5" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(saveButton()).toHaveAttribute("aria-disabled", "true");
  });

  it("Esc fecha sem salvar, devolve o foco e descarta o rascunho", async () => {
    render(<Harness />);
    await openEditor();
    await userEvent.click(screen.getByRole("radio", { name: "Cabelo 9" }));

    await userEvent.keyboard("{Escape}");

    await closed();
    expect(mocks.saveAvatarAction).not.toHaveBeenCalled();
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Abrir editor" }),
      ).toHaveFocus(),
    );
    await openEditor();
    expect(screen.getByRole("radio", { name: "Cabelo 5" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
  });

  it("o X fecha sem salvar e descarta o rascunho", async () => {
    render(<Harness />);
    const dialog = await openEditor();
    await userEvent.click(screen.getByRole("radio", { name: "Cabelo 9" }));

    await userEvent.click(
      within(dialog).getByRole("button", { name: "Fechar" }),
    );

    await closed();
    expect(mocks.saveAvatarAction).not.toHaveBeenCalled();
    await openEditor();
    expect(screen.getByRole("radio", { name: "Cabelo 5" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
  });

  it("o clique fora fecha sem salvar", async () => {
    const onOpenChange = vi.fn();
    render(<Harness onOpenChange={onOpenChange} />);
    await openEditor();
    await userEvent.click(screen.getByRole("radio", { name: "Cabelo 9" }));

    const overlay = document.querySelector<HTMLElement>(
      '[data-slot="dialog-overlay"]',
    );
    expect(overlay).not.toBeNull();
    await userEvent.click(overlay as HTMLElement);

    await closed();
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(mocks.saveAvatarAction).not.toHaveBeenCalled();
  });

  it("depois de remover e cancelar, o avatar salvo continua o mesmo na próxima abertura", async () => {
    render(<Harness />);
    const dialog = await openEditor();
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Remover" }),
    );

    await userEvent.click(
      within(dialog).getByRole("button", { name: "Cancelar" }),
    );
    await closed();

    await openEditor();
    expect(screen.getByRole("radio", { name: "Cabelo 5" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
  });
});

describe("AvatarEditorDialog: cores em uso", () => {
  it("a cor de outra pessoa com o mesmo rosto vem bloqueada e não se escolhe nem se salva", async () => {
    render(<Harness taken={SAME_FACE_ELSEWHERE} />);
    await openEditor();

    await userEvent.click(screen.getByRole("tab", { name: "Fundo" }));
    const blocked = screen.getByRole("radio", {
      name: /em uso por outra pessoa/,
    });
    expect(blocked).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(blocked);

    expect(blocked).toHaveAttribute("aria-checked", "false");
    expect(saveButton()).toHaveAttribute("aria-disabled", "true");
    expect(mocks.saveAvatarAction).not.toHaveBeenCalled();
  });

  it("corrida (AVATAR_RACE): a mensagem aparece no diálogo, a cor fica em uso e o salvar seguinte nem chama o servidor", async () => {
    mocks.saveAvatarAction.mockResolvedValueOnce({
      ok: false,
      code: "AVATAR_RACE",
      message: AVATAR_RACE_MESSAGE,
      fieldErrors: { avatar: AVATAR_RACE_MESSAGE },
    });
    render(<Harness />);
    const dialog = await openEditor();
    await userEvent.click(screen.getByRole("tab", { name: "Fundo" }));
    await userEvent.click(screen.getByRole("radio", { name: "Fundo cor 5" }));

    await userEvent.click(saveButton());

    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      AVATAR_RACE_MESSAGE,
    );
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(mocks.toastSuccess).not.toHaveBeenCalled();
    expect(within(dialog).getByRole("status")).toHaveAttribute(
      "data-state",
      "taken",
    );
    expect(screen.getByRole("tab", { name: /Fundo/ })).toHaveAttribute(
      "data-attention",
    );
    expect(
      screen.getByRole("radio", {
        name: "Fundo cor 5, em uso por outra pessoa",
      }),
    ).toHaveAttribute("aria-disabled", "true");

    await userEvent.click(saveButton());
    expect(within(dialog).getByRole("alert")).toHaveTextContent(
      AVATAR_RACE_MESSAGE,
    );
    expect(mocks.saveAvatarAction).toHaveBeenCalledTimes(1);

    // Trocar para uma cor livre leva o aviso embora e o salvar volta a funcionar.
    await userEvent.click(screen.getByRole("radio", { name: "Fundo cor 6" }));
    expect(within(dialog).queryByRole("alert")).not.toBeInTheDocument();
    // O `pending` da tentativa recusada solta um instante depois; antes disso o "Salvar" ignora o clique.
    await waitFor(() =>
      expect(saveButton()).not.toHaveAttribute("aria-disabled"),
    );
    await userEvent.click(saveButton());
    await waitFor(() =>
      expect(mocks.saveAvatarAction).toHaveBeenCalledTimes(2),
    );
    expect(mocks.saveAvatarAction).toHaveBeenLastCalledWith({
      avatar: { ...SAVED, bg: "c7e9c0" },
    });
  });

  it("a pré-checagem do servidor (AVATAR_TAKEN) também bloqueia a cor", async () => {
    mocks.saveAvatarAction.mockResolvedValueOnce({
      ok: false,
      code: "AVATAR_TAKEN",
      message: AVATAR_TAKEN_MESSAGE,
      fieldErrors: { avatar: AVATAR_TAKEN_MESSAGE },
    });
    render(<Harness />);
    const dialog = await openEditor();
    await userEvent.click(screen.getByRole("radio", { name: "Cabelo 9" }));

    await userEvent.click(saveButton());

    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      AVATAR_TAKEN_MESSAGE,
    );
    expect(within(dialog).getByRole("status")).toHaveAttribute(
      "data-state",
      "taken",
    );
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("o que o servidor recusou continua em uso na próxima abertura do diálogo", async () => {
    mocks.saveAvatarAction.mockResolvedValueOnce({
      ok: false,
      code: "AVATAR_RACE",
      message: AVATAR_RACE_MESSAGE,
    });
    render(<Harness />);
    const dialog = await openEditor();
    await userEvent.click(screen.getByRole("tab", { name: "Fundo" }));
    await userEvent.click(screen.getByRole("radio", { name: "Fundo cor 5" }));
    await userEvent.click(saveButton());
    await within(dialog).findByRole("alert");
    // O alerta aparece antes de a transição de salvar terminar; enquanto ela dura o "Cancelar" está desabilitado.
    await waitFor(() =>
      expect(
        within(dialog).getByRole("button", { name: "Cancelar" }),
      ).toBeEnabled(),
    );

    await userEvent.click(
      within(dialog).getByRole("button", { name: "Cancelar" }),
    );
    await closed();
    await openEditor();
    await userEvent.click(screen.getByRole("tab", { name: "Fundo" }));

    expect(
      screen.getByRole("radio", {
        name: "Fundo cor 5, em uso por outra pessoa",
      }),
    ).toHaveAttribute("aria-disabled", "true");
    // E o erro da abertura anterior não volta junto.
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});

describe("AvatarEditorDialog: falhas", () => {
  it("erro do servidor aparece no diálogo, que continua aberto, sem aviso de sucesso nem cor bloqueada", async () => {
    mocks.saveAvatarAction.mockResolvedValueOnce({
      ok: false,
      code: "INTERNAL",
      message: INTERNAL_ERROR_MESSAGE,
    });
    render(<Harness />);
    const dialog = await openEditor();
    await userEvent.click(screen.getByRole("radio", { name: "Cabelo 9" }));

    await userEvent.click(saveButton());

    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      INTERNAL_ERROR_MESSAGE,
    );
    expect(mocks.toastSuccess).not.toHaveBeenCalled();
    expect(within(dialog).getByRole("status")).toHaveAttribute(
      "data-state",
      "available",
    );
    // Dá para tentar de novo (o `pending` solta um instante depois da mensagem).
    await waitFor(() =>
      expect(saveButton()).not.toHaveAttribute("aria-disabled"),
    );
  });

  it("a pessoa não encontrada (NOT_FOUND) mostra a mensagem do servidor", async () => {
    mocks.saveAvatarAction.mockResolvedValueOnce({
      ok: false,
      code: "NOT_FOUND",
      message: "Pessoa não encontrada.",
    });
    render(<Harness />);
    const dialog = await openEditor();
    await userEvent.click(screen.getByRole("radio", { name: "Cabelo 9" }));

    await userEvent.click(saveButton());

    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      "Pessoa não encontrada.",
    );
  });

  it("a ação que estoura vira a mensagem genérica no diálogo", async () => {
    mocks.saveAvatarAction.mockRejectedValueOnce(new Error("rede caiu"));
    render(<Harness />);
    const dialog = await openEditor();
    await userEvent.click(screen.getByRole("radio", { name: "Cabelo 9" }));

    await userEvent.click(saveButton());

    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      INTERNAL_ERROR_MESSAGE,
    );
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("o redirect do Next (sessão expirada) segue para o limite do Next: nada de mensagem no diálogo", async () => {
    const reported = vi.fn();
    // O React registra no console o erro que o limite pegou; aqui ele é esperado.
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    try {
      mocks.saveAvatarAction.mockRejectedValueOnce(redirectError());
      render(
        <CatchRedirect onCatch={reported}>
          <Harness />
        </CatchRedirect>,
      );
      await openEditor();
      await userEvent.click(screen.getByRole("radio", { name: "Cabelo 9" }));

      await userEvent.click(saveButton());

      await waitFor(() => expect(reported).toHaveBeenCalledTimes(1));
      expect(reported.mock.calls[0]?.[0]).toMatchObject({
        digest: "NEXT_REDIRECT;replace;/entrar;307;",
      });
      expect(screen.queryByText(INTERNAL_ERROR_MESSAGE)).toBeNull();
    } finally {
      consoleError.mockRestore();
    }
  });
});
