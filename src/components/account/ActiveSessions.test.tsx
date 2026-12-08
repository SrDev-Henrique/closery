import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { fail, INTERNAL_ERROR_MESSAGE, ok } from "@/features/admin/result";
import {
  othersRevokedToast,
  PROTECTED_SESSIONS_MESSAGE,
  SESSION_NOT_FOUND_MESSAGE,
  SESSION_REVOKED_TOAST,
} from "@/features/sessions/messages";
import type { ActiveSessionRow } from "@/features/sessions/types";
import { ActiveSessions } from "./ActiveSessions";

const mocks = vi.hoisted(() => ({
  revokeSessionAction: vi.fn(),
  revokeOtherSessionsAction: vi.fn(),
  toastSuccess: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock("@/app/(app)/conta/actions", () => ({
  revokeSessionAction: mocks.revokeSessionAction,
  revokeOtherSessionsAction: mocks.revokeOtherSessionsAction,
}));
vi.mock("sonner", () => ({ toast: { success: mocks.toastSuccess } }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mocks.refresh }),
}));

const CURRENT: ActiveSessionRow = {
  id: "s-atual",
  label: "Chrome no Windows",
  kind: "desktop",
  ip: "203.0.113.7",
  lastAccess: "Ativa agora",
  current: true,
};
const PHONE: ActiveSessionRow = {
  id: "s-celular",
  label: "Safari no iPhone",
  kind: "mobile",
  ip: "198.51.100.4",
  lastAccess: "Último acesso hoje às 07:12",
  current: false,
};
const OTHER_PC: ActiveSessionRow = {
  id: "s-outro-pc",
  label: "Edge no Windows",
  kind: "desktop",
  ip: null,
  lastAccess: "Último acesso ontem às 22:40",
  current: false,
};

function setup(sessions: ActiveSessionRow[], canRevoke = true) {
  return render(<ActiveSessions sessions={sessions} canRevoke={canRevoke} />);
}

const rowOf = (label: string) =>
  screen.getByText(label).closest("li") as HTMLElement;
// O nome acessível leva o último acesso depois do aparelho (dois "Chrome no Windows" não podem ser iguais).
const revokeButtonName = (label: string) =>
  new RegExp(`^Encerrar sessão de ${label}`);
const revokeButton = (label: string) =>
  screen.getByRole("button", { name: revokeButtonName(label) });
const othersButton = () =>
  screen.getByRole("button", { name: "Encerrar as outras sessões" });

beforeEach(() => {
  vi.resetAllMocks();
});

