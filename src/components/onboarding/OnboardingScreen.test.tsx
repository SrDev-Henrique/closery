import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Component, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import {
  type AdminFailure,
  fail,
  INTERNAL_ERROR_MESSAGE,
  ok,
} from "@/features/admin/result";
import type { SetupSnapshot } from "@/features/onboarding/snapshot";
import {
  NO_DESTINATIONS_MESSAGE,
  NO_SECTORS_MESSAGE,
  noShiftsMessage,
  SETUP_STEP_LABELS,
  type SetupStep,
} from "@/features/onboarding/validation";

import {
  destinationOf,
  inviteOf,
  itemOf,
  readySnapshot,
  shiftOf,
  snapshotOf,
} from "../../../test/onboardingWorld";
import { OnboardingScreen } from "./OnboardingScreen";
import {
  cancelInviteTitle,
  completeDescription,
  REVIEW_CONFIRM_BUSY_LABEL,
  REVIEW_CONFIRM_LABEL,
  REVIEW_PENDING_TITLE,
  STEPS_SHEET_TITLE,
} from "./stepCopy";
import { stepAnnouncement } from "./stepperModel";

const mocks = vi.hoisted(() => ({
  refresh: vi.fn(),
  replace: vi.fn(),
  push: vi.fn(),
  signOut: vi.fn(),
  writeText: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
  actions: {
    createSectorAction: vi.fn(),
    updateSectorAction: vi.fn(),
    deleteSectorAction: vi.fn(),
    createShiftAction: vi.fn(),
    updateShiftAction: vi.fn(),
    deleteShiftAction: vi.fn(),
    copyShiftsAction: vi.fn(),
    createItemAction: vi.fn(),
    updateItemAction: vi.fn(),
    deleteItemAction: vi.fn(),
    copyItemsAction: vi.fn(),
    createDestinationAction: vi.fn(),
    updateDestinationAction: vi.fn(),
    deleteDestinationAction: vi.fn(),
    createInviteAction: vi.fn(),
    cancelInviteAction: vi.fn(),
    completeSetupAction: vi.fn(),
  },
}));

vi.mock("@/features/onboarding/actions", () => mocks.actions);
// A tela também importa as actions do tour da demonstração e as de Desativar do painel (abrem o banco ao importar):
// aqui o que importa é a Configuração de verdade, que nunca as chama (o tour tem o arquivo dele).
vi.mock("@/app/(app)/admin/setores/actions", () => ({
  setSectorActiveAction: vi.fn(),
}));
vi.mock("@/app/(app)/admin/turnos/actions", () => ({
  setShiftActiveAction: vi.fn(),
}));
vi.mock("@/app/(app)/admin/itens/actions", () => ({
  setItemActiveAction: vi.fn(),
}));
vi.mock("@/app/(app)/admin/destinos/actions", () => ({
  setDestinationActiveAction: vi.fn(),
}));
vi.mock("@/features/demo/actions", () => ({
  completeTourAction: vi.fn(),
  skipTourAction: vi.fn(),
}));
vi.mock("sonner", () => ({
  toast: { success: mocks.toastSuccess, error: mocks.toastError },
}));
vi.mock("@/lib/auth/client", () => ({
  authClient: { signOut: mocks.signOut },
}));
// Um roteador só (o do Next é estável); o `unstable_rethrow` é o de verdade (devolve o redirect ao Next).
vi.mock("next/navigation", async (importOriginal) => {
  const router = {
    refresh: mocks.refresh,
    replace: mocks.replace,
    push: mocks.push,
  };
  return {
    ...(await importOriginal<typeof import("next/navigation")>()),
    useRouter: () => router,
  };
});

const USER = {
  name: "Ana Teste",
  email: "ana@example.test",
  avatarSrc: "/avatar.png",
};

function tree(
  snapshot: SetupSnapshot,
  initialStep: SetupStep,
  profilePending = true,
) {
  return (
    <TooltipProvider>
      <OnboardingScreen
        snapshot={snapshot}
        initialStep={initialStep}
        user={USER}
        profilePending={profilePending}
      />
    </TooltipProvider>
  );
}

function renderScreen(
  snapshot: SetupSnapshot,
  initialStep: SetupStep,
  profilePending = true,
) {
  const view = render(tree(snapshot, initialStep, profilePending));
  return {
    ...view,
    // O que o `router.refresh()` faz de verdade: o mesmo componente recebe o snapshot novo.
    update: (next: SetupSnapshot) =>
      view.rerender(tree(next, initialStep, profilePending)),
  };
}

// O que o `redirect()` do Next lança.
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

const heading = () => screen.getByRole("heading", { level: 1 });
const stepperNav = () =>
  screen.getByRole("navigation", { name: "Etapas da configuração" });
const stepButton = (step: SetupStep, scope: HTMLElement = stepperNav()) =>
  within(scope).getByRole("button", {
    name: new RegExp(`^${SETUP_STEP_LABELS[step]},`),
  });

function footer() {
  const element = document.querySelector<HTMLElement>(
    '[data-slot="onboarding-footer"]',
  );
  if (!element) throw new Error("sem rodapé");
  return within(element);
}
const primary = (name: RegExp | string = /Continuar/) =>
  footer().getByRole("button", { name });
const back = () => footer().getByRole("button", { name: /Voltar/ });

function announcement() {
  const live = screen
    .getAllByRole("status")
    .find((node) => node.getAttribute("aria-live") === "polite");
  if (!live) throw new Error("sem região de anúncio");
  return live;
}

