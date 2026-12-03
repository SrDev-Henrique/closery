import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { fail, ok } from "@/features/admin/result";

import { directRun, inviteOf, snapshotOf } from "../../../test/onboardingWorld";
import { pickOption } from "../../../test/pickOption";
import { type InviteLink, StepInvites } from "./StepInvites";
import { REQUIRED_MESSAGES } from "./stepCopy";

const mocks = vi.hoisted(() => ({
  createInviteAction: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
  writeText: vi.fn(),
}));
vi.mock("@/features/onboarding/actions", () => ({
  createInviteAction: mocks.createInviteAction,
}));
vi.mock("sonner", () => ({
  toast: { success: mocks.toastSuccess, error: mocks.toastError },
}));

const SECTORS = snapshotOf({
  sectors: [
    { id: "s1", name: "Doca" },
    { id: "s2", name: "Pátio" },
  ],
}).sectors;

const URL_OF_LINK = "https://closery.example.test/convite/token-de-teste";

function setup(props: Partial<Parameters<typeof StepInvites>[0]> = {}) {
  const handlers = {
    onLinkCreated: vi.fn(),
    onLinkCopied: vi.fn(),
    onCancel: vi.fn(),
  };
  const view = render(
    <StepInvites
      sectors={SECTORS}
      invites={[]}
      total={0}
      links={{}}
      run={directRun}
      {...handlers}
      {...props}
    />,
  );
  return { ...handlers, ...view };
}

const nameInput = () => screen.getByLabelText("Nome");
const createButton = () =>
  screen.getByRole("button", { name: "Criar convite" });
const roleRadio = (name: "Operador" | "Administrador") =>
  screen.getByRole("radio", { name });

beforeEach(() => {
  vi.resetAllMocks();
  mocks.createInviteAction.mockResolvedValue(
    ok({ id: "i-novo", url: URL_OF_LINK }),
  );
  mocks.writeText.mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText: mocks.writeText },
  });
});

afterEach(() => {
  Reflect.deleteProperty(navigator, "clipboard");
  Reflect.deleteProperty(navigator, "share");
});

describe("StepInvites: formulário", () => {
  it("nasce com o papel mais comum (Operador) e o primeiro setor escolhido; só o nome está vazio", () => {
    setup();

    expect(roleRadio("Operador")).toBeChecked();
    expect(roleRadio("Administrador")).not.toBeChecked();
    expect(screen.getByLabelText("Setor")).toHaveTextContent("Doca");
    expect(nameInput()).toHaveValue("");
  });

  it("nome vazio não chega ao servidor: erro no campo, foco nele", async () => {
    setup();

    await userEvent.click(createButton());

    expect(await screen.findByRole("alert")).toHaveTextContent(
      REQUIRED_MESSAGES.invitee,
    );
    expect(nameInput()).toBeInvalid();
    expect(nameInput()).toHaveFocus();
    expect(mocks.createInviteAction).not.toHaveBeenCalled();
  });

  it("operador: entrega o nome, o papel e o setor escolhido", async () => {
    setup();

    await userEvent.type(nameInput(), "Ana Teste");
    await pickOption(screen.getByLabelText("Setor"), "Pátio");
    await userEvent.click(createButton());

    await waitFor(() =>
      expect(mocks.createInviteAction).toHaveBeenCalledWith({
        inviteeLabel: "Ana Teste",
        role: "operator",
        sectorId: "s2",
      }),
    );
  });

  it("administrador: não pede setor e entrega setor nulo", async () => {
    setup();

    await userEvent.click(roleRadio("Administrador"));
    expect(screen.queryByLabelText("Setor")).not.toBeInTheDocument();
    await userEvent.type(nameInput(), "Bruno Teste");
    await userEvent.click(createButton());

    await waitFor(() =>
      expect(mocks.createInviteAction).toHaveBeenCalledWith({
        inviteeLabel: "Bruno Teste",
        role: "admin",
        sectorId: null,
      }),
    );
  });

  it("com o convite criado, entrega o id e o link para a tela guardar, e o nome volta vazio com o foco", async () => {
    const { onLinkCreated } = setup();

    await userEvent.type(nameInput(), "Ana Teste");
    await userEvent.click(createButton());

    await waitFor(() =>
      expect(onLinkCreated).toHaveBeenCalledWith("i-novo", URL_OF_LINK),
    );
    await waitFor(() => expect(nameInput()).toHaveValue(""));
    expect(nameInput()).toHaveFocus();
  });

  it("recusa do servidor: a mensagem fica no campo, nenhum link é guardado e o nome permanece", async () => {
    mocks.createInviteAction.mockResolvedValue(
      fail("INVALID_INPUT", "Confira os campos.", {
        inviteeLabel: "O nome pode ter no máximo 80 caracteres.",
      }),
    );
    const { onLinkCreated } = setup();

    await userEvent.type(nameInput(), "Ana Teste");
    await userEvent.click(createButton());

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "O nome pode ter no máximo 80 caracteres.",
    );
    expect(onLinkCreated).not.toHaveBeenCalled();
    expect(nameInput()).toHaveValue("Ana Teste");
  });

  it("sem setor cadastrado o operador não tem onde entrar: não chama o servidor", async () => {
    setup({ sectors: [] });

    await userEvent.type(nameInput(), "Ana Teste");
    await userEvent.click(createButton());

    expect(mocks.createInviteAction).not.toHaveBeenCalled();
  });
});

