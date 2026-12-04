import { render } from "@testing-library/react";
import type { ComponentProps, ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { OnboardingScreen } from "@/components/onboarding/OnboardingScreen";
import { SETUP_STEPS } from "@/features/onboarding/validation";

import {
  destinationOf,
  itemOf,
  readySnapshot,
  shiftOf,
  snapshotOf,
} from "../../../../test/onboardingWorld";
import ConfiguracaoPage, * as pageModule from "./page";

const mocks = vi.hoisted(() => ({
  requireAdmin: vi.fn(),
  getTourState: vi.fn(),
  isSetupComplete: vi.fn(),
  loadSetupSnapshot: vi.fn(),
  loadInactiveCatalog: vi.fn(),
  screen: vi.fn(),
}));

// A sessão é dado de requisição: por padrão ela nunca chega, então o Suspense mantém o esqueleto na tela.
vi.mock("@/lib/auth/session", () => ({
  requireAdmin: mocks.requireAdmin,
  getTourState: mocks.getTourState,
}));
vi.mock("@/features/onboarding/setup", () => ({
  isSetupComplete: mocks.isSetupComplete,
}));
vi.mock("@/features/onboarding/snapshot", () => ({
  loadSetupSnapshot: mocks.loadSetupSnapshot,
}));
vi.mock("@/features/onboarding/tourInactive", () => ({
  loadInactiveCatalog: mocks.loadInactiveCatalog,
}));
// A tela chega às Server Actions, que abrem o banco ao serem importadas.
vi.mock("@/components/onboarding/OnboardingScreen", () => ({
  OnboardingScreen: mocks.screen,
}));
vi.mock("@/db", () => ({ db: {} }));
// O que o Next faz: `redirect` e `notFound` interrompem a renderização lançando.
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`NEXT_REDIRECT ${url}`);
  },
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

type PageProps = Parameters<typeof ConfiguracaoPage>[0];
type ScreenProps = ComponentProps<typeof OnboardingScreen>;

const ADMIN = {
  userId: "u1",
  name: "Ana Teste",
  email: "ana@example.test",
  role: "admin",
  sectorId: null,
  profileCompleted: false,
  avatarVersion: "v7",
};

beforeEach(() => {
  vi.resetAllMocks();
  mocks.requireAdmin.mockReturnValue(new Promise(() => {}));
});

// O `OnboardingContent` não é exportado (a página só exporta o componente e o título): ele é o filho do
// <Suspense>, então a página chamada como função entrega o elemento dele, e ele é um componente assíncrono
// que se chama com as próprias props.
async function renderContent(
  search: Awaited<PageProps["searchParams"]>,
): Promise<ReactElement<ScreenProps>> {
  const page = ConfiguracaoPage({
    searchParams: Promise.resolve(search),
  }) as ReactElement<{ children: ReactElement<PageProps> }>;
  const content = page.props.children;
  const Content = content.type as (
    props: PageProps,
  ) => Promise<ReactElement<ScreenProps>>;
  return Content(content.props);
}

describe("/configuracao", () => {
  it("antes da sessão chegar, só o esqueleto: nada da pessoa nem da operação", () => {
    const { container } = render(
      <ConfiguracaoPage searchParams={Promise.resolve({})} />,
    );

    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull();
    expect(container.textContent).toBe("");
  });

  it("exporta só o componente e o título 'Configuração inicial'", () => {
    expect(Object.keys(pageModule).sort()).toEqual(["default", "metadata"]);
    expect(pageModule.metadata).toEqual({ title: "Configuração inicial" });
  });
});