const DOCA = { id: "s1", name: "Doca" };
const PATIO = { id: "s2", name: "Pátio" };
const WITH_SECTOR = snapshotOf({ sectors: [DOCA] });

beforeEach(() => {
  vi.resetAllMocks();
  window.history.replaceState(null, "", "/");
  for (const action of Object.values(mocks.actions)) {
    action.mockResolvedValue(ok());
  }
  mocks.actions.createSectorAction.mockResolvedValue(ok({ id: "s1" }));
  mocks.actions.createInviteAction.mockResolvedValue(
    ok({
      id: "i1",
      url: "https://closery.example.test/convite/token-de-teste",
    }),
  );
  mocks.actions.copyShiftsAction.mockResolvedValue(ok({ count: 1 }));
  mocks.actions.copyItemsAction.mockResolvedValue(ok({ count: 1 }));
  mocks.signOut.mockResolvedValue({ error: null });
  mocks.writeText.mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText: mocks.writeText },
  });
});

afterEach(() => {
  Reflect.deleteProperty(navigator, "clipboard");
});

describe("OnboardingScreen: o que a tela é", () => {
  it("o título da página é o da etapa atual, e o stepper marca a mesma etapa", () => {
    renderScreen(WITH_SECTOR, "setores");

    expect(heading()).toHaveTextContent(SETUP_STEP_LABELS.setores);
    expect(stepButton("setores")).toHaveAttribute("aria-current", "step");
    expect(stepButton("turnos")).not.toHaveAttribute("aria-current");
  });

  it("a etapa é anunciada ao leitor de tela numa região educada (aria-live=polite)", () => {
    renderScreen(WITH_SECTOR, "turnos");

    expect(announcement()).toHaveTextContent(stepAnnouncement("turnos"));
  });

  it("na carga nada é movido: o foco não vai ao título e a URL não é mexida", () => {
    renderScreen(readySnapshot(), "itens");

    expect(heading()).not.toHaveFocus();
    expect(window.location.search).toBe("");
  });

  it("a barra lateral traz quem está na tela e o Sair", () => {
    renderScreen(WITH_SECTOR, "setores");

    expect(screen.getByText(USER.name)).toBeInTheDocument();
    expect(screen.getByText(USER.email)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sair" })).toBeInTheDocument();
  });
});

describe("OnboardingScreen: navegação", () => {
  it("Continuar com tudo em ordem avança, anuncia a etapa nova, leva o foco ao título e põe a etapa na URL", async () => {
    renderScreen(WITH_SECTOR, "setores");

    await userEvent.click(primary());

    expect(heading()).toHaveTextContent(SETUP_STEP_LABELS.turnos);
    expect(announcement()).toHaveTextContent(stepAnnouncement("turnos"));
    expect(stepButton("turnos")).toHaveAttribute("aria-current", "step");
    await waitFor(() => expect(heading()).toHaveFocus());
    expect(window.location.search).toBe("?etapa=turnos");
  });

  it("a primeira etapa não tem Voltar; nas outras, Voltar leva à anterior", async () => {
    renderScreen(readySnapshot(), "setores");
    expect(
      footer().queryByRole("button", { name: /Voltar/ }),
    ).not.toBeInTheDocument();

    await userEvent.click(primary());
    expect(heading()).toHaveTextContent(SETUP_STEP_LABELS.turnos);

    await userEvent.click(back());
    expect(heading()).toHaveTextContent(SETUP_STEP_LABELS.setores);
    expect(window.location.search).toBe("?etapa=setores");
  });

  it("o stepper leva a qualquer etapa já alcançada; as que ainda não estão desativadas", async () => {
    renderScreen(readySnapshot(), "destinos");

    expect(stepButton("revisao")).toHaveAttribute("aria-disabled", "true");
    expect(stepButton("convites")).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(stepButton("revisao"));
    expect(heading()).toHaveTextContent(SETUP_STEP_LABELS.destinos);

    await userEvent.click(stepButton("setores"));
    expect(heading()).toHaveTextContent(SETUP_STEP_LABELS.setores);
    // Voltar para trás não faz perder o que já tinha alcançado.
    expect(stepButton("destinos")).not.toHaveAttribute("aria-disabled");
  });

  it("cada etapa mostra o que é dela (formulário de setor, turno, item, destino, revisão e convite)", async () => {
    renderScreen(readySnapshot(), "setores");

    expect(
      screen.getByRole("form", { name: "Novo setor" }),
    ).toBeInTheDocument();
    await userEvent.click(primary());
    expect(
      screen.getByRole("form", { name: "Novo turno em Doca" }),
    ).toBeInTheDocument();
    await userEvent.click(primary());
    expect(
      screen.getByRole("form", { name: "Novo item em Doca" }),
    ).toBeInTheDocument();
    await userEvent.click(primary());
    expect(
      screen.getByRole("form", { name: "Novo destino" }),
    ).toBeInTheDocument();
    await userEvent.click(primary());
    expect(
      screen.getByRole("group", { name: "Setor Doca" }),
    ).toBeInTheDocument();
    await userEvent.click(primary(REVIEW_CONFIRM_LABEL));
    expect(
      screen.getByRole("form", { name: "Novo convite" }),
    ).toBeInTheDocument();
  });
});

describe("OnboardingScreen: Continuar travado por pendência", () => {
  it("Setores sem nenhum setor: não avança, mostra a mensagem no rodapé e marca a etapa no stepper", async () => {
    renderScreen(snapshotOf(), "setores");

    await userEvent.click(primary());

    expect(heading()).toHaveTextContent(SETUP_STEP_LABELS.setores);
    expect(footer().getByRole("alert")).toHaveTextContent(NO_SECTORS_MESSAGE);
    expect(stepButton("setores")).toHaveAccessibleName(/pendência/i);
    expect(window.location.search).toBe("");
  });

  it("resolvida a pendência, o mesmo botão avança e a mensagem some", async () => {
    const view = renderScreen(snapshotOf(), "setores");
    await userEvent.click(primary());
    expect(footer().getByRole("alert")).toBeInTheDocument();

    view.update(WITH_SECTOR);
    await userEvent.click(primary());

    expect(heading()).toHaveTextContent(SETUP_STEP_LABELS.turnos);
    expect(footer().queryByRole("alert")).not.toBeInTheDocument();
  });

  it("a mensagem do rodapé some ao mudar de etapa e não volta ao retornar (o stepper segue marcando a pendência)", async () => {
    renderScreen(WITH_SECTOR, "turnos");
    await userEvent.click(primary());
    expect(footer().getByRole("alert")).toBeInTheDocument();

    await userEvent.click(stepButton("setores"));
    expect(footer().queryByRole("alert")).not.toBeInTheDocument();

    await userEvent.click(stepButton("turnos"));
    expect(footer().queryByRole("alert")).not.toBeInTheDocument();
    expect(stepButton("turnos")).toHaveAccessibleName(/pendência/i);
  });

  it("Turnos com um setor sem turnos: não avança e deixa a aba desse setor selecionada", async () => {
    const world = snapshotOf({
      sectors: [DOCA, PATIO],
      shifts: [shiftOf("s1")],
    });
    renderScreen(world, "turnos");
    // O que ainda falta já abre selecionado (Pátio); a pessoa vai olhar o outro setor.
    await userEvent.click(screen.getByRole("tab", { name: /Doca/ }));
    expect(screen.getByRole("tab", { name: /Doca/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );

    await userEvent.click(primary());

    expect(heading()).toHaveTextContent(SETUP_STEP_LABELS.turnos);
    expect(footer().getByRole("alert")).toHaveTextContent(
      noShiftsMessage(["Pátio"]),
    );
    expect(screen.getByRole("tab", { name: /Pátio/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  it("Turnos abre já na aba do setor onde falta fazer", () => {
    const world = snapshotOf({
      sectors: [DOCA, PATIO],
      shifts: [shiftOf("s1")],
    });
    renderScreen(world, "turnos");

    expect(screen.getByRole("tab", { name: /Pátio/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  it("Destinos sem nenhum destino: não avança e diz o que falta", async () => {
    renderScreen(snapshotOf({ sectors: [DOCA] }), "destinos");

    await userEvent.click(primary());

    expect(heading()).toHaveTextContent(SETUP_STEP_LABELS.destinos);
    expect(footer().getByRole("alert")).toHaveTextContent(
      NO_DESTINATIONS_MESSAGE,
    );
  });

  it("tudo gravado até o fim: cada etapa da operação deixa seguir (itens com setor completo)", async () => {
    renderScreen(readySnapshot(), "itens");

    await userEvent.click(primary());

    expect(heading()).toHaveTextContent(SETUP_STEP_LABELS.destinos);
  });
});

describe("OnboardingScreen: Revisão", () => {
  const WITH_PENDINGS = snapshotOf({
    sectors: [DOCA],
    shifts: [shiftOf("s1")],
  });

  it("ao chegar com pendências, lista cada uma com o botão que leva à etapa e marca as etapas no stepper", () => {
    renderScreen(WITH_PENDINGS, "revisao");

    const block = screen.getByRole("alert");
    expect(block).toHaveTextContent(REVIEW_PENDING_TITLE);
    expect(
      within(block).getByRole("button", { name: "Ir para Itens" }),
    ).toBeInTheDocument();
    expect(
      within(block).getByRole("button", { name: "Ir para Destinos" }),
    ).toBeInTheDocument();
    expect(stepButton("itens")).toHaveAccessibleName(/pendência/i);
    expect(stepButton("destinos")).toHaveAccessibleName(/pendência/i);
    expect(stepButton("turnos")).not.toHaveAccessibleName(/pendência/i);
  });

  it("'Confirmar e continuar' com pendência não sai da Revisão nem mostra aviso nenhum", async () => {
    renderScreen(WITH_PENDINGS, "revisao");

    await userEvent.click(primary(REVIEW_CONFIRM_LABEL));

    expect(heading()).toHaveTextContent(SETUP_STEP_LABELS.revisao);
    expect(mocks.toastSuccess).not.toHaveBeenCalled();
  });

  it("'Ir para Itens' leva à etapa, já na aba do setor que falta", async () => {
    renderScreen(WITH_PENDINGS, "revisao");

    await userEvent.click(
      screen.getByRole("button", { name: "Ir para Itens" }),
    );

    expect(heading()).toHaveTextContent(SETUP_STEP_LABELS.itens);
    expect(screen.getByRole("tab", { name: /Doca/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  it("sem pendência, 'Confirmar e continuar' revalida e leva a Convites, sem chamar nenhuma ação (já está tudo gravado) nem prometer um 'salvo'", async () => {
    renderScreen(readySnapshot(), "revisao");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    await userEvent.click(primary(REVIEW_CONFIRM_LABEL));

    expect(heading()).toHaveTextContent(SETUP_STEP_LABELS.convites);
    expect(mocks.toastSuccess).not.toHaveBeenCalled();
    for (const action of Object.values(mocks.actions)) {
      expect(action).not.toHaveBeenCalled();
    }
  });

  it("o botão da Revisão diz 'continuar', não 'salvar': só o Concluir libera o app", () => {
    renderScreen(readySnapshot(), "revisao");

    expect(primary(REVIEW_CONFIRM_LABEL)).toBeInTheDocument();
    expect(REVIEW_CONFIRM_LABEL).not.toMatch(/salv/i);
    expect(REVIEW_CONFIRM_BUSY_LABEL).not.toMatch(/salv/i);
  });

  it("na fila, o botão da Revisão mostra o rótulo de ocupado (e não 'Salvando…')", async () => {
    let finishRefresh: () => void = () => {};
    mocks.refresh.mockReturnValue(
      new Promise<void>((resolve) => {
        finishRefresh = resolve;
      }),
    );
    renderScreen(readySnapshot(), "revisao");
    await userEvent.click(
      screen.getByRole("button", { name: "Excluir Almoxarifado" }),
    );
    await userEvent.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", {
        name: "Excluir",
      }),
    );
    await waitFor(() => expect(mocks.refresh).toHaveBeenCalledTimes(1));

    await userEvent.click(primary(REVIEW_CONFIRM_LABEL));

    expect(primary(REVIEW_CONFIRM_BUSY_LABEL)).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    await act(async () => finishRefresh());
  });

  it("em Convites o botão principal passa a ser 'Concluir'", async () => {
    renderScreen(readySnapshot(), "convites");

    expect(primary(/Concluir/)).toBeInTheDocument();
    expect(
      footer().queryByRole("button", { name: /Continuar/ }),
    ).not.toBeInTheDocument();
  });
});

describe("OnboardingScreen: Continuar enquanto uma ação ainda grava", () => {
  async function addSectorWhileRefreshing(initial: SetupSnapshot) {
    let finishRefresh: () => void = () => {};
    mocks.refresh.mockReturnValue(
      new Promise<void>((resolve) => {
        finishRefresh = resolve;
      }),
    );
    const view = renderScreen(initial, "setores");
    await userEvent.type(screen.getByLabelText("Nome do setor"), "Doca");
    await userEvent.click(screen.getByRole("button", { name: "Adicionar" }));
    await waitFor(() => expect(mocks.refresh).toHaveBeenCalledTimes(1));
    return { view, finishRefresh: () => act(async () => finishRefresh()) };
  }

  it("o clique espera os dados novos e só então valida: com a pendência resolvida, avança", async () => {
    const { view, finishRefresh } = await addSectorWhileRefreshing(
      snapshotOf(),
    );

    await userEvent.click(primary());
    // Esperando: nada de mensagem de 'falta setor' (os dados velhos ainda diriam isso) e a etapa é a mesma.
    expect(primary()).toHaveAttribute("aria-disabled", "true");
    expect(heading()).toHaveTextContent(SETUP_STEP_LABELS.setores);
    expect(footer().queryByRole("alert")).not.toBeInTheDocument();

    view.update(WITH_SECTOR);
    await finishRefresh();

    await waitFor(() =>
      expect(heading()).toHaveTextContent(SETUP_STEP_LABELS.turnos),
    );
    expect(primary()).not.toHaveAttribute("aria-disabled");
  });

  it("se mesmo com os dados novos ainda falta algo, mostra a pendência em vez de avançar", async () => {
    const { finishRefresh } = await addSectorWhileRefreshing(snapshotOf());

    await userEvent.click(primary());
    await finishRefresh();

    await waitFor(() =>
      expect(footer().getByRole("alert")).toHaveTextContent(NO_SECTORS_MESSAGE),
    );
    expect(heading()).toHaveTextContent(SETUP_STEP_LABELS.setores);
  });

  it("se a ação que o clique esperou falhou, a etapa não avança e o erro segue no formulário", async () => {
    let finish: (result: AdminFailure) => void = () => {};
    mocks.actions.createSectorAction.mockReturnValue(
      new Promise<AdminFailure>((resolve) => {
        finish = resolve;
      }),
    );
    // A etapa já passaria na validação: sem a regra, o clique na fila avançaria deixando o erro para trás.
    renderScreen(WITH_SECTOR, "setores");
    await userEvent.type(screen.getByLabelText("Nome do setor"), "Doca");
    await userEvent.click(screen.getByRole("button", { name: "Adicionar" }));
    await userEvent.click(primary());
    expect(primary()).toHaveAttribute("aria-disabled", "true");

    await act(async () =>
      finish(fail("NAME_TAKEN", "Já existe um setor com este nome.")),
    );

    expect(
      await screen.findByText("Já existe um setor com este nome."),
    ).toBeInTheDocument();
    await waitFor(() => expect(primary()).not.toHaveAttribute("aria-disabled"));
    expect(heading()).toHaveTextContent(SETUP_STEP_LABELS.setores);
    expect(window.location.search).toBe("");
    expect(screen.getByLabelText("Nome do setor")).toHaveValue("Doca");
  });

  it("uma falha de antes do clique não trava o clique seguinte: só vale a ação que ele esperou", async () => {
    mocks.actions.createSectorAction
      .mockResolvedValueOnce(
        fail("NAME_TAKEN", "Já existe um setor com este nome."),
      )
      .mockResolvedValueOnce(ok({ id: "s1" }));
    let finishRefresh: () => void = () => {};
    mocks.refresh.mockReturnValue(
      new Promise<void>((resolve) => {
        finishRefresh = resolve;
      }),
    );
    const view = renderScreen(snapshotOf(), "setores");
    const name = screen.getByLabelText("Nome do setor");
    await userEvent.type(name, "Doca");
    await userEvent.click(screen.getByRole("button", { name: "Adicionar" }));
    expect(
      await screen.findByText("Já existe um setor com este nome."),
    ).toBeInTheDocument();
    await userEvent.clear(name);
    await userEvent.type(name, "Pátio");
    await userEvent.click(screen.getByRole("button", { name: "Adicionar" }));
    await waitFor(() => expect(mocks.refresh).toHaveBeenCalledTimes(1));

    await userEvent.click(primary());
    view.update(WITH_SECTOR);
    await act(async () => finishRefresh());

    await waitFor(() =>
      expect(heading()).toHaveTextContent(SETUP_STEP_LABELS.turnos),
    );
  });

  it("cliques repetidos enquanto espera valem um só", async () => {
    const { view, finishRefresh } = await addSectorWhileRefreshing(
      snapshotOf(),
    );

    await userEvent.click(primary());
    await userEvent.click(primary());
    await userEvent.click(primary());
    view.update(readySnapshot());
    await finishRefresh();

    await waitFor(() =>
      expect(heading()).toHaveTextContent(SETUP_STEP_LABELS.turnos),
    );
  });
});

describe("OnboardingScreen: excluir", () => {
  const dialog = () => screen.findByRole("alertdialog");

  it("Excluir abre a confirmação; confirmar chama a ação com o id, avisa e pede os dados de novo", async () => {
    renderScreen(readySnapshot(), "revisao");

    await userEvent.click(screen.getByRole("button", { name: "Excluir Doca" }));
    const confirm = await dialog();
    expect(confirm).toHaveAccessibleName(/Doca/);
    await userEvent.click(
      within(confirm).getByRole("button", { name: "Excluir setor" }),
    );

    await waitFor(() =>
      expect(mocks.actions.deleteSectorAction).toHaveBeenCalledWith({
        id: "s1",
      }),
    );
    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument(),
    );
    expect(mocks.toastSuccess).toHaveBeenCalledTimes(1);
    expect(mocks.refresh).toHaveBeenCalledTimes(1);
  });

  it("Voltar na confirmação fecha sem excluir", async () => {
    renderScreen(readySnapshot(), "revisao");

    await userEvent.click(screen.getByRole("button", { name: "Excluir Doca" }));
    await userEvent.click(
      within(await dialog()).getByRole("button", { name: "Voltar" }),
    );

    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument(),
    );
    expect(mocks.actions.deleteSectorAction).not.toHaveBeenCalled();
    expect(mocks.refresh).not.toHaveBeenCalled();
  });

  it("recusa do servidor fica dentro do modal (que não fecha) e nada é recarregado", async () => {
    mocks.actions.deleteSectorAction.mockResolvedValue(
      fail("SETUP_COMPLETED", "A configuração já foi concluída."),
    );
    renderScreen(readySnapshot(), "revisao");

    await userEvent.click(screen.getByRole("button", { name: "Excluir Doca" }));
    const confirm = await dialog();
    await userEvent.click(
      within(confirm).getByRole("button", { name: "Excluir setor" }),
    );

    expect(await within(confirm).findByRole("alert")).toHaveTextContent(
      "A configuração já foi concluída.",
    );
    expect(confirm).toBeInTheDocument();
    expect(mocks.toastError).not.toHaveBeenCalled();
    expect(mocks.refresh).not.toHaveBeenCalled();
  });

  it.each([
    ["turno", "Excluir Turno 1", "deleteShiftAction", "s1-turno-1"],
    ["item", "Excluir Redes danificadas", "deleteItemAction", "s1-item-1"],
    ["destino", "Excluir Almoxarifado", "deleteDestinationAction", "d1"],
  ] as const)("excluir %s chama a ação certa com o id dele", async (_kind, label, action, id) => {
    renderScreen(readySnapshot(), "revisao");

    await userEvent.click(screen.getByRole("button", { name: label }));
    await userEvent.click(
      within(await dialog()).getByRole("button", { name: "Excluir" }),
    );

    await waitFor(() =>
      expect(mocks.actions[action]).toHaveBeenCalledWith({ id }),
    );
  });
});

describe("OnboardingScreen: o foco depois de excluir", () => {
  // O botão que abriu o modal some junto com a linha: sem tratamento, o foco cairia no body.
  async function remove(opener: string, confirm: string) {
    await userEvent.click(screen.getByRole("button", { name: opener }));
    const dialog = await screen.findByRole("alertdialog");
    await userEvent.click(
      within(dialog).getByRole("button", { name: confirm }),
    );
  }

  const WITH_TWO = snapshotOf({ sectors: [DOCA, PATIO] });

  it("Setores: depois de excluir, o foco vai ao campo 'Nome do setor'", async () => {
    const view = renderScreen(WITH_TWO, "setores");

    await remove("Excluir Pátio", "Excluir setor");
    view.update(WITH_SECTOR);

    await waitFor(() =>
      expect(screen.getByLabelText("Nome do setor")).toHaveFocus(),
    );
    expect(
      screen.queryByRole("button", { name: "Excluir Pátio" }),
    ).not.toBeInTheDocument();
  });

  it("Turnos: depois de excluir, o foco vai ao campo 'Nome do turno'", async () => {
    const view = renderScreen(readySnapshot(), "turnos");
    const afterDelete = snapshotOf({
      sectors: [DOCA],
      shifts: [shiftOf("s1")],
      items: [itemOf("s1")],
      destinations: [destinationOf()],
    });

    await remove("Excluir Turno 2", "Excluir");
    view.update(afterDelete);

    await waitFor(() =>
      expect(screen.getByLabelText("Nome do turno")).toHaveFocus(),
    );
  });

  it("Itens: depois de excluir, o foco vai ao campo 'Nome do item'", async () => {
    const view = renderScreen(readySnapshot(), "itens");
    const afterDelete = snapshotOf({
      sectors: [DOCA],
      shifts: [shiftOf("s1")],
      destinations: [destinationOf()],
    });

    await remove("Excluir Redes danificadas", "Excluir");
    view.update(afterDelete);

    await waitFor(() =>
      expect(screen.getByLabelText("Nome do item")).toHaveFocus(),
    );
  });

  it("Destinos: depois de excluir, o foco vai ao campo 'Nome do destino'", async () => {
    const view = renderScreen(readySnapshot(), "destinos");
    const afterDelete = snapshotOf({
      sectors: [DOCA],
      shifts: [shiftOf("s1")],
      items: [itemOf("s1")],
    });

    await remove("Excluir Almoxarifado", "Excluir");
    view.update(afterDelete);

    await waitFor(() =>
      expect(screen.getByLabelText("Nome do destino")).toHaveFocus(),
    );
  });

  it("Convites: depois de cancelar um convite, o foco vai ao campo 'Nome'", async () => {
    const view = renderScreen(
      readySnapshot({ invites: [inviteOf()] }),
      "convites",
    );

    await remove("Cancelar o convite de Ana Teste", "Cancelar convite");
    view.update(readySnapshot());

    await waitFor(() => expect(screen.getByLabelText("Nome")).toHaveFocus());
  });

  it("Revisão (sem formulário): depois de excluir, o foco vai ao título da etapa", async () => {
    const view = renderScreen(readySnapshot(), "revisao");

    await remove("Excluir Almoxarifado", "Excluir");
    view.update(
      snapshotOf({
        sectors: [DOCA],
        shifts: [shiftOf("s1")],
        items: [itemOf("s1")],
      }),
    );

    await waitFor(() => expect(heading()).toHaveFocus());
  });

  it("'Voltar' no modal não move o foco para o campo: ele volta ao botão que abriu o modal", async () => {
    renderScreen(WITH_TWO, "setores");
    const opener = screen.getByRole("button", { name: "Excluir Pátio" });

    await userEvent.click(opener);
    await userEvent.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", {
        name: "Voltar",
      }),
    );

    await waitFor(() => expect(opener).toHaveFocus());
    expect(screen.getByLabelText("Nome do setor")).not.toHaveFocus();
  });

  it("a recusa do servidor não conta como exclusão: o modal fica e, ao dar 'Voltar', o foco volta ao botão", async () => {
    mocks.actions.deleteSectorAction.mockResolvedValue(
      fail("SETUP_COMPLETED", "A configuração já foi concluída."),
    );
    renderScreen(WITH_TWO, "setores");
    const opener = screen.getByRole("button", { name: "Excluir Pátio" });

    await remove("Excluir Pátio", "Excluir setor");
    const dialog = await screen.findByRole("alertdialog");
    expect(await within(dialog).findByRole("alert")).toBeInTheDocument();
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Voltar" }),
    );

    await waitFor(() => expect(opener).toHaveFocus());
  });
});

describe("OnboardingScreen: editar", () => {
  it("Editar abre o modal com o registro, salvar chama a ação, fecha e pede os dados de novo", async () => {
    renderScreen(readySnapshot(), "revisao");

    await userEvent.click(
      screen.getByRole("button", { name: "Editar Almoxarifado" }),
    );
    const dialog = await screen.findByRole("dialog");
    const input = within(dialog).getByLabelText("Nome do destino");
    expect(input).toHaveValue("Almoxarifado");
    await userEvent.clear(input);
    await userEvent.type(input, "Oficina");
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Salvar alterações" }),
    );

    await waitFor(() =>
      expect(mocks.actions.updateDestinationAction).toHaveBeenCalledWith({
        id: "d1",
        name: "Oficina",
      }),
    );
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(mocks.refresh).toHaveBeenCalledTimes(1);
  });

  it("Esc fecha o modal sem salvar", async () => {
    renderScreen(readySnapshot(), "revisao");

    await userEvent.click(
      screen.getByRole("button", { name: "Editar Almoxarifado" }),
    );
    await screen.findByRole("dialog");
    await userEvent.keyboard("{Escape}");

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(mocks.actions.updateDestinationAction).not.toHaveBeenCalled();
  });
});

describe("OnboardingScreen: Convites", () => {
  it("o link do convite criado fica na tela ao sair e voltar da etapa", async () => {
    const view = renderScreen(readySnapshot(), "convites");
    await userEvent.type(screen.getByLabelText("Nome"), "Ana Teste");
    await userEvent.click(
      screen.getByRole("button", { name: "Criar convite" }),
    );
    await waitFor(() =>
      expect(mocks.actions.createInviteAction).toHaveBeenCalledWith({
        inviteeLabel: "Ana Teste",
        role: "operator",
        sectorId: "s1",
      }),
    );

    // O servidor devolve o convite na lista; o link, que ele não guarda, vem do que a tela guardou.
    view.update(readySnapshot({ invites: [inviteOf()] }));
    const link = "https://closery.example.test/convite/token-de-teste";
    expect(await screen.findByText(link)).toBeInTheDocument();

    await userEvent.click(back());
    await userEvent.click(primary(REVIEW_CONFIRM_LABEL));

    expect(await screen.findByText(link)).toBeInTheDocument();
  });

  it("Cancelar o convite abre a confirmação com o nome; confirmar chama a ação com o id", async () => {
    renderScreen(readySnapshot({ invites: [inviteOf()] }), "convites");

    await userEvent.click(
      screen.getByRole("button", { name: "Cancelar o convite de Ana Teste" }),
    );
    const confirm = await screen.findByRole("alertdialog", {
      name: cancelInviteTitle("Ana Teste"),
    });
    await userEvent.click(
      within(confirm).getByRole("button", { name: "Cancelar convite" }),
    );

    await waitFor(() =>
      expect(mocks.actions.cancelInviteAction).toHaveBeenCalledWith({
        id: "i1",
      }),
    );
    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument(),
    );
    expect(mocks.refresh).toHaveBeenCalled();
  });
});

describe("OnboardingScreen: Concluir", () => {
  const opened = async (snapshot = readySnapshot(), profilePending = true) => {
    const view = renderScreen(snapshot, "convites", profilePending);
    await userEvent.click(primary(/Concluir/));
    const dialog = await screen.findByRole("alertdialog", {
      name: /Concluir a configuração/,
    });
    return { view, dialog };
  };

  it("pede confirmação antes de qualquer coisa: abrir o modal não chama o servidor", async () => {
    const { dialog } = await opened();

    expect(dialog).toBeInTheDocument();
    expect(mocks.actions.completeSetupAction).not.toHaveBeenCalled();
  });

  it.each([
    ["sem convites e com o perfil por fazer", 0, true],
    ["sem convites e com o perfil já feito", 0, false],
    ["com dois convites e com o perfil por fazer", 2, true],
  ] as const)("o texto do modal acompanha a situação: %s", async (_situation, count, profilePending) => {
    const invites = Array.from({ length: count }, (_, index) =>
      inviteOf({ id: `i${index + 1}`, inviteeLabel: `Convidado ${index + 1}` }),
    );

    const { dialog } = await opened(readySnapshot({ invites }), profilePending);

    // Os convites vieram do servidor (sem o link na tela): nenhum teve o link copiado.
    expect(dialog).toHaveAccessibleDescription(
      completeDescription(count, profilePending, count),
    );
  });

  it("avisa dos convites cujo link não foi copiado e deixa de avisar depois de copiar", async () => {
    const view = renderScreen(readySnapshot(), "convites");
    await userEvent.type(screen.getByLabelText("Nome"), "Ana Teste");
    await userEvent.click(
      screen.getByRole("button", { name: "Criar convite" }),
    );
    view.update(readySnapshot({ invites: [inviteOf()] }));
    await screen.findByRole("button", { name: "Copiar o link de Ana Teste" });

    await userEvent.click(primary(/Concluir/));
    let dialog = await screen.findByRole("alertdialog", {
      name: /Concluir a configuração/,
    });
    expect(dialog).toHaveAccessibleDescription(completeDescription(1, true, 1));
    expect(dialog).toHaveAccessibleDescription(
      /1 convite ainda não teve o link copiado/,
    );
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Voltar" }),
    );
    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument(),
    );

    await userEvent.click(
      screen.getByRole("button", { name: "Copiar o link de Ana Teste" }),
    );
    await waitFor(() => expect(mocks.writeText).toHaveBeenCalled());
    await userEvent.click(primary(/Concluir/));
    dialog = await screen.findByRole("alertdialog", {
      name: /Concluir a configuração/,
    });

    await waitFor(() =>
      expect(dialog).toHaveAccessibleDescription(
        completeDescription(1, true, 0),
      ),
    );
    expect(dialog).not.toHaveAccessibleDescription(/link copiado/);
  });

  it("sem nenhum convite não há o que avisar", async () => {
    const { dialog } = await opened(readySnapshot(), false);

    expect(dialog).not.toHaveAccessibleDescription(/copiado/);
  });

  it("Voltar no modal cancela sem chamar o servidor", async () => {
    const { dialog } = await opened();

    await userEvent.click(
      within(dialog).getByRole("button", { name: "Voltar" }),
    );

    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument(),
    );
    expect(mocks.actions.completeSetupAction).not.toHaveBeenCalled();
  });

  it("confirmar chama 'concluir' uma vez; se o servidor responder ok sem redirecionar, vai ao Início", async () => {
    const { dialog } = await opened();

    await userEvent.click(
      within(dialog).getByRole("button", { name: "Concluir" }),
    );

    await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith("/"));
    expect(mocks.actions.completeSetupAction).toHaveBeenCalledTimes(1);
    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument(),
    );
  });

  it("o servidor recusa (falta algo no banco): a mensagem aparece no modal, que fica aberto, e ninguém é redirecionado", async () => {
    mocks.actions.completeSetupAction.mockResolvedValue(
      fail("SETUP_INCOMPLETE", NO_DESTINATIONS_MESSAGE),
    );
    const { dialog } = await opened();

    await userEvent.click(
      within(dialog).getByRole("button", { name: "Concluir" }),
    );

    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      NO_DESTINATIONS_MESSAGE,
    );
    expect(dialog).toBeInTheDocument();
    expect(mocks.replace).not.toHaveBeenCalled();
    expect(
      within(dialog).getByRole("button", { name: "Concluir" }),
    ).toBeEnabled();
  });

  it("falha inesperada vira a mensagem geral no modal, sem vazar o texto do erro", async () => {
    mocks.actions.completeSetupAction.mockRejectedValue(new Error("boom"));
    const { dialog } = await opened();

    await userEvent.click(
      within(dialog).getByRole("button", { name: "Concluir" }),
    );

    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      INTERNAL_ERROR_MESSAGE,
    );
    expect(screen.queryByText("boom")).not.toBeInTheDocument();
    expect(mocks.replace).not.toHaveBeenCalled();
  });

  it("o redirect do servidor segue para o limite do Next: nada de mensagem de erro no modal", async () => {
    const reported = vi.fn();
    // O React registra no console o erro que o limite pegou; aqui ele é esperado.
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    try {
      mocks.actions.completeSetupAction.mockRejectedValue(redirectError());
      render(
        <CatchRedirect onCatch={reported}>
          {tree(readySnapshot(), "convites")}
        </CatchRedirect>,
      );
      await userEvent.click(primary(/Concluir/));
      const dialog = await screen.findByRole("alertdialog");

      await userEvent.click(
        within(dialog).getByRole("button", { name: "Concluir" }),
      );

      await waitFor(() => expect(reported).toHaveBeenCalledTimes(1));
      expect(reported.mock.calls[0]?.[0]).toMatchObject({
        digest: "NEXT_REDIRECT;replace;/;307;",
      });
      expect(screen.queryByText(INTERNAL_ERROR_MESSAGE)).toBeNull();
      expect(mocks.replace).not.toHaveBeenCalled();
    } finally {
      consoleError.mockRestore();
    }
  });
});