describe("StepInvites: convites criados", () => {
  it("sem convites mostra o vazio e o contador em zero", () => {
    setup();

    const section = screen.getByRole("region", { name: /Convites criados/ });
    expect(within(section).queryByRole("list")).not.toBeInTheDocument();
    expect(within(section).getByText("0")).toBeInTheDocument();
  });

  it("convite que veio do servidor mostra só o estado e o Cancelar (o link não volta)", async () => {
    const invite = inviteOf();
    const { onCancel } = setup({ invites: [invite], total: 1 });

    const list = screen.getByRole("list", { name: /Convites criados/ });
    expect(within(list).getAllByRole("listitem")).toHaveLength(1);
    expect(
      screen.queryByRole("button", { name: /Copiar o link/ }),
    ).not.toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", { name: "Cancelar o convite de Ana Teste" }),
    );

    expect(onCancel).toHaveBeenCalledWith(invite);
  });

  it("convite criado agora mostra o link, com Copiar e Cancelar", () => {
    const links: Record<string, InviteLink> = {
      i1: { url: URL_OF_LINK, copied: false },
    };
    setup({ invites: [inviteOf()], total: 1, links });

    expect(screen.getByText(URL_OF_LINK)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Copiar o link de Ana Teste" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Cancelar o convite de Ana Teste" }),
    ).toBeInTheDocument();
  });

  it("copiar põe o link na área de transferência e avisa a tela", async () => {
    const { onLinkCopied } = setup({
      invites: [inviteOf()],
      total: 1,
      links: { i1: { url: URL_OF_LINK, copied: false } },
    });

    await userEvent.click(
      screen.getByRole("button", { name: "Copiar o link de Ana Teste" }),
    );

    await waitFor(() =>
      expect(mocks.writeText).toHaveBeenCalledWith(URL_OF_LINK),
    );
    await waitFor(() => expect(onLinkCopied).toHaveBeenCalledWith("i1"));
  });

  it("copiar recusado pelo navegador não marca o link como copiado", async () => {
    mocks.writeText.mockRejectedValue(
      new DOMException("negado", "NotAllowedError"),
    );
    const { onLinkCopied } = setup({
      invites: [inviteOf()],
      total: 1,
      links: { i1: { url: URL_OF_LINK, copied: false } },
    });

    await userEvent.click(
      screen.getByRole("button", { name: "Copiar o link de Ana Teste" }),
    );

    await waitFor(() => expect(mocks.toastError).toHaveBeenCalled());
    expect(onLinkCopied).not.toHaveBeenCalled();
  });

  it("o estado do convite muda ao copiar (pendente, link pronto, link copiado)", () => {
    const invite = inviteOf();
    const statusOf = (links: Record<string, InviteLink>) => {
      const { container, unmount } = render(
        <StepInvites
          sectors={SECTORS}
          invites={[invite]}
          total={1}
          links={links}
          run={directRun}
          onLinkCreated={vi.fn()}
          onLinkCopied={vi.fn()}
          onCancel={vi.fn()}
        />,
      );
      const text =
        container.querySelector('[data-slot="invite-status"]')?.textContent ??
        "";
      unmount();
      return text;
    };

    const pending = statusOf({});
    const ready = statusOf({ i1: { url: URL_OF_LINK, copied: false } });
    const copied = statusOf({ i1: { url: URL_OF_LINK, copied: true } });

    expect(new Set([pending, ready, copied]).size).toBe(3);
    expect([pending, ready, copied].every((text) => text !== "")).toBe(true);
  });

  it("compartilhar só aparece onde o aparelho sabe compartilhar", async () => {
    const links = { i1: { url: URL_OF_LINK, copied: false } };
    const { unmount } = setup({ invites: [inviteOf()], total: 1, links });
    expect(
      screen.queryByRole("button", { name: /Compartilhar o link/ }),
    ).not.toBeInTheDocument();
    unmount();

    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: vi.fn().mockResolvedValue(undefined),
    });
    setup({ invites: [inviteOf()], total: 1, links });

    expect(
      await screen.findByRole("button", {
        name: "Compartilhar o link de Ana Teste",
      }),
    ).toBeInTheDocument();
  });

  it("convite sem nome usa um rótulo geral nas ações", () => {
    setup({
      invites: [inviteOf({ inviteeLabel: null })],
      total: 1,
    });

    expect(
      screen.getByRole("button", { name: "Cancelar o convite de Convite" }),
    ).toBeInTheDocument();
  });

  it("lista cortada diz quantos mostra de quantos há", () => {
    setup({ invites: [inviteOf()], total: 60 });

    expect(screen.getByText("Mostrando 1 de 60 convites.")).toBeInTheDocument();
  });
});