describe("/configuracao: o conteúdo depois da sessão", () => {
  beforeEach(() => {
    mocks.requireAdmin.mockResolvedValue(ADMIN);
    mocks.isSetupComplete.mockResolvedValue(false);
    mocks.loadSetupSnapshot.mockResolvedValue(readySnapshot());
  });

  it("o portão aceita a configuração e o perfil por completar (sem isso redirecionaria para cá em laço)", async () => {
    await renderContent({});

    expect(mocks.requireAdmin).toHaveBeenCalledWith({
      allowIncompleteProfile: true,
      allowIncompleteSetup: true,
    });
  });

  it("com a configuração já concluída, o administrador volta ao painel e nada da operação é lido", async () => {
    mocks.isSetupComplete.mockResolvedValue(true);
    mocks.getTourState.mockResolvedValue({ demo: false, pending: false });

    await expect(renderContent({})).rejects.toThrow("NEXT_REDIRECT /admin");

    expect(mocks.loadSetupSnapshot).not.toHaveBeenCalled();
    expect(mocks.loadInactiveCatalog).not.toHaveBeenCalled();
  });

  it("enquanto a configuração não está concluída, o tour nem é consultado", async () => {
    await renderContent({});

    expect(mocks.getTourState).not.toHaveBeenCalled();
    expect(mocks.loadInactiveCatalog).not.toHaveBeenCalled();
  });

  it("operador recebe 404 (o portão lança) e nada é lido nem redirecionado", async () => {
    mocks.requireAdmin.mockImplementation(() => {
      throw new Error("NEXT_NOT_FOUND");
    });

    await expect(renderContent({})).rejects.toThrow("NEXT_NOT_FOUND");

    expect(mocks.isSetupComplete).not.toHaveBeenCalled();
    expect(mocks.loadSetupSnapshot).not.toHaveBeenCalled();
  });

  it("entrega à tela o snapshot, a pessoa e o perfil por completar (o 'Concluir' leva a ele)", async () => {
    const snapshot = readySnapshot();
    mocks.loadSetupSnapshot.mockResolvedValue(snapshot);

    const screen = await renderContent({ etapa: "turnos" });

    expect(screen.type).toBe(mocks.screen);
    expect(screen.props.snapshot).toBe(snapshot);
    expect(screen.props.initialStep).toBe("turnos");
    expect(screen.props.profilePending).toBe(true);
    expect(screen.props.user).toEqual({
      name: "Ana Teste",
      email: "ana@example.test",
      avatarSrc: "/api/avatar/v2/u1?v=v7",
    });
  });

  it("com o perfil já completo, a tela não fala em perfil", async () => {
    mocks.requireAdmin.mockResolvedValue({ ...ADMIN, profileCompleted: true });

    expect((await renderContent({})).props.profilePending).toBe(false);
  });

  it("perfil sem o campo (sessão que não o trouxe) vale como completo, nunca como pendente", async () => {
    const { profileCompleted: _omitted, ...withoutField } = ADMIN;
    mocks.requireAdmin.mockResolvedValue(withoutField);

    expect((await renderContent({})).props.profilePending).toBe(false);
  });

  it("`?etapa=` repetido (uma lista) vale o primeiro, sem quebrar", async () => {
    const screen = await renderContent({ etapa: ["destinos", "setores"] });

    expect(screen.props.initialStep).toBe("destinos");
  });

  it("`?etapa=` lista vazia ou desconhecida cai na etapa dos dados (a Revisão, com tudo certo)", async () => {
    expect((await renderContent({ etapa: [] })).props.initialStep).toBe(
      "revisao",
    );
    expect((await renderContent({ etapa: ["nada"] })).props.initialStep).toBe(
      "revisao",
    );
    expect((await renderContent({ etapa: "nada" })).props.initialStep).toBe(
      "revisao",
    );
  });

  it("sem `?etapa=`, abre onde falta: a primeira pendência", async () => {
    mocks.loadSetupSnapshot.mockResolvedValue(
      snapshotOf({
        sectors: [{ id: "s1", name: "Doca" }],
        shifts: [shiftOf("s1")],
        destinations: [destinationOf()],
      }),
    );

    expect((await renderContent({})).props.initialStep).toBe("itens");
  });

  it("a URL não é um atalho para adiante: com pendência, uma etapa à frente volta para a que falta", async () => {
    mocks.loadSetupSnapshot.mockResolvedValue(
      snapshotOf({
        sectors: [{ id: "s1", name: "Doca" }],
        shifts: [shiftOf("s1")],
        destinations: [destinationOf()],
      }),
    );

    expect((await renderContent({ etapa: "convites" })).props.initialStep).toBe(
      "itens",
    );
    expect(
      (await renderContent({ etapa: ["revisao", "setores"] })).props
        .initialStep,
    ).toBe("itens");
    // Voltar a uma etapa anterior à pendência sempre vale.
    expect((await renderContent({ etapa: "setores" })).props.initialStep).toBe(
      "setores",
    );
  });

  it("com tudo certo, qualquer etapa pedida vale, inclusive Convites", async () => {
    mocks.loadSetupSnapshot.mockResolvedValue(
      snapshotOf({
        sectors: [{ id: "s1", name: "Doca" }],
        shifts: [shiftOf("s1")],
        items: [itemOf("s1")],
        destinations: [destinationOf()],
      }),
    );

    for (const step of SETUP_STEPS) {
      expect((await renderContent({ etapa: step })).props.initialStep).toBe(
        step,
      );
    }
  });
});