describe("OnboardingScreen: etapas no celular (folha)", () => {
  const openSheet = async () => {
    await userEvent.click(
      screen.getByRole("button", { name: "Ver etapas da configuração" }),
    );
    return screen.findByRole("dialog", { name: STEPS_SHEET_TITLE });
  };

  it("o resumo abre a folha com o mesmo stepper; escolher uma etapa alcançada fecha a folha e vai até ela", async () => {
    renderScreen(readySnapshot(), "destinos");

    const sheet = await openSheet();
    await userEvent.click(stepButton("turnos", sheet));

    expect(heading()).toHaveTextContent(SETUP_STEP_LABELS.turnos);
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
  });

  it("a folha traz quem está na tela e um Sair que funciona (no celular a barra lateral some)", async () => {
    renderScreen(readySnapshot(), "destinos");

    const sheet = await openSheet();
    const signOut = within(sheet).getByRole("button", { name: "Sair" });
    expect(within(sheet).getByText(USER.name)).toBeInTheDocument();
    expect(within(sheet).getByText(USER.email)).toBeInTheDocument();
    await userEvent.click(signOut);

    await waitFor(() => expect(mocks.signOut).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(mocks.push).toHaveBeenCalledWith("/entrar"));
  });

  it("o cartão da folha só existe no celular: do desktop em diante o da barra lateral é o único", async () => {
    renderScreen(readySnapshot(), "destinos");

    const sheet = await openSheet();
    const card = within(sheet)
      .getByRole("button", { name: "Sair" })
      .closest("[data-slot='setup-user-card']");

    expect(card?.parentElement).toHaveClass("md:hidden");
  });

  it("Fechar etapas fecha a folha sem trocar de etapa", async () => {
    renderScreen(readySnapshot(), "destinos");

    const sheet = await openSheet();
    await userEvent.click(
      within(sheet).getByRole("button", { name: "Fechar etapas" }),
    );

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(heading()).toHaveTextContent(SETUP_STEP_LABELS.destinos);
  });

  it("a etapa desativada na folha não leva a lugar nenhum", async () => {
    renderScreen(readySnapshot(), "turnos");

    const sheet = await openSheet();
    await userEvent.click(stepButton("convites", sheet));

    // A folha continua aberta e a etapa atual é a mesma (o que está atrás dela fica escondido do leitor de tela).
    expect(sheet).toBeInTheDocument();
    expect(stepButton("turnos", sheet)).toHaveAttribute("aria-current", "step");
  });
});

describe("OnboardingScreen: dados de itens e destinos usados só para a pendência", () => {
  it("setor com item mas sem turno: Itens passa, Turnos não", async () => {
    const world = snapshotOf({
      sectors: [DOCA],
      items: [itemOf("s1")],
      destinations: [destinationOf()],
    });
    renderScreen(world, "itens");

    await userEvent.click(primary());
    expect(heading()).toHaveTextContent(SETUP_STEP_LABELS.destinos);

    await userEvent.click(stepButton("turnos"));
    await userEvent.click(primary());
    expect(footer().getByRole("alert")).toHaveTextContent(
      noShiftsMessage(["Doca"]),
    );
  });
});
