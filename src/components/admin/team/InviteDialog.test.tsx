import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { fail } from "@/features/admin/result";
import type { SectorChoice } from "@/features/admin/sectors";
import { InviteDialog } from "./InviteDialog";

const mocks = vi.hoisted(() => ({
  createInviteAction: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
  writeText: vi.fn(),
}));

vi.mock("@/app/(app)/admin/equipe/actions", () => ({
  createInviteAction: mocks.createInviteAction,
}));
vi.mock("sonner", () => ({
  toast: { success: mocks.toastSuccess, error: mocks.toastError },
}));

const SECTOR_A: SectorChoice = {
  id: "11111111-1111-4111-8111-111111111111",
  name: "Almoxarifado",
  color: "lilac",
};
const SECTOR_B: SectorChoice = {
  id: "22222222-2222-4222-8222-222222222222",
  name: "Recebimento",
  color: "peach",
};
const LINK = "https://closery.example.test/convite/token-de-teste";
// 17:30 UTC = 14:30 em São Paulo.
const EXPIRES_AT = new Date("2026-11-28T17:30:00.000Z");
const LABEL = "Nome de referência (opcional)";

async function setup(sectors: SectorChoice[] = [SECTOR_A, SECTOR_B]) {
  const user = userEvent.setup();
  // O userEvent.setup() instala o próprio clipboard: o espião entra depois.
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText: mocks.writeText },
  });
  render(<InviteDialog sectors={sectors} />);
  await open(user);
  return { user };
}

async function open(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("button", { name: "Convidar pessoa" }));
  await screen.findByRole("dialog", { name: "Convidar pessoa" });
}

async function generate(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("button", { name: "Gerar convite" }));
  await screen.findByRole("dialog", { name: "Convite gerado" });
}

beforeEach(() => {
  vi.resetAllMocks();
  mocks.writeText.mockResolvedValue(undefined);
  mocks.createInviteAction.mockResolvedValue({
    ok: true,
    id: "convite-1",
    url: LINK,
    expiresAt: EXPIRES_AT,
  });
});

afterEach(() => {
  Reflect.deleteProperty(navigator, "clipboard");
});

