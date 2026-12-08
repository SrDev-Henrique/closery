import { render, screen } from "@testing-library/react";
import {
  Children,
  isValidElement,
  type ReactElement,
  type ReactNode,
  Suspense,
} from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/db";
import type { ActiveSessions } from "@/features/sessions/types";
import ContaPage, * as pageModule from "./page";

const mocks = vi.hoisted(() => ({
  requireUser: vi.fn(),
  getSessionId: vi.fn(),
  loadProfileFormData: vi.fn(),
  loadActiveSessions: vi.fn(),
  redirect: vi.fn(),
}));

vi.mock("@/lib/auth/session", () => ({
  requireUser: mocks.requireUser,
  getSessionId: mocks.getSessionId,
}));
vi.mock("@/features/profile/profileView", () => ({
  loadProfileFormData: mocks.loadProfileFormData,
}));
vi.mock("@/features/sessions/activeSessions", () => ({
  loadActiveSessions: mocks.loadActiveSessions,
}));
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  redirect: mocks.redirect,
}));
// Os cartões têm testes próprios: aqui só interessa o que a página entrega a cada um e a ordem deles.
vi.mock("@/components/account/ProfileCard", () => ({
  ProfileCard: () => <div data-testid="profile" />,
}));
vi.mock("@/components/account/SessionCard", () => ({
  SessionCard: () => <div data-testid="session" />,
}));
vi.mock("@/components/account/NoAvatarNotice", () => ({
  NoAvatarNotice: () => <div data-testid="no-avatar" />,
}));
vi.mock("@/components/auth/PasskeyManager", () => ({
  PasskeyManager: () => <div data-testid="passkeys" />,
}));
vi.mock("@/components/account/ActiveSessions", () => ({
  ActiveSessions: ({ sessions, canRevoke }: ActiveSessions) => (
    <div
      data-testid="active-sessions"
      data-can-revoke={String(canRevoke)}
      data-session-ids={sessions.map((session) => session.id).join(",")}
    />
  ),
}));
// O diálogo do "Editar avatar" chega à Server Action, que abre o banco ao ser importada.
vi.mock("@/db", () => ({ db: {} }));

const AUTHZ = {
  userId: "u-ana",
  name: "Ana Teste",
  email: "ana@teste.dev",
  role: "operator",
  avatarVersion: 0,
};

const SESSIONS: ActiveSessions = {
  canRevoke: true,
  sessions: [
    {
      id: "s-atual",
      label: "Chrome no Windows",
      kind: "desktop",
      ip: null,
      lastAccess: "Ativa agora",
      current: true,
    },
    {
      id: "s-celular",
      label: "Safari no iPhone",
      kind: "mobile",
      ip: "198.51.100.4",
      lastAccess: "Último acesso hoje às 07:12",
      current: false,
    },
  ],
};

// O conteúdo da página é um componente assíncrono dentro do <Suspense> (a sessão é dado de requisição): aqui
// ele é chamado como função, com a sessão resolvida, e o resultado é renderizado.
async function renderContent() {
  const root = ContaPage() as ReactElement<{ children: ReactNode }>;
  const suspense = Children.toArray(root.props.children).find(
    (child): child is ReactElement<{ children: ReactElement }> =>
      isValidElement(child) && child.type === Suspense,
  );
  if (!suspense) throw new Error("a página perdeu o <Suspense>");
  const Content = suspense.props.children.type as () => Promise<ReactNode>;
  return render(await Content());
}

beforeEach(() => {
  vi.resetAllMocks();
  // A sessão é dado de requisição: por padrão ela nunca chega, então o Suspense mantém o esqueleto na tela.
  mocks.requireUser.mockReturnValue(new Promise(() => {}));
  mocks.redirect.mockImplementation((path: string) => {
    throw new Error(`redirect:${path}`);
  });
});

describe("/conta", () => {
  it("o título 'Conta' aparece já na primeira resposta, antes da sessão chegar", () => {
    const { container } = render(<ContaPage />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Conta" }),
    ).toBeInTheDocument();
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull();
    // Nenhum dado da pessoa antes da sessão.
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Sair" })).toBeNull();
    expect(screen.queryByTestId("active-sessions")).toBeNull();
  });

  it("exporta só o componente e o título 'Conta'", () => {
    expect(Object.keys(pageModule).sort()).toEqual(["default", "metadata"]);
    expect(pageModule.metadata).toEqual({ title: "Conta" });
  });

  describe("com a sessão resolvida", () => {
    beforeEach(() => {
      mocks.requireUser.mockResolvedValue(AUTHZ);
      mocks.getSessionId.mockResolvedValue("s-atual");
      mocks.loadProfileFormData.mockResolvedValue({ avatar: null, taken: [] });
      mocks.loadActiveSessions.mockResolvedValue(SESSIONS);
    });

    it("lê as sessões da pessoa com o id da sessão atual e o 'agora' da requisição", async () => {
      await renderContent();

      expect(mocks.loadActiveSessions).toHaveBeenCalledExactlyOnceWith(
        db,
        AUTHZ,
        "s-atual",
        expect.any(Date),
      );
    });

    it("as sessões e o canRevoke chegam ao cartão das sessões ativas", async () => {
      await renderContent();

      const card = screen.getByTestId("active-sessions");
      expect(card).toHaveAttribute("data-session-ids", "s-atual,s-celular");
      expect(card).toHaveAttribute("data-can-revoke", "true");
    });

    it("canRevoke falso (conta protegida) também chega ao cartão", async () => {
      mocks.loadActiveSessions.mockResolvedValue({
        ...SESSIONS,
        canRevoke: false,
      });
      await renderContent();

      expect(screen.getByTestId("active-sessions")).toHaveAttribute(
        "data-can-revoke",
        "false",
      );
    });

    it("o cartão das sessões ativas vem depois das passkeys", async () => {
      await renderContent();

      const passkeys = screen.getByTestId("passkeys");
      const sessions = screen.getByTestId("active-sessions");
      expect(
        passkeys.compareDocumentPosition(sessions) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });

    it("sem o id da sessão atual (nulo), as sessões ainda são lidas", async () => {
      mocks.getSessionId.mockResolvedValue(null);
      await renderContent();

      expect(mocks.loadActiveSessions).toHaveBeenCalledExactlyOnceWith(
        db,
        AUTHZ,
        null,
        expect.any(Date),
      );
    });

    it("a pessoa que sumiu entre a sessão e a leitura vai para a entrada, sem mostrar as sessões", async () => {
      mocks.loadProfileFormData.mockResolvedValue(null);

      await expect(renderContent()).rejects.toThrow("redirect:/entrar");

      expect(screen.queryByTestId("active-sessions")).toBeNull();
    });
  });
});
