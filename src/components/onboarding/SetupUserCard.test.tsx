import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";

import { SetupUserCard } from "./SetupUserCard";

const mocks = vi.hoisted(() => ({
  signOut: vi.fn(),
  push: vi.fn(),
  refresh: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock("@/lib/auth/client", () => ({
  authClient: { signOut: mocks.signOut },
}));
vi.mock("sonner", () => ({ toast: { error: mocks.toastError } }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push, refresh: mocks.refresh }),
}));

function setup() {
  render(
    <TooltipProvider>
      <SetupUserCard
        name="Ana Teste"
        email="ana@example.test"
        avatarSrc="/avatar.png"
      />
    </TooltipProvider>,
  );
}

const signOutButton = () => screen.getByRole("button", { name: "Sair" });

beforeEach(() => {
  vi.resetAllMocks();
  mocks.signOut.mockResolvedValue({ error: null });
});

describe("SetupUserCard", () => {
  it("mostra quem está na tela (nome e e-mail) e o botão Sair só com ícone, com nome acessível", () => {
    setup();

    expect(screen.getByText("Ana Teste")).toBeInTheDocument();
    expect(screen.getByText("ana@example.test")).toBeInTheDocument();
    expect(signOutButton().querySelector("svg")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });

  it("sair encerra a sessão e leva à entrada", async () => {
    setup();

    await userEvent.click(signOutButton());

    await waitFor(() => expect(mocks.push).toHaveBeenCalledWith("/entrar"));
    expect(mocks.signOut).toHaveBeenCalledTimes(1);
    expect(mocks.refresh).toHaveBeenCalled();
    expect(mocks.toastError).not.toHaveBeenCalled();
  });

  it("erro ao sair vira aviso, a pessoa continua na tela e o botão volta a valer", async () => {
    mocks.signOut.mockResolvedValue({ error: { message: "falhou" } });
    setup();

    await userEvent.click(signOutButton());

    await waitFor(() => expect(mocks.toastError).toHaveBeenCalledTimes(1));
    expect(mocks.push).not.toHaveBeenCalled();
    expect(signOutButton()).toBeEnabled();
  });

  it("exceção (rede) também vira aviso e não leva à entrada", async () => {
    mocks.signOut.mockRejectedValue(new Error("rede"));
    setup();

    await userEvent.click(signOutButton());

    await waitFor(() => expect(mocks.toastError).toHaveBeenCalledTimes(1));
    expect(mocks.push).not.toHaveBeenCalled();
    expect(signOutButton()).toBeEnabled();
  });

  it("enquanto sai, um segundo clique não sai de novo", async () => {
    let finish: (value: { error: null }) => void = () => {};
    mocks.signOut.mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    setup();

    await userEvent.click(signOutButton());
    await userEvent.click(signOutButton());

    expect(mocks.signOut).toHaveBeenCalledTimes(1);
    expect(signOutButton()).toBeDisabled();
    finish({ error: null });
    await waitFor(() => expect(mocks.push).toHaveBeenCalled());
  });
});