describe("InviteDialog", () => {
  it("o modal só abre pelo botão 'Convidar pessoa'", async () => {
    const user = userEvent.setup();
    render(<InviteDialog sectors={[SECTOR_A]} />);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await open(user);

    expect(screen.getByLabelText(LABEL)).toBeInTheDocument();
  });

  it("nunca começa em branco: Operador e o primeiro setor já escolhidos", async () => {
    await setup();

    expect(screen.getByLabelText(LABEL)).toHaveValue("");
    expect(
      screen.getByText("Só para você reconhecer o convite na lista."),
    ).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Operador" })).toBeChecked();
    expect(
      screen.getByRole("radio", { name: "Administrador" }),
    ).not.toBeChecked();
    expect(screen.getByLabelText("Setor")).toHaveValue(SECTOR_A.id);
    expect(screen.getByRole("button", { name: "Gerar convite" })).toBeEnabled();
  });

  it("gera o convite de operador e troca o formulário pelo link, com o título 'Convite gerado'", async () => {
    const { user } = await setup();

    await user.type(screen.getByLabelText(LABEL), "Maria do Turno");
    await user.selectOptions(screen.getByLabelText("Setor"), SECTOR_B.id);
    await generate(user);

    expect(mocks.createInviteAction).toHaveBeenCalledWith({
      inviteeLabel: "Maria do Turno",
      role: "operator",
      sectorId: SECTOR_B.id,
    });
    expect(mocks.toastSuccess).toHaveBeenCalledWith("Convite gerado.");
    expect(screen.getByLabelText("Link do convite")).toHaveValue(LINK);
    expect(
      screen.getByText("Operador · Recebimento · Maria do Turno"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Válido até 28/11/2026 às 14:30. O link aparece só agora: se perder, cancele o convite e gere outro.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Gerar convite" }),
    ).not.toBeInTheDocument();
  });

  it("o resumo do convite de administrador é só o papel", async () => {
    const { user } = await setup();

    await user.click(screen.getByRole("radio", { name: "Administrador" }));
    await generate(user);

    expect(screen.getByText("Administrador")).toBeInTheDocument();
  });

  it("copiar o link do convite chama o clipboard", async () => {
    const { user } = await setup();
    await generate(user);

    await user.click(screen.getByRole("button", { name: "Copiar link" }));

    expect(mocks.writeText).toHaveBeenCalledWith(LINK);
    expect(mocks.toastSuccess).toHaveBeenCalledWith("Link copiado.");
  });

  it("Administrador troca o setor pela nota e envia setor nulo", async () => {
    const { user } = await setup();

    await user.click(screen.getByRole("radio", { name: "Administrador" }));

    expect(screen.queryByLabelText("Setor")).not.toBeInTheDocument();
    expect(
      screen.getByText("Administradores veem todos os setores."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Gerar convite" }));

    await waitFor(() =>
      expect(mocks.createInviteAction).toHaveBeenCalledWith({
        inviteeLabel: "",
        role: "admin",
        sectorId: null,
      }),
    );
  });

  it("Gerar outro convite volta ao formulário, limpa o nome e mantém papel e setor", async () => {
    const { user } = await setup();
    await user.type(screen.getByLabelText(LABEL), "Maria");
    await user.selectOptions(screen.getByLabelText("Setor"), SECTOR_B.id);
    await generate(user);

    await user.click(
      screen.getByRole("button", { name: "Gerar outro convite" }),
    );

    expect(
      await screen.findByRole("dialog", { name: "Convidar pessoa" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(LABEL)).toHaveValue("");
    expect(screen.getByLabelText("Setor")).toHaveValue(SECTOR_B.id);
    expect(screen.queryByLabelText("Link do convite")).not.toBeInTheDocument();
  });

  it("ao gerar o convite o foco vai para o 'Copiar link'", async () => {
    const { user } = await setup();

    await generate(user);

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Copiar link" })).toHaveFocus(),
    );
  });

  it("'Gerar outro convite' devolve o foco ao campo do nome de referência", async () => {
    const { user } = await setup();
    await generate(user);

    await user.click(
      screen.getByRole("button", { name: "Gerar outro convite" }),
    );

    await waitFor(() => expect(screen.getByLabelText(LABEL)).toHaveFocus());
  });

  describe("o link aparece uma vez só", () => {
    it("Esc não fecha o modal enquanto o link está na tela", async () => {
      const { user } = await setup();
      await generate(user);

      await user.keyboard("{Escape}");

      expect(
        screen.getByRole("dialog", { name: "Convite gerado" }),
      ).toBeInTheDocument();
      expect(screen.getByLabelText("Link do convite")).toHaveValue(LINK);
    });

    it("clicar fora não fecha o modal enquanto o link está na tela", async () => {
      const { user } = await setup();
      await generate(user);

      const overlay = document.querySelector('[data-slot="dialog-overlay"]');
      expect(overlay).not.toBeNull();
      await user.click(overlay as Element);

      expect(
        screen.getByRole("dialog", { name: "Convite gerado" }),
      ).toBeInTheDocument();
    });

    it("o X fecha, e a próxima abertura volta ao formulário (o link não volta)", async () => {
      const { user } = await setup();
      await generate(user);

      await user.click(screen.getByRole("button", { name: "Fechar" }));
      await waitFor(() =>
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
      );
      await open(user);

      expect(screen.getByLabelText(LABEL)).toBeInTheDocument();
      expect(
        screen.queryByLabelText("Link do convite"),
      ).not.toBeInTheDocument();
    });

    it("no formulário (antes de gerar) Esc fecha normalmente", async () => {
      const { user } = await setup();

      await user.keyboard("{Escape}");

      await waitFor(() =>
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
      );
    });

    // Entre o "Gerar convite" e a resposta o convite já pode existir no servidor: fechar agora perderia o link.
    it("com o envio pendente, clicar fora e Esc não fecham o modal, e o link aparece quando a resposta chega", async () => {
      let finish: (value: unknown) => void = () => {};
      mocks.createInviteAction.mockReturnValue(
        new Promise((resolve) => {
          finish = resolve;
        }),
      );
      const { user } = await setup();
      const submit = screen.getByRole("button", { name: "Gerar convite" });

      await user.click(submit);
      await waitFor(() => expect(submit).toBeDisabled());
      await user.keyboard("{Escape}");
      const overlay = document.querySelector('[data-slot="dialog-overlay"]');
      expect(overlay).not.toBeNull();
      await user.click(overlay as Element);

      expect(
        screen.getByRole("dialog", { name: "Convidar pessoa" }),
      ).toBeInTheDocument();

      finish({ ok: true, id: "c", url: LINK, expiresAt: EXPIRES_AT });
      await screen.findByRole("dialog", { name: "Convite gerado" });
      expect(screen.getByLabelText("Link do convite")).toHaveValue(LINK);
    });

    it("depois que o servidor recusa (nenhum convite criado), clicar fora volta a fechar o modal", async () => {
      let finish: (value: unknown) => void = () => {};
      mocks.createInviteAction.mockReturnValue(
        new Promise((resolve) => {
          finish = resolve;
        }),
      );
      const { user } = await setup();
      const submit = screen.getByRole("button", { name: "Gerar convite" });

      await user.click(submit);
      await waitFor(() => expect(submit).toBeDisabled());
      finish(
        fail("INVALID_INPUT", "Convite recusado pelo servidor.", {
          role: "Papel inválido.",
        }),
      );
      await screen.findByRole("alert");
      await waitFor(() => expect(submit).toBeEnabled());
      const overlay = document.querySelector('[data-slot="dialog-overlay"]');
      expect(overlay).not.toBeNull();
      await user.click(overlay as Element);

      await waitFor(() =>
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
      );
    });

    it("fechar pelo X no meio do envio não deixa a próxima abertura travada", async () => {
      let finish: (value: unknown) => void = () => {};
      mocks.createInviteAction.mockReturnValue(
        new Promise((resolve) => {
          finish = resolve;
        }),
      );
      const { user } = await setup();
      const submit = screen.getByRole("button", { name: "Gerar convite" });

      await user.click(submit);
      await waitFor(() => expect(submit).toBeDisabled());
      await user.click(screen.getByRole("button", { name: "Fechar" }));
      await waitFor(() =>
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
      );
      await open(user);
      await user.keyboard("{Escape}");

      await waitFor(() =>
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
      );
      finish({ ok: true, id: "c", url: LINK, expiresAt: EXPIRES_AT });
    });
  });

  it("recusa do servidor não rouba o foco do formulário", async () => {
    mocks.createInviteAction.mockResolvedValue(
      fail("SECTOR_INACTIVE", "Este setor está inativo. Escolha outro.", {
        sectorId: "Este setor está inativo. Escolha outro.",
      }),
    );
    const { user } = await setup();

    await user.click(screen.getByRole("button", { name: "Gerar convite" }));

    await screen.findByRole("alert");
    expect(screen.getByLabelText(LABEL)).not.toHaveFocus();
    expect(screen.queryByLabelText("Link do convite")).not.toBeInTheDocument();
  });

  it("nome de referência acima de 80 caracteres: recusa no cliente", async () => {
    const { user } = await setup();

    await user.click(screen.getByLabelText(LABEL));
    await user.paste("a".repeat(81));
    await user.click(screen.getByRole("button", { name: "Gerar convite" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "O nome de referência pode ter no máximo 80 caracteres.",
    );
    expect(mocks.createInviteAction).not.toHaveBeenCalled();
  });

  it("80 caracteres exatos passam", async () => {
    const { user } = await setup();

    await user.click(screen.getByLabelText(LABEL));
    await user.paste("a".repeat(80));
    await user.click(screen.getByRole("button", { name: "Gerar convite" }));

    await waitFor(() =>
      expect(mocks.createInviteAction).toHaveBeenCalledTimes(1),
    );
  });

  it("recusa do servidor no campo setor aparece nele e preserva o que foi digitado", async () => {
    mocks.createInviteAction.mockResolvedValue(
      fail("SECTOR_INACTIVE", "Este setor está inativo. Escolha outro.", {
        sectorId: "Este setor está inativo. Escolha outro.",
      }),
    );
    const { user } = await setup();

    await user.type(screen.getByLabelText(LABEL), "Maria");
    await user.click(screen.getByRole("button", { name: "Gerar convite" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Este setor está inativo. Escolha outro.",
    );
    expect(screen.getByLabelText(LABEL)).toHaveValue("Maria");
    expect(screen.getByLabelText("Setor")).toHaveValue(SECTOR_A.id);
    expect(screen.queryByLabelText("Link do convite")).not.toBeInTheDocument();
    expect(mocks.toastError).not.toHaveBeenCalled();
  });

  it("lista de setores trocada: mostra e envia o primeiro setor disponível", async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <InviteDialog sectors={[SECTOR_A, SECTOR_B]} />,
    );
    await open(user);
    await user.selectOptions(screen.getByLabelText("Setor"), SECTOR_B.id);

    rerender(<InviteDialog sectors={[SECTOR_A]} />);

    expect(screen.getByLabelText("Setor")).toHaveValue(SECTOR_A.id);
    await user.click(screen.getByRole("button", { name: "Gerar convite" }));
    await waitFor(() =>
      expect(mocks.createInviteAction).toHaveBeenCalledWith({
        inviteeLabel: "",
        role: "operator",
        sectorId: SECTOR_A.id,
      }),
    );
  });

  it("setor que só aparece depois do carregamento é enviado, não nulo", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<InviteDialog sectors={[]} />);
    await open(user);

    rerender(<InviteDialog sectors={[SECTOR_B]} />);
    await user.click(screen.getByRole("button", { name: "Gerar convite" }));

    await waitFor(() =>
      expect(mocks.createInviteAction).toHaveBeenCalledWith({
        inviteeLabel: "",
        role: "operator",
        sectorId: SECTOR_B.id,
      }),
    );
  });

  it("o link gerado sobrevive a um rerender com props novas (F2-20)", async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <InviteDialog sectors={[SECTOR_A, SECTOR_B]} />,
    );
    await open(user);
    await generate(user);
    expect(screen.getByLabelText("Link do convite")).toHaveValue(LINK);

    rerender(<InviteDialog sectors={[SECTOR_B]} />);

    expect(screen.getByLabelText("Link do convite")).toHaveValue(LINK);
  });

  it("erro do servidor em campo que o formulário não desenha aparece no pé", async () => {
    mocks.createInviteAction.mockResolvedValue(
      fail("INVALID_INPUT", "Convite recusado pelo servidor.", {
        role: "Papel inválido.",
      }),
    );
    const { user } = await setup();

    await user.click(screen.getByRole("button", { name: "Gerar convite" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Convite recusado pelo servidor.",
    );
  });

  it("erro inesperado vira a mensagem padrão no formulário", async () => {
    mocks.createInviteAction.mockRejectedValue(new Error("rede"));
    const { user } = await setup();

    await user.click(screen.getByRole("button", { name: "Gerar convite" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Não foi possível concluir. Tente de novo.",
    );
    expect(screen.getByRole("button", { name: "Gerar convite" })).toBeEnabled();
  });

  it("sem setor ativo: explica, leva a Setores e não oferece gerar para operador", async () => {
    const { user } = await setup([]);

    expect(
      screen.getByText("Cadastre um setor antes de convidar um operador."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Ir para Setores" }),
    ).toHaveAttribute("href", "/admin/setores");
    expect(
      screen.queryByRole("button", { name: "Gerar convite" }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("radio", { name: "Administrador" }));

    expect(
      screen.queryByRole("link", { name: "Ir para Setores" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Gerar convite" }),
    ).toBeInTheDocument();
  });

  it("trava o botão enquanto gera e não envia duas vezes", async () => {
    let finish: (value: unknown) => void = () => {};
    mocks.createInviteAction.mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    const { user } = await setup();
    const submit = screen.getByRole("button", { name: "Gerar convite" });

    await user.click(submit);
    await waitFor(() => expect(submit).toBeDisabled());
    await user.click(submit);
    expect(mocks.createInviteAction).toHaveBeenCalledTimes(1);

    finish({ ok: true, id: "c", url: LINK, expiresAt: EXPIRES_AT });
    expect(
      await screen.findByRole("dialog", { name: "Convite gerado" }),
    ).toBeInTheDocument();
  });
});
