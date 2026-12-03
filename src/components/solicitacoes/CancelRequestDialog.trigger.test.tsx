import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { CancelRequestDialog } from "./CancelRequestDialog";

vi.mock("@/app/(app)/solicitacoes/actions", () => ({
  cancelRequestAction: vi.fn(),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));
vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

const ID = "11111111-1111-4111-8111-111111111111";
const INLINE_PLACEHOLDER = "Por que esta solicitação vai ser cancelada?";

describe("CancelRequestDialog: o gatilho", () => {
  it("é o danger-soft com o CircleX decorativo e leva a classe do chamador", () => {
    render(
      <CancelRequestDialog
        requestId={ID}
        from="requested"
        triggerClassName="mt-1.5 w-full"
      />,
    );

    const trigger = screen.getByRole("button", {
      name: "Cancelar solicitação",
    });
    expect(trigger).toHaveClass(
      "bg-danger",
      "text-danger-foreground",
      "mt-1.5",
      "w-full",
    );
    expect(trigger).not.toHaveClass("bg-destructive/10");
    expect(trigger.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("sem classe do chamador continua um botão só, com o mesmo nome", () => {
    render(<CancelRequestDialog requestId={ID} from="in_transit" />);

    expect(
      screen.getAllByRole("button", { name: "Cancelar solicitação" }),
    ).toHaveLength(1);
  });

  it("desativado não abre o diálogo", async () => {
    render(<CancelRequestDialog requestId={ID} from="requested" disabled />);

    const trigger = screen.getByRole("button", {
      name: "Cancelar solicitação",
    });
    expect(trigger).toBeDisabled();
    await userEvent.click(trigger);

    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("abre o diálogo com o formulário da pele de diálogo (sem o bloco inline)", async () => {
    render(<CancelRequestDialog requestId={ID} from="requested" />);

    await userEvent.click(
      screen.getByRole("button", { name: "Cancelar solicitação" }),
    );

    expect(
      await screen.findByRole("dialog", { name: "Cancelar solicitação" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Motivo do cancelamento")).toBeInTheDocument();
    expect(screen.queryByPlaceholderText(INLINE_PLACEHOLDER)).toBeNull();
  });
});
