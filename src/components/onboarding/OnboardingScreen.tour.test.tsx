import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import { fail, INTERNAL_ERROR_MESSAGE, ok } from "@/features/admin/result";
import type { SetupSnapshot } from "@/features/onboarding/snapshot";
import {
  EMPTY_INACTIVE_CATALOG,
  type InactiveCatalog,
} from "@/features/onboarding/tourInactive";
import {
  SETUP_STEP_LABELS,
  type SetupStep,
} from "@/features/onboarding/validation";

import {
  destinationOf,
  itemOf,
  readySnapshot,
  shiftOf,
  snapshotOf,
} from "../../../test/onboardingWorld";
import { OnboardingScreen } from "./OnboardingScreen";
import { TOUR_COMPLETE_LABEL, TOUR_SKIP_LABEL } from "./tourCopy";

// O modo `tour` da tela: a Configuração aberta na demonstração, com a operação já concluída. A Configuração de
// verdade (sem `mode`) tem o arquivo dela, `OnboardingScreen.test.tsx`; aqui só o que o tour muda.

const mocks = vi.hoisted(() => ({
  refresh: vi.fn(),
  replace: vi.fn(),
  push: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
  setup: {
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
  admin: {
    setSectorActiveAction: vi.fn(),
    setShiftActiveAction: vi.fn(),
    setItemActiveAction: vi.fn(),
    setDestinationActiveAction: vi.fn(),
  },
  tour: {
    completeTourAction: vi.fn(),
    skipTourAction: vi.fn(),
  },
}));

vi.mock("@/features/onboarding/actions", () => mocks.setup);
vi.mock("@/app/(app)/admin/setores/actions", () => ({
  setSectorActiveAction: mocks.admin.setSectorActiveAction,
}));
vi.mock("@/app/(app)/admin/turnos/actions", () => ({
  setShiftActiveAction: mocks.admin.setShiftActiveAction,
}));
vi.mock("@/app/(app)/admin/itens/actions", () => ({
  setItemActiveAction: mocks.admin.setItemActiveAction,
}));
vi.mock("@/app/(app)/admin/destinos/actions", () => ({
  setDestinationActiveAction: mocks.admin.setDestinationActiveAction,
}));
vi.mock("@/features/demo/actions", () => mocks.tour);
vi.mock("sonner", () => ({
  toast: { success: mocks.toastSuccess, error: mocks.toastError },
}));
vi.mock("@/lib/auth/client", () => ({
  authClient: { signOut: vi.fn() },
}));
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

function renderTour(
  snapshot: SetupSnapshot,
  initialStep: SetupStep,
  inactive: InactiveCatalog = EMPTY_INACTIVE_CATALOG,
) {
  return render(
    <TooltipProvider>
      <OnboardingScreen
        mode="tour"
        snapshot={snapshot}
        inactive={inactive}
        initialStep={initialStep}
        user={USER}
        profilePending={false}
      />
    </TooltipProvider>,
  );
}

function renderSetup(snapshot: SetupSnapshot, initialStep: SetupStep) {
  return render(
    <TooltipProvider>
      <OnboardingScreen
        snapshot={snapshot}
        initialStep={initialStep}
        user={USER}
        profilePending
      />
    </TooltipProvider>,
  );
}

const heading = () => screen.getByRole("heading", { level: 1 });
const stepperNav = () =>
  screen.getByRole("navigation", { name: "Etapas da configuração" });
const stepButton = (step: SetupStep) =>
  within(stepperNav()).getByRole("button", {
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
const skip = () => screen.getByRole("button", { name: TOUR_SKIP_LABEL });
const dialog = () => screen.findByRole("alertdialog");

// Dois setores: Doca com turnos e itens, Pátio vazio (é onde a Configuração de verdade oferece copiar).
const TWO_SECTORS = snapshotOf({
  sectors: [
    { id: "s1", name: "Doca" },
    { id: "s2", name: "Pátio" },
  ],
  shifts: [shiftOf("s1")],
  items: [itemOf("s1")],
  destinations: [destinationOf()],
});

beforeEach(() => {
  vi.resetAllMocks();
  window.history.replaceState(null, "", "/");
  for (const action of Object.values(mocks.setup)) {
    action.mockResolvedValue(ok());
  }
  for (const action of Object.values(mocks.admin)) {
    action.mockResolvedValue(ok());
  }
  mocks.tour.completeTourAction.mockResolvedValue(ok({ destination: "/" }));
  mocks.tour.skipTourAction.mockResolvedValue(ok({ destination: "/" }));
});

describe("OnboardingScreen no tour: navegação livre", () => {
  it("avança sem validar: mesmo sem nada cadastrado, Continuar vai à etapa seguinte", async () => {
    renderTour(snapshotOf(), "setores");

    await userEvent.click(primary());

    expect(heading()).toHaveTextContent(SETUP_STEP_LABELS.turnos);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("todas as etapas estão ao alcance do stepper desde o início, e Voltar volta", async () => {
    renderTour(readySnapshot(), "setores");

    expect(stepButton("convites")).not.toHaveAttribute("aria-disabled");
    await userEvent.click(stepButton("destinos"));
    expect(heading()).toHaveTextContent(SETUP_STEP_LABELS.destinos);

    await userEvent.click(footer().getByRole("button", { name: /Voltar/ }));
    expect(heading()).toHaveTextContent(SETUP_STEP_LABELS.itens);
  });

  it("a Revisão segue em frente com o mesmo Continuar (nada de 'Confirmar e continuar')", async () => {
    renderTour(readySnapshot(), "revisao");

    await userEvent.click(primary(/^Continuar/));

    expect(heading()).toHaveTextContent(SETUP_STEP_LABELS.convites);
  });
});

describe("OnboardingScreen no tour: Desativar no lugar de Excluir", () => {
  it("as linhas oferecem Desativar, nunca Excluir", () => {
    renderTour(readySnapshot(), "revisao");

    expect(
      screen.getByRole("button", { name: "Desativar Doca" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /^Excluir/ }),
    ).not.toBeInTheDocument();
  });

  it("Desativar abre a confirmação; confirmar chama a action do painel com active=false, avisa e pede os dados de novo", async () => {
    renderTour(readySnapshot(), "revisao");

    await userEvent.click(
      screen.getByRole("button", { name: "Desativar Doca" }),
    );
    const confirm = await dialog();
    expect(confirm).toHaveAccessibleName(/Desativar Doca/);
    await userEvent.click(
      within(confirm).getByRole("button", { name: "Desativar setor" }),
    );

    await waitFor(() =>
      expect(mocks.admin.setSectorActiveAction).toHaveBeenCalledWith({
        id: "s1",
        active: false,
      }),
    );
    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument(),
    );
    expect(mocks.toastSuccess).toHaveBeenCalledTimes(1);
    expect(mocks.refresh).toHaveBeenCalledTimes(1);
    expect(mocks.setup.deleteSectorAction).not.toHaveBeenCalled();
  });

  it.each([
    ["turno", "Desativar Turno 1", "setShiftActiveAction", "s1-turno-1"],
    ["item", "Desativar Redes danificadas", "setItemActiveAction", "s1-item-1"],
    ["destino", "Desativar Almoxarifado", "setDestinationActiveAction", "d1"],
  ] as const)("desativar %s chama a action certa com o id dele", async (_kind, label, action, id) => {
    renderTour(readySnapshot(), "revisao");

    await userEvent.click(screen.getByRole("button", { name: label }));
    await userEvent.click(
      within(await dialog()).getByRole("button", { name: "Desativar" }),
    );

    await waitFor(() =>
      expect(mocks.admin[action]).toHaveBeenCalledWith({ id, active: false }),
    );
    expect(mocks.setup.deleteShiftAction).not.toHaveBeenCalled();
    expect(mocks.setup.deleteItemAction).not.toHaveBeenCalled();
    expect(mocks.setup.deleteDestinationAction).not.toHaveBeenCalled();
  });

  it("recusa do servidor (setor com gente) fica dentro do modal, que não fecha, e nada é recarregado", async () => {
    mocks.admin.setSectorActiveAction.mockResolvedValue(
      fail("SECTOR_IN_USE", "Este setor tem pessoas ativas."),
    );
    renderTour(readySnapshot(), "revisao");

    await userEvent.click(
      screen.getByRole("button", { name: "Desativar Doca" }),
    );
    const confirm = await dialog();
    await userEvent.click(
      within(confirm).getByRole("button", { name: "Desativar setor" }),
    );

    expect(await within(confirm).findByRole("alert")).toHaveTextContent(
      "Este setor tem pessoas ativas.",
    );
    expect(mocks.toastError).not.toHaveBeenCalled();
    expect(mocks.refresh).not.toHaveBeenCalled();
  });

  it("Voltar na confirmação fecha sem desativar", async () => {
    renderTour(readySnapshot(), "revisao");

    await userEvent.click(
      screen.getByRole("button", { name: "Desativar Doca" }),
    );
    await userEvent.click(
      within(await dialog()).getByRole("button", { name: "Voltar" }),
    );

    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument(),
    );
    expect(mocks.admin.setSectorActiveAction).not.toHaveBeenCalled();
  });

  it("copiar de outro setor só existe na Configuração de verdade, não no tour", async () => {
    const view = renderSetup(TWO_SECTORS, "turnos");
    expect(
      await screen.findByRole("button", { name: /Copiar os turnos de/ }),
    ).toBeInTheDocument();
    view.unmount();

    renderTour(TWO_SECTORS, "turnos");
    // A aba aberta é a do Pátio (o setor sem turnos), onde a Configuração de verdade oferecia copiar.
    expect(screen.getByRole("tab", { name: /Pátio/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(
      screen.queryByRole("button", { name: /Copiar os turnos de/ }),
    ).not.toBeInTheDocument();
  });
});

describe("OnboardingScreen no tour: Reativar", () => {
  const INACTIVE: InactiveCatalog = {
    sectors: [],
    shifts: [
      {
        id: "t9",
        sectorId: "s1",
        name: "Madrugada",
        startsAt: "22:00",
        endsAt: "06:00",
      },
    ],
    items: [],
    destinations: [{ id: "d9", name: "Oficina" }],
  };

  it("lista os desativados da etapa e Reativar chama a action do painel com active=true", async () => {
    renderTour(readySnapshot(), "destinos", INACTIVE);

    await userEvent.click(
      screen.getByRole("button", { name: "Reativar Oficina" }),
    );

    await waitFor(() =>
      expect(mocks.admin.setDestinationActiveAction).toHaveBeenCalledWith({
        id: "d9",
        active: true,
      }),
    );
    expect(mocks.toastSuccess).toHaveBeenCalledTimes(1);
    expect(mocks.refresh).toHaveBeenCalledTimes(1);
  });

  it("o turno desativado aparece só na etapa Turnos, no setor dele", async () => {
    renderTour(readySnapshot(), "turnos", INACTIVE);

    await userEvent.click(
      screen.getByRole("button", { name: "Reativar Madrugada" }),
    );

    await waitFor(() =>
      expect(mocks.admin.setShiftActiveAction).toHaveBeenCalledWith({
        id: "t9",
        active: true,
      }),
    );
  });

  it("recusa do servidor vira aviso de erro e nada é recarregado", async () => {
    mocks.admin.setDestinationActiveAction.mockResolvedValue(
      fail("NAME_TAKEN", "Já existe um destino com este nome."),
    );
    renderTour(readySnapshot(), "destinos", INACTIVE);

    await userEvent.click(
      screen.getByRole("button", { name: "Reativar Oficina" }),
    );

    await waitFor(() =>
      expect(mocks.toastError).toHaveBeenCalledWith(
        "Já existe um destino com este nome.",
      ),
    );
    expect(mocks.refresh).not.toHaveBeenCalled();
  });

  it("sem desativados, nenhuma lista de Reativar", () => {
    renderTour(readySnapshot(), "destinos");

    expect(
      screen.queryByRole("button", { name: /^Reativar/ }),
    ).not.toBeInTheDocument();
  });
});

describe("OnboardingScreen no tour: a etapa Convites", () => {
  it("mostra a explicação no lugar do formulário e da lista de convites", () => {
    renderTour(readySnapshot(), "convites");

    expect(
      screen.getByText(/qualquer pessoa cria a própria conta/),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("form", { name: "Novo convite" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: /Convites criados/ }),
    ).not.toBeInTheDocument();
  });

  it("o botão principal é Concluir (e só ali)", async () => {
    renderTour(readySnapshot(), "destinos");
    expect(
      footer().queryByRole("button", { name: TOUR_COMPLETE_LABEL }),
    ).not.toBeInTheDocument();

    await userEvent.click(stepButton("convites"));

    expect(
      footer().getByRole("button", { name: TOUR_COMPLETE_LABEL }),
    ).toBeInTheDocument();
  });
});

describe("OnboardingScreen no tour: concluir e pular", () => {
  it("Concluir chama a action do tour (nunca a da configuração), vai ao destino e pede os dados de novo", async () => {
    renderTour(readySnapshot(), "convites");

    await userEvent.click(primary(TOUR_COMPLETE_LABEL));

    await waitFor(() => expect(mocks.push).toHaveBeenCalledWith("/"));
    expect(mocks.tour.completeTourAction).toHaveBeenCalledTimes(1);
    expect(mocks.tour.skipTourAction).not.toHaveBeenCalled();
    expect(mocks.setup.completeSetupAction).not.toHaveBeenCalled();
    expect(mocks.refresh).toHaveBeenCalledTimes(1);
    // Sem o modal "Concluir a configuração?" da Configuração de verdade.
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it("Pular está em toda etapa, chama a action de pular e vai ao destino", async () => {
    renderTour(readySnapshot(), "setores");

    for (const step of ["setores", "revisao", "convites"] as const) {
      await userEvent.click(stepButton(step));
      expect(skip()).toBeInTheDocument();
    }

    await userEvent.click(skip());

    await waitFor(() => expect(mocks.push).toHaveBeenCalledWith("/"));
    expect(mocks.tour.skipTourAction).toHaveBeenCalledTimes(1);
    expect(mocks.tour.completeTourAction).not.toHaveBeenCalled();
    expect(mocks.setup.completeSetupAction).not.toHaveBeenCalled();
    expect(mocks.refresh).toHaveBeenCalledTimes(1);
  });

  it("usa o destino que o servidor devolve", async () => {
    mocks.tour.skipTourAction.mockResolvedValue(ok({ destination: "/inicio" }));
    renderTour(readySnapshot(), "turnos");

    await userEvent.click(skip());

    await waitFor(() => expect(mocks.push).toHaveBeenCalledWith("/inicio"));
  });

  it("falha da action mostra o erro no rodapé, não navega e destrava os botões para tentar de novo", async () => {
    mocks.tour.completeTourAction.mockResolvedValueOnce(
      fail("FORBIDDEN", "O tour não está disponível."),
    );
    renderTour(readySnapshot(), "convites");

    await userEvent.click(primary(TOUR_COMPLETE_LABEL));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "O tour não está disponível.",
    );
    expect(mocks.push).not.toHaveBeenCalled();
    expect(mocks.refresh).not.toHaveBeenCalled();
    expect(primary(TOUR_COMPLETE_LABEL)).not.toHaveAttribute("aria-disabled");

    await userEvent.click(primary(TOUR_COMPLETE_LABEL));
    await waitFor(() => expect(mocks.push).toHaveBeenCalledWith("/"));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("exceção de rede ao pular: mensagem genérica no rodapé, sem navegar", async () => {
    mocks.tour.skipTourAction.mockRejectedValue(new Error("rede"));
    renderTour(readySnapshot(), "turnos");

    await userEvent.click(skip());

    expect(await screen.findByRole("alert")).toHaveTextContent(
      INTERNAL_ERROR_MESSAGE,
    );
    expect(mocks.push).not.toHaveBeenCalled();
  });

  it("enquanto a action roda, a tela não deixa disparar outra (nem Concluir nem Pular)", async () => {
    let finish: (value: unknown) => void = () => {};
    mocks.tour.completeTourAction.mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    renderTour(readySnapshot(), "convites");

    await userEvent.click(primary(TOUR_COMPLETE_LABEL));
    await userEvent.click(skip());
    await userEvent.click(primary(/Concluindo/));

    expect(mocks.tour.completeTourAction).toHaveBeenCalledTimes(1);
    expect(mocks.tour.skipTourAction).not.toHaveBeenCalled();

    finish(ok({ destination: "/" }));
    await waitFor(() => expect(mocks.push).toHaveBeenCalledWith("/"));
  });
});

describe("OnboardingScreen sem o modo tour: nada do tour existe", () => {
  it("sem `mode`, a tela é a Configuração de sempre (Excluir, sem Pular e sem as actions do tour)", () => {
    renderSetup(readySnapshot(), "revisao");

    expect(
      screen.getByRole("button", { name: "Excluir Doca" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /^Desativar/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: TOUR_SKIP_LABEL }),
    ).not.toBeInTheDocument();
    expect(mocks.tour.completeTourAction).not.toHaveBeenCalled();
    expect(mocks.tour.skipTourAction).not.toHaveBeenCalled();
  });

  it("na Configuração de verdade, a etapa Convites segue com o formulário", () => {
    renderSetup(readySnapshot(), "convites");

    expect(
      screen.getByRole("form", { name: "Novo convite" }),
    ).toBeInTheDocument();
  });
});