describe("/configuracao: o tour da demonstração", () => {
  beforeEach(() => {
    mocks.requireAdmin.mockResolvedValue({ ...ADMIN, profileCompleted: true });
    mocks.isSetupComplete.mockResolvedValue(true);
    mocks.getTourState.mockResolvedValue({ demo: true, pending: true });
    mocks.loadSetupSnapshot.mockResolvedValue(readySnapshot());
    mocks.loadInactiveCatalog.mockResolvedValue({
      sectors: [],
      shifts: [],
      items: [],
      destinations: [],
    });
  });

  it("com a demonstração ligada e o tour por fazer, a tela abre em modo tour com os dados e os desativados", async () => {
    const snapshot = readySnapshot();
    const inactive = {
      sectors: [],
      shifts: [],
      items: [],
      destinations: [{ id: "d9", name: "Antigo" }],
    };
    mocks.loadSetupSnapshot.mockResolvedValue(snapshot);
    mocks.loadInactiveCatalog.mockResolvedValue(inactive);

    const screen = await renderContent({});

    expect(screen.type).toBe(mocks.screen);
    expect(screen.props).toMatchObject({
      mode: "tour",
      snapshot,
      inactive,
      profilePending: false,
      user: { name: "Ana Teste", email: "ana@example.test" },
    });
  });

  it("o portão continua aceitando a configuração concluída e o perfil por completar (o tour não cria laço)", async () => {
    await renderContent({});

    expect(mocks.requireAdmin).toHaveBeenCalledWith({
      allowIncompleteProfile: true,
      allowIncompleteSetup: true,
    });
  });

  it("abre na primeira etapa, ou na pedida; etapa desconhecida cai na primeira (nada é cobrado no tour)", async () => {
    expect((await renderContent({})).props.initialStep).toBe("setores");
    expect((await renderContent({ etapa: "destinos" })).props.initialStep).toBe(
      "destinos",
    );
    expect(
      (await renderContent({ etapa: ["convites", "setores"] })).props
        .initialStep,
    ).toBe("convites");
    expect((await renderContent({ etapa: "nada" })).props.initialStep).toBe(
      "setores",
    );
  });

  it("sem a demonstração ligada, o administrador volta ao painel como sempre", async () => {
    mocks.getTourState.mockResolvedValue({ demo: false, pending: false });

    await expect(renderContent({})).rejects.toThrow("NEXT_REDIRECT /admin");

    expect(mocks.loadSetupSnapshot).not.toHaveBeenCalled();
    expect(mocks.loadInactiveCatalog).not.toHaveBeenCalled();
  });

  it("na demonstração, mas com o tour já feito (ou pulado) nesta sessão: vai ao Início, nunca ao painel (o refresh do cliente não pode vencer a navegação)", async () => {
    mocks.getTourState.mockResolvedValue({ demo: true, pending: false });

    await expect(renderContent({})).rejects.toThrow("NEXT_REDIRECT /");

    expect(mocks.loadSetupSnapshot).not.toHaveBeenCalled();
  });

  it("operador recebe 404 (o portão lança) e o tour nem é consultado", async () => {
    mocks.requireAdmin.mockImplementation(() => {
      throw new Error("NEXT_NOT_FOUND");
    });

    await expect(renderContent({})).rejects.toThrow("NEXT_NOT_FOUND");

    expect(mocks.getTourState).not.toHaveBeenCalled();
    expect(mocks.loadSetupSnapshot).not.toHaveBeenCalled();
  });
});
