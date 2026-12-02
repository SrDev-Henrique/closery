import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import { fail, ok } from "@/features/admin/result";
import type { RequestFormChoices } from "@/features/requests/types";
import { NewRequestDialog } from "./NewRequestDialog";

const SECTOR = "11111111-1111-4111-8111-111111111111";
const DOCA = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const CREATED_ID = "ffffffff-ffff-4fff-8fff-ffffffffffff";

const CHOICES: RequestFormChoices = {
  destinations: [{ id: DOCA, name: "Doca 3" }],
  bySector: { [SECTOR]: { stockItems: [], defaultDestinationId: DOCA } },
};

const mocks = vi.hoisted(() => ({
  createRequestAction: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock("@/app/(app)/solicitacoes/actions", () => ({
  createRequestAction: mocks.createRequestAction,
}));
vi.mock("sonner", () => ({
  toast: { success: mocks.toastSuccess, error: mocks.toastError },
}));

function setup(
  triggerVariant?: "default" | "outline" | "ghost",
  triggerClassName?: string,
) {
  render(
    <TooltipProvider>
      <NewRequestDialog
        sectors={null}
        initialSectorId={SECTOR}
        choices={CHOICES}
        originRef={null}
        triggerVariant={triggerVariant}
        triggerClassName={triggerClassName}
      />
    </TooltipProvider>,
  );
}

const trigger = () => screen.getByRole("button", { name: "Nova solicitação" });
const dialog = () => screen.getByRole("dialog", { name: "Nova solicitação" });
const description = () =>
  within(dialog()).getByRole("textbox", { name: "Descrição" });

describe("NewRequestDialog", () => {
  beforeEach(() => {
    for (const mock of Object.values(mocks)) mock.mockReset();
  });

  it("começa fechado; o gatilho abre o diálogo com título, descrição e o formulário", async () => {
    setup();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    await userEvent.click(trigger());

    expect(dialog()).toBeInTheDocument();
    expect(
      within(dialog()).getByText(
        "Ela entra como Solicitada. A equipe do setor move o status até a entrega.",
      ),
    ).toBeInTheDocument();
    expect(
      within(dialog()).getByRole("button", { name: "Criar solicitação" }),
    ).toBeInTheDocument();
    // O X do primitivo fica desligado: "Voltar" é o jeito de fechar.
    expect(
      within(dialog()).queryByRole("button", { name: "Fechar" }),
    ).not.toBeInTheDocument();
  });

  it("a casca é a do Dialog global: o conteúdo não leva largura nem altura próprias", async () => {
    setup();
    await userEvent.click(trigger());

    const content = dialog();

    expect(content.className).not.toContain("sm:max-w-lg");
    expect(content.className).not.toContain("100dvh-2rem");
    // O que prende o painel a 12px das bordas e rola por dentro vem da casca (a altura do teclado virtual).
    expect(content).toHaveClass("max-h-[calc(100dvh-24px)]", "overflow-y-auto");
  });

  it("sucesso: fecha o diálogo e mostra o toast 'Solicitação criada.'", async () => {
    mocks.createRequestAction.mockResolvedValue(ok({ id: CREATED_ID }));
    setup();

    await userEvent.click(trigger());
    await userEvent.type(description(), "Luvas para a doca");
    await userEvent.click(
      within(dialog()).getByRole("button", { name: "Criar solicitação" }),
    );

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(mocks.toastSuccess).toHaveBeenCalledWith("Solicitação criada.");
    expect(mocks.createRequestAction).toHaveBeenCalledTimes(1);
  });

  it("erro: o diálogo continua aberto, com a mensagem e o texto digitado", async () => {
    mocks.createRequestAction.mockResolvedValue(
      fail(
        "SECTOR_INACTIVE",
        "Este setor está inativo. Peça a um administrador para reativá-lo.",
      ),
    );
    setup();

    await userEvent.click(trigger());
    await userEvent.type(description(), "Luvas para a doca");
    await userEvent.click(
      within(dialog()).getByRole("button", { name: "Criar solicitação" }),
    );

    expect(
      await within(dialog()).findByText(
        "Este setor está inativo. Peça a um administrador para reativá-lo.",
      ),
    ).toBeInTheDocument();
    expect(description()).toHaveValue("Luvas para a doca");
  });

  it("'Voltar' fecha sem chamar a action e a próxima abertura começa do zero", async () => {
    setup();

    await userEvent.click(trigger());
    await userEvent.type(description(), "Rascunho que será descartado");
    await userEvent.click(
      within(dialog()).getByRole("button", { name: "Voltar" }),
    );
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(mocks.createRequestAction).not.toHaveBeenCalled();

    await userEvent.click(trigger());

    expect(description()).toHaveValue("");
    expect(
      within(dialog()).getByRole("combobox", { name: "Destino" }),
    ).toHaveValue(DOCA);
  });

  it("o gatilho aceita a variante outline (usada dentro da passagem)", () => {
    setup("outline");

    // As classes próprias da variante outline (a borda virou border-input no
    // passe de legibilidade, para aparecer no tema claro).
    expect(trigger().className).toContain("border-input");
    expect(trigger().className).toContain("bg-background");
  });

  it("triggerClassName entra no gatilho e vence as classes do tamanho (a pílula de 44 sobre o cartão)", () => {
    setup("ghost", "h-11 border-0 bg-accent font-heading font-bold");

    expect(trigger()).toHaveClass(
      "h-11",
      "border-0",
      "bg-accent",
      "font-heading",
      "font-bold",
    );
    // O twMerge tirou o que o tamanho padrão tinha para as mesmas propriedades.
    expect(trigger()).not.toHaveClass("h-9", "font-medium");
  });

  it("sem triggerClassName o gatilho não ganha fundo nem altura próprios", () => {
    setup("ghost");

    expect(trigger()).not.toHaveClass("bg-accent");
    expect(trigger()).toHaveClass("h-9");
  });

  it("o gatilho com triggerClassName continua abrindo o diálogo", async () => {
    setup("ghost", "h-11 bg-accent");

    await userEvent.click(trigger());

    expect(dialog()).toBeInTheDocument();
  });

  it("o gatilho padrão (button) segue igual: h-9, texto visível, sem tooltip e sem classe do hero", () => {
    setup();

    expect(trigger()).toHaveClass("h-9");
    expect(trigger()).not.toHaveClass("max-md:size-12");
    expect(within(trigger()).getByText("Nova solicitação")).not.toHaveClass(
      "max-md:sr-only",
    );
    expect(trigger()).toHaveAttribute("aria-haspopup", "dialog");
  });
});

function setupHero() {
  render(
    <TooltipProvider>
      <NewRequestDialog
        trigger="hero"
        sectors={null}
        initialSectorId={SECTOR}
        choices={CHOICES}
        originRef={null}
      />
    </TooltipProvider>,
  );
}

describe('NewRequestDialog: gatilho "hero" (SE-E10)', () => {
  beforeEach(() => {
    for (const mock of Object.values(mocks)) mock.mockReset();
  });

  it("é um botão só, 'Nova solicitação': pílula de 48 com o texto; no celular, círculo de 48 só com o ícone", () => {
    setupHero();

    expect(
      screen.getAllByRole("button", { name: "Nova solicitação" }),
    ).toHaveLength(1);
    expect(trigger()).toHaveClass(
      "h-12",
      "rounded-full",
      "gap-2",
      "pl-[18px]",
      "max-md:size-12",
      "max-md:p-0",
    );
    expect(trigger().querySelector("svg")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    // O nome acessível vem do texto; abaixo de 860 ele só some da vista (sr-only).
    expect(within(trigger()).getByText("Nova solicitação")).toHaveClass(
      "max-md:sr-only",
    );
    expect(trigger()).toHaveAttribute("aria-haspopup", "dialog");
    expect(trigger()).toHaveAttribute("aria-expanded", "false");
  });

  it("abre o diálogo, marca aria-expanded e devolve o foco ao botão ao fechar com 'Voltar'", async () => {
    setupHero();

    await userEvent.click(trigger());
    expect(dialog()).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Nova solicitação", hidden: true }),
    ).toHaveAttribute("aria-expanded", "true");

    await userEvent.click(
      within(dialog()).getByRole("button", { name: "Voltar" }),
    );
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    await waitFor(() => expect(trigger()).toHaveFocus());
    expect(mocks.createRequestAction).not.toHaveBeenCalled();
  });

  it("sucesso pelo hero: fecha o diálogo e mostra o toast (o caminho controlado fecha igual ao do padrão)", async () => {
    mocks.createRequestAction.mockResolvedValue(ok({ id: CREATED_ID }));
    setupHero();

    await userEvent.click(trigger());
    await userEvent.type(description(), "Luvas para a doca");
    await userEvent.click(
      within(dialog()).getByRole("button", { name: "Criar solicitação" }),
    );

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(mocks.toastSuccess).toHaveBeenCalledWith("Solicitação criada.");
  });

  it("erro pelo hero: o diálogo continua aberto com a mensagem e o texto digitado", async () => {
    mocks.createRequestAction.mockResolvedValue(
      fail("SECTOR_INACTIVE", "Este setor está inativo."),
    );
    setupHero();

    await userEvent.click(trigger());
    await userEvent.type(description(), "Luvas para a doca");
    await userEvent.click(
      within(dialog()).getByRole("button", { name: "Criar solicitação" }),
    );

    expect(
      await within(dialog()).findByText("Este setor está inativo."),
    ).toBeInTheDocument();
    expect(description()).toHaveValue("Luvas para a doca");
  });

  it("tem tooltip 'Nova solicitação', que só aparece abaixo de 860 (md:hidden)", async () => {
    setupHero();
    const button = trigger();

    fireEvent.pointerEnter(button, { pointerType: "mouse" });
    fireEvent.mouseEnter(button);
    fireEvent.pointerMove(button, { pointerType: "mouse" });
    fireEvent.mouseMove(button);

    await waitFor(() =>
      expect(
        document.querySelector('[data-slot="tooltip-content"]'),
      ).not.toBeNull(),
    );
    const tip = document.querySelector('[data-slot="tooltip-content"]');
    expect(tip).toHaveTextContent("Nova solicitação");
    expect(tip).toHaveClass("md:hidden");
  });
});