describe("ActiveSessions", () => {
  it("é a região 'Sessões ativas', com uma linha por sessão e a contagem delas", () => {
    setup([CURRENT, PHONE, OTHER_PC]);

    expect(
      screen.getByRole("region", { name: "Sessões ativas" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: "Sessões ativas" }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    expect(screen.getByText("3 sessões")).toBeInTheDocument();
  });

  it("uma sessão só: a contagem fica no singular", () => {
    setup([CURRENT]);

    expect(screen.getByText("1 sessão")).toBeInTheDocument();
  });

  it("cada linha mostra o aparelho, o último acesso e o IP (ou diz que não foi registrado)", () => {
    setup([CURRENT, OTHER_PC]);

    expect(rowOf(CURRENT.label)).toHaveTextContent(
      `${CURRENT.lastAccess} · IP ${CURRENT.ip}`,
    );
    expect(rowOf(OTHER_PC.label)).toHaveTextContent(
      `${OTHER_PC.lastAccess} · IP não registrado`,
    );
    expect(rowOf(OTHER_PC.label)).not.toHaveTextContent("null");
  });

  it("só a sessão atual leva o chip 'Este aparelho' e não tem 'Encerrar'", () => {
    setup([CURRENT, PHONE]);

    expect(
      within(rowOf(CURRENT.label)).getByText("Este aparelho"),
    ).toBeVisible();
    expect(
      within(rowOf(CURRENT.label)).queryByRole("button"),
    ).not.toBeInTheDocument();
    expect(
      within(rowOf(PHONE.label)).queryByText("Este aparelho"),
    ).not.toBeInTheDocument();
    expect(revokeButton(PHONE.label)).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: revokeButtonName(CURRENT.label) }),
    ).not.toBeInTheDocument();
  });

  describe("encerrar uma sessão", () => {
    it("pede confirmação e 'Voltar' fecha sem chamar a action", async () => {
      setup([CURRENT, PHONE]);

      await userEvent.click(revokeButton(PHONE.label));

      const dialog = await screen.findByRole("dialog", {
        name: "Encerrar esta sessão?",
      });
      expect(dialog).toHaveTextContent(PHONE.label);
      expect(mocks.revokeSessionAction).not.toHaveBeenCalled();

      await userEvent.click(
        within(dialog).getByRole("button", { name: "Voltar" }),
      );

      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      expect(mocks.revokeSessionAction).not.toHaveBeenCalled();
      expect(mocks.toastSuccess).not.toHaveBeenCalled();
    });

    it("confirmar chama a action com o id da linha certa e avisa", async () => {
      mocks.revokeSessionAction.mockResolvedValue(ok());
      setup([CURRENT, PHONE, OTHER_PC]);

      await userEvent.click(revokeButton(OTHER_PC.label));
      await userEvent.click(
        await screen.findByRole("button", { name: "Encerrar sessão" }),
      );

      await waitFor(() =>
        expect(mocks.toastSuccess).toHaveBeenCalledExactlyOnceWith(
          SESSION_REVOKED_TOAST,
        ),
      );
      expect(mocks.revokeSessionAction).toHaveBeenCalledExactlyOnceWith({
        sessionId: OTHER_PC.id,
      });
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    });

    it("falha do servidor: o diálogo continua aberto com a mensagem e sem toast", async () => {
      mocks.revokeSessionAction.mockResolvedValue(
        fail("NOT_FOUND", SESSION_NOT_FOUND_MESSAGE),
      );
      setup([CURRENT, PHONE]);

      await userEvent.click(revokeButton(PHONE.label));
      await userEvent.click(
        await screen.findByRole("button", { name: "Encerrar sessão" }),
      );

      expect(
        await screen.findByText(SESSION_NOT_FOUND_MESSAGE),
      ).toBeInTheDocument();
      expect(screen.getByRole("dialog")).toBeInTheDocument();
      expect(mocks.toastSuccess).not.toHaveBeenCalled();
      // A lista estava velha (a sessão já tinha saído): atualiza a tela para a linha sumir.
      expect(mocks.refresh).toHaveBeenCalledOnce();
    });

    it("outra falha do servidor não atualiza a tela", async () => {
      mocks.revokeSessionAction.mockResolvedValue(
        fail("INTERNAL", INTERNAL_ERROR_MESSAGE),
      );
      setup([CURRENT, PHONE]);

      await userEvent.click(revokeButton(PHONE.label));
      await userEvent.click(
        await screen.findByRole("button", { name: "Encerrar sessão" }),
      );

      expect(
        await screen.findByText(INTERNAL_ERROR_MESSAGE),
      ).toBeInTheDocument();
      expect(mocks.refresh).not.toHaveBeenCalled();
    });

    it("a action que lança (rede) vira a mensagem padrão no diálogo, sem toast", async () => {
      mocks.revokeSessionAction.mockRejectedValue(new Error("rede"));
      setup([CURRENT, PHONE]);

      await userEvent.click(revokeButton(PHONE.label));
      await userEvent.click(
        await screen.findByRole("button", { name: "Encerrar sessão" }),
      );

      expect(
        await screen.findByText(INTERNAL_ERROR_MESSAGE),
      ).toBeInTheDocument();
      expect(screen.getByRole("dialog")).toBeInTheDocument();
      expect(mocks.toastSuccess).not.toHaveBeenCalled();
    });
  });

  describe("encerrar as outras sessões", () => {
    it("o botão só aparece quando há outra sessão", () => {
      setup([CURRENT]);

      expect(
        screen.queryByRole("button", { name: "Encerrar as outras sessões" }),
      ).not.toBeInTheDocument();
      expect(
        screen.getByText("Só este aparelho está conectado."),
      ).toBeInTheDocument();
    });

    it("com outras sessões o botão aparece e o aviso de 'só este aparelho' não", () => {
      setup([CURRENT, PHONE]);

      expect(othersButton()).toBeInTheDocument();
      expect(
        screen.queryByText("Só este aparelho está conectado."),
      ).not.toBeInTheDocument();
    });

    it("pede confirmação e 'Voltar' fecha sem chamar a action", async () => {
      setup([CURRENT, PHONE]);

      await userEvent.click(othersButton());

      const dialog = await screen.findByRole("dialog", {
        name: "Encerrar as outras sessões?",
      });
      expect(mocks.revokeOtherSessionsAction).not.toHaveBeenCalled();

      await userEvent.click(
        within(dialog).getByRole("button", { name: "Voltar" }),
      );

      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      expect(mocks.revokeOtherSessionsAction).not.toHaveBeenCalled();
    });

    it("confirmar chama a action uma vez e avisa com a contagem", async () => {
      mocks.revokeOtherSessionsAction.mockResolvedValue(ok({ count: 2 }));
      setup([CURRENT, PHONE, OTHER_PC]);

      await userEvent.click(othersButton());
      await userEvent.click(
        await screen.findByRole("button", { name: "Encerrar sessões" }),
      );

      await waitFor(() =>
        expect(mocks.toastSuccess).toHaveBeenCalledExactlyOnceWith(
          othersRevokedToast(2),
        ),
      );
      expect(mocks.revokeOtherSessionsAction).toHaveBeenCalledTimes(1);
      expect(mocks.revokeSessionAction).not.toHaveBeenCalled();
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    });

    it("se o servidor não achou outras sessões (contagem 0), o aviso diz que não havia", async () => {
      mocks.revokeOtherSessionsAction.mockResolvedValue(ok({ count: 0 }));
      setup([CURRENT, PHONE]);

      await userEvent.click(othersButton());
      await userEvent.click(
        await screen.findByRole("button", { name: "Encerrar sessões" }),
      );

      await waitFor(() =>
        expect(mocks.toastSuccess).toHaveBeenCalledExactlyOnceWith(
          othersRevokedToast(0),
        ),
      );
    });

    it("falha do servidor: o diálogo continua aberto com a mensagem e sem toast", async () => {
      mocks.revokeOtherSessionsAction.mockResolvedValue(
        fail("FORBIDDEN", PROTECTED_SESSIONS_MESSAGE),
      );
      setup([CURRENT, PHONE]);

      await userEvent.click(othersButton());
      await userEvent.click(
        await screen.findByRole("button", { name: "Encerrar sessões" }),
      );

      expect(
        await screen.findByText(PROTECTED_SESSIONS_MESSAGE),
      ).toBeInTheDocument();
      expect(screen.getByRole("dialog")).toBeInTheDocument();
      expect(mocks.toastSuccess).not.toHaveBeenCalled();
    });
  });

  describe("sem permissão de encerrar (conta protegida da demonstração)", () => {
    it("nenhum botão de encerrar aparece, nem o das outras, e a nota entra no lugar", () => {
      setup([CURRENT, PHONE, OTHER_PC], false);

      expect(screen.queryByRole("button")).not.toBeInTheDocument();
      expect(screen.getByText(PROTECTED_SESSIONS_MESSAGE)).toBeInTheDocument();
      // A lista continua: ver os aparelhos não é o que a demonstração protege.
      expect(screen.getAllByRole("listitem")).toHaveLength(3);
    });

    it("com permissão, a nota não aparece", () => {
      setup([CURRENT, PHONE]);

      expect(
        screen.queryByText(PROTECTED_SESSIONS_MESSAGE),
      ).not.toBeInTheDocument();
    });
  });
});
