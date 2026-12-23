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
import type { SectorChoice } from "@/features/admin/sectors";
import type { HandoverRef } from "@/features/handovers/types";
import {
  DESCRIPTION_REQUIRED_MESSAGE,
  DESCRIPTION_TOO_LONG_MESSAGE,
  DESTINATION_INACTIVE_MESSAGE,
  DESTINATION_OTHER_REQUIRED_MESSAGE,
  ORIGIN_LOCKED_MESSAGE,
} from "@/features/requests/messages";
import type { RequestFormChoices } from "@/features/requests/types";
import { pickOption } from "../../../test/pickOption";
import { RequestForm } from "./RequestForm";

const SECTOR_A = "11111111-1111-4111-8111-111111111111";
const SECTOR_B = "22222222-2222-4222-8222-222222222222";
const DOCA = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const BALCAO = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const LUVA = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
const FITA = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
const COLA = "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee";
const CREATED_ID = "ffffffff-ffff-4fff-8fff-ffffffffffff";

const CHOICES: RequestFormChoices = {
  destinations: [
    { id: BALCAO, name: "Balcão" },
    { id: DOCA, name: "Doca 3" },
  ],
  bySector: {
    [SECTOR_A]: {
      stockItems: [
        { id: LUVA, name: "Luva", unit: "par" },
        { id: FITA, name: "Fita", unit: "rolo" },
      ],
      defaultDestinationId: DOCA,
    },
    [SECTOR_B]: {
      stockItems: [
        { id: FITA, name: "Fita", unit: "rolo" },
        { id: COLA, name: "Cola", unit: "frasco" },
      ],
      defaultDestinationId: BALCAO,
    },
  },
};

const NO_DESTINATIONS: RequestFormChoices = {
  destinations: [],
  bySector: {
    [SECTOR_A]: { stockItems: [], defaultDestinationId: null },
  },
};

const REF: HandoverRef = {
  sectorId: SECTOR_A,
  shiftId: "99999999-9999-4999-8999-999999999999",
  operationalDate: "2026-11-20",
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
  props: {
    choices?: RequestFormChoices;
    sectors?: SectorChoice[] | null;
    initialSectorId?: string;
    originRef?: HandoverRef | null;
  } = {},
) {
  const onCreated = vi.fn();
  const onPendingChange = vi.fn();
  render(
    <TooltipProvider>
      <RequestForm
        sectors={props.sectors ?? null}
        initialSectorId={props.initialSectorId ?? SECTOR_A}
        choices={props.choices ?? CHOICES}
        originRef={props.originRef ?? null}
        onCreated={onCreated}
        onPendingChange={onPendingChange}
      />
    </TooltipProvider>,
  );
  return { onCreated, onPendingChange };
}

const destination = () => screen.getByRole("combobox", { name: "Destino" });
const description = () => screen.getByRole("textbox", { name: "Descrição" });
const submit = () =>
  screen.getByRole("button", { name: /^Criar solicitação$|^Criando…$/ });
const addItem = () => screen.getByRole("button", { name: "Adicionar item" });
const quantities = () =>
  screen.queryAllByRole("textbox", { name: /^Quantidade de / });
const quantity = (name: string) =>
  screen.getByRole("textbox", { name: `Quantidade de ${name}` });
const sectorChip = (name: string) => screen.getByRole("radio", { name });

// A lista de escolha é a região que o "Adicionar item" controla.
const picker = () =>
  document.getElementById(
    addItem().getAttribute("aria-controls") ?? "",
  ) as HTMLElement;
const pickerOptions = () =>
  within(picker())
    .queryAllByRole("button")
    .map((option) => option.textContent);

async function choose(name: string) {
  await userEvent.click(addItem());
  await userEvent.click(
    within(picker()).getByRole("button", { name: new RegExp(`^${name}`) }),
  );
}

async function destinationNames() {
  await userEvent.click(destination());
  const names = (await screen.findAllByRole("option")).map(
    (option) => option.textContent,
  );
  await userEvent.keyboard("{Escape}");
  return names;
}

function hover(element: HTMLElement) {
  fireEvent.pointerEnter(element, { pointerType: "mouse" });
  fireEvent.mouseEnter(element);
  fireEvent.pointerMove(element, { pointerType: "mouse" });
  fireEvent.mouseMove(element);
}

describe("RequestForm", () => {
  beforeEach(() => {
    for (const mock of Object.values(mocks)) mock.mockReset();
  });

  it("a Descrição mantém 16px também a partir de md (sem zoom no celular)", () => {
    setup();

    expect(description()).toHaveClass("text-base", "md:text-base");
  });

  describe("nunca começa em branco", () => {
    it("o destino já vem escolhido: o padrão do setor; 'Outro' é a última opção", async () => {
      setup();

      expect(destination()).toHaveTextContent("Doca 3");
      expect(screen.queryByLabelText("Qual destino?")).not.toBeInTheDocument();
      expect(description()).toHaveValue("");
      expect(quantities()).toHaveLength(0);
      expect(await destinationNames()).toEqual(["Balcão", "Doca 3", "Outro"]);
      expect(submit()).toHaveTextContent("Criar solicitação");
    });

    it("sem destinos ativos o padrão é 'Outro' e o campo 'Qual destino?' já aparece", async () => {
      setup({ choices: NO_DESTINATIONS });

      expect(destination()).toHaveTextContent("Outro");
      expect(screen.getByLabelText("Qual destino?")).toHaveValue("");
      expect(await destinationNames()).toEqual(["Outro"]);
    });

    it("escolher 'Outro' revela 'Qual destino?' e voltar para a lista o esconde", async () => {
      setup();

      await pickOption(destination(), "Outro");
      expect(screen.getByLabelText("Qual destino?")).toBeInTheDocument();

      await pickOption(destination(), "Balcão");
      expect(screen.queryByLabelText("Qual destino?")).not.toBeInTheDocument();
    });

    it("operador (sem campo Setor) não vê o seletor de setor", () => {
      setup({ sectors: null });

      expect(
        screen.queryByRole("radiogroup", { name: "Setor" }),
      ).not.toBeInTheDocument();
    });
  });

  describe("itens", () => {
    it("a lista mostra só os itens que ainda não entraram, e escolher acrescenta com quantidade 1", async () => {
      setup();
      expect(addItem()).toHaveAttribute("aria-expanded", "false");
      expect(pickerOptions()).toEqual([]);

      await userEvent.click(addItem());
      expect(addItem()).toHaveAttribute("aria-expanded", "true");
      expect(pickerOptions()).toEqual(["Luvapar", "Fitarolo"]);

      await userEvent.click(
        within(picker()).getByRole("button", { name: /^Fita/ }),
      );
      expect(addItem()).toHaveAttribute("aria-expanded", "false");
      expect(pickerOptions()).toEqual([]);
      expect(quantity("Fita")).toHaveValue("1");
      expect(screen.getByText("rolo")).toBeInTheDocument();

      await userEvent.click(addItem());
      expect(pickerOptions()).toEqual(["Luvapar"]);
    });

    it("clicar de novo em 'Adicionar item' fecha a lista sem acrescentar", async () => {
      setup();

      await userEvent.click(addItem());
      await userEvent.click(addItem());

      expect(addItem()).toHaveAttribute("aria-expanded", "false");
      expect(pickerOptions()).toEqual([]);
      expect(quantities()).toHaveLength(0);
    });

    it("depois de escolher o foco volta para 'Adicionar item'; no último item, vai para a quantidade dele", async () => {
      setup();

      await choose("Luva");
      expect(addItem()).toHaveFocus();

      await choose("Fita");
      expect(addItem()).toBeDisabled();
      expect(quantity("Fita")).toHaveFocus();
    });

    it("depois de remover o foco volta para 'Adicionar item'", async () => {
      setup();
      await choose("Luva");
      await choose("Fita");

      await userEvent.click(
        screen.getByRole("button", { name: "Remover Luva" }),
      );

      expect(addItem()).toBeEnabled();
      expect(addItem()).toHaveFocus();
    });

    it("abrir a lista e acrescentar rolam o painel do diálogo até o fim", async () => {
      render(
        <TooltipProvider>
          <div data-slot="dialog-content" data-testid="painel">
            <RequestForm
              sectors={null}
              initialSectorId={SECTOR_A}
              choices={CHOICES}
              originRef={null}
              onCreated={vi.fn()}
            />
          </div>
        </TooltipProvider>,
      );
      const panel = screen.getByTestId("painel");
      Object.defineProperty(panel, "scrollHeight", { value: 900 });

      await userEvent.click(addItem());
      expect(panel.scrollTop).toBe(900);

      panel.scrollTop = 0;
      await userEvent.click(
        within(picker()).getByRole("button", { name: /^Luva/ }),
      );
      expect(panel.scrollTop).toBe(900);
    });

    it("a quantidade tem mínimo 1: − desativado em 1", async () => {
      setup();
      await choose("Luva");

      expect(
        screen.getByRole("button", { name: "Diminuir Luva" }),
      ).toBeDisabled();
      await userEvent.click(
        screen.getByRole("button", { name: "Aumentar Luva" }),
      );
      expect(
        screen.getByRole("button", { name: "Diminuir Luva" }),
      ).toBeEnabled();
    });

    it("remover tem aria-label, tooltip e tira a linha (o item volta a ficar disponível)", async () => {
      setup();
      await choose("Luva");
      const remove = screen.getByRole("button", { name: "Remover Luva" });

      hover(remove);
      await waitFor(() =>
        expect(screen.getByText("Remover item")).toBeInTheDocument(),
      );
      await userEvent.click(remove);

      expect(quantities()).toHaveLength(0);
      expect(addItem()).toBeEnabled();
      await userEvent.click(addItem());
      expect(pickerOptions()).toContain("Luvapar");
    });

    it("setor sem itens de estoque mostra o texto e não oferece 'Adicionar item'", () => {
      setup({ choices: NO_DESTINATIONS });

      expect(
        screen.getByText("Nenhum item de estoque neste setor."),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Adicionar item" }),
      ).not.toBeInTheDocument();
    });
  });

  describe("admin", () => {
    const SECTORS: SectorChoice[] = [
      { id: SECTOR_A, name: "Almoxarifado Teste", color: "lilac" },
      { id: SECTOR_B, name: "Outro Setor", color: "peach" },
    ];

    it("o Setor é uma escolha única de chips, já no setor inicial", () => {
      setup({ sectors: SECTORS });

      expect(
        screen.getByRole("radiogroup", { name: "Setor" }),
      ).toBeInTheDocument();
      expect(sectorChip("Almoxarifado Teste")).toBeChecked();
      expect(sectorChip("Outro Setor")).not.toBeChecked();
    });

    it("trocar o setor limpa os itens, fecha a lista, troca os itens e mantém o destino", async () => {
      setup({ sectors: SECTORS });
      await pickOption(destination(), "Balcão");
      await choose("Luva");
      await userEvent.click(addItem());

      await userEvent.click(sectorChip("Outro Setor"));

      expect(quantities()).toHaveLength(0);
      expect(addItem()).toHaveAttribute("aria-expanded", "false");
      expect(destination()).toHaveTextContent("Balcão");
      await userEvent.click(addItem());
      expect(pickerOptions()).toEqual(["Fitarolo", "Colafrasco"]);
    });

    it("manda o setor escolhido", async () => {
      mocks.createRequestAction.mockResolvedValue(ok({ id: CREATED_ID }));
      setup({ sectors: SECTORS });

      await userEvent.click(sectorChip("Outro Setor"));
      await userEvent.type(description(), "Cola para a doca");
      await userEvent.click(submit());

      await waitFor(() =>
        expect(mocks.createRequestAction).toHaveBeenCalledTimes(1),
      );
      expect(mocks.createRequestAction.mock.calls[0]?.[0]).toMatchObject({
        sectorId: SECTOR_B,
        // O destino padrão do setor A (Doca 3) fica ao trocar de setor.
        destinationId: DOCA,
      });
    });
  });

  describe("foco e limpeza do erro", () => {
    const SECTORS: SectorChoice[] = [
      { id: SECTOR_A, name: "Almoxarifado Teste", color: "lilac" },
      { id: SECTOR_B, name: "Outro Setor", color: "peach" },
    ];

    async function sendWithServerError(
      fieldErrors: Record<string, string>,
      props: Parameters<typeof setup>[0] = {},
    ) {
      mocks.createRequestAction.mockResolvedValue(
        fail("INVALID_INPUT", "Recusado pelo servidor.", fieldErrors),
      );
      setup(props);
      await userEvent.type(description(), "Pedido");
      await userEvent.click(submit());
      await waitFor(() =>
        expect(mocks.createRequestAction).toHaveBeenCalledTimes(1),
      );
    }

    it("validação: o foco vai para o primeiro campo com erro, na ordem da tela", async () => {
      setup({ choices: NO_DESTINATIONS });

      await userEvent.click(submit());

      expect(screen.getByLabelText("Qual destino?")).toHaveFocus();

      await userEvent.type(screen.getByLabelText("Qual destino?"), "Balcão");
      await userEvent.click(submit());

      expect(description()).toHaveFocus();
    });

    it("o erro some só no campo editado", async () => {
      setup({ choices: NO_DESTINATIONS });
      await userEvent.click(submit());

      await userEvent.type(description(), "P");

      expect(
        screen.queryByText(DESCRIPTION_REQUIRED_MESSAGE),
      ).not.toBeInTheDocument();
      expect(description()).not.toHaveAttribute("aria-invalid");
      expect(
        screen.getByText(DESTINATION_OTHER_REQUIRED_MESSAGE),
      ).toBeInTheDocument();

      await userEvent.type(screen.getByLabelText("Qual destino?"), "B");

      expect(
        screen.queryByText(DESTINATION_OTHER_REQUIRED_MESSAGE),
      ).not.toBeInTheDocument();
    });

    it("erro do servidor no Destino: foco nele, na frente da Descrição; escolher outro limpa", async () => {
      await sendWithServerError({
        description: "Erro na descrição.",
        destinationId: DESTINATION_INACTIVE_MESSAGE,
      });

      await waitFor(() => expect(destination()).toHaveFocus());

      await pickOption(destination(), "Balcão");

      expect(
        screen.queryByText(DESTINATION_INACTIVE_MESSAGE),
      ).not.toBeInTheDocument();
      expect(screen.getByText("Erro na descrição.")).toBeInTheDocument();
    });

    it("erro do servidor nos Itens: fica junto do botão, leva o foco a ele e some ao mexer nos itens", async () => {
      await sendWithServerError({ items: "Um item saiu do estoque." });

      await waitFor(() => expect(addItem()).toHaveFocus());
      expect(addItem()).toHaveAccessibleDescription("Um item saiu do estoque.");

      await choose("Luva");

      expect(
        screen.queryByText("Um item saiu do estoque."),
      ).not.toBeInTheDocument();
    });

    it("erro do servidor no Setor: foco no chip marcado; escolher outro limpa", async () => {
      await sendWithServerError(
        { sectorId: "Este setor está inativo." },
        { sectors: SECTORS },
      );

      await waitFor(() =>
        expect(sectorChip("Almoxarifado Teste")).toHaveFocus(),
      );
      const group = screen.getByRole("radiogroup", { name: "Setor" });
      expect(group).toBeInvalid();
      expect(group).toHaveAccessibleDescription("Este setor está inativo.");

      await userEvent.click(sectorChip("Outro Setor"));

      expect(
        screen.queryByText("Este setor está inativo."),
      ).not.toBeInTheDocument();
      expect(group).toBeValid();
      expect(group).not.toHaveAttribute("aria-describedby");
    });

    it("erro de setor sem o campo Setor (operador) aparece no pé", async () => {
      await sendWithServerError({ sectorId: "Este setor está inativo." });

      expect(
        await screen.findByText("Recusado pelo servidor."),
      ).toBeInTheDocument();
    });
  });

  describe("validação antes de chamar a action", () => {
    it("descrição vazia: erro no campo e a action não é chamada", async () => {
      setup();

      await userEvent.click(submit());

      expect(
        await screen.findByText(DESCRIPTION_REQUIRED_MESSAGE),
      ).toBeInTheDocument();
      expect(mocks.createRequestAction).not.toHaveBeenCalled();
      expect(description()).toHaveAttribute("aria-invalid", "true");
    });

    it("descrição só com espaços também é recusada", async () => {
      setup();

      await userEvent.type(description(), "   ");
      await userEvent.click(submit());

      expect(
        await screen.findByText(DESCRIPTION_REQUIRED_MESSAGE),
      ).toBeInTheDocument();
      expect(mocks.createRequestAction).not.toHaveBeenCalled();
    });

    it("descrição com 501 pontos de código: erro no campo, sem chamar a action", async () => {
      setup();

      fireEvent.change(description(), { target: { value: "a".repeat(501) } });
      await userEvent.click(submit());

      expect(
        await screen.findByText(DESCRIPTION_TOO_LONG_MESSAGE),
      ).toBeInTheDocument();
      expect(mocks.createRequestAction).not.toHaveBeenCalled();
    });

    it("descrição com 500 pontos de código passa", async () => {
      mocks.createRequestAction.mockResolvedValue(ok({ id: CREATED_ID }));
      setup();

      fireEvent.change(description(), { target: { value: "a".repeat(500) } });
      await userEvent.click(submit());

      await waitFor(() =>
        expect(mocks.createRequestAction).toHaveBeenCalledTimes(1),
      );
    });

    it("'Outro' sem texto: erro no campo 'Qual destino?'", async () => {
      setup({ choices: NO_DESTINATIONS });

      await userEvent.type(description(), "Pedido avulso");
      await userEvent.click(submit());

      expect(
        await screen.findByText(DESTINATION_OTHER_REQUIRED_MESSAGE),
      ).toBeInTheDocument();
      expect(screen.getByLabelText("Qual destino?")).toHaveAttribute(
        "aria-invalid",
        "true",
      );
      expect(mocks.createRequestAction).not.toHaveBeenCalled();
    });
  });

  describe("envio", () => {
    it("manda destino da lista, descrição e itens; sucesso chama onCreated e mostra o toast", async () => {
      mocks.createRequestAction.mockResolvedValue(ok({ id: CREATED_ID }));
      const { onCreated } = setup();

      await userEvent.type(description(), "Luvas para a doca");
      await choose("Luva");
      await userEvent.click(
        screen.getByRole("button", { name: "Aumentar Luva" }),
      );
      await userEvent.click(submit());

      await waitFor(() => expect(onCreated).toHaveBeenCalledWith(CREATED_ID));
      expect(mocks.createRequestAction).toHaveBeenCalledWith({
        sectorId: SECTOR_A,
        destinationId: DOCA,
        destinationOther: "",
        description: "Luvas para a doca",
        items: [{ itemId: LUVA, quantity: 2 }],
        originRef: null,
      });
      expect(mocks.toastSuccess).toHaveBeenCalledWith("Solicitação criada.");
    });

    it("com 'Outro' manda o texto digitado e destinationId nulo", async () => {
      mocks.createRequestAction.mockResolvedValue(ok({ id: CREATED_ID }));
      setup();

      await pickOption(destination(), "Outro");
      await userEvent.type(
        screen.getByLabelText("Qual destino?"),
        "Cliente avulso",
      );
      await userEvent.type(description(), "Entrega externa");
      await userEvent.click(submit());

      await waitFor(() =>
        expect(mocks.createRequestAction).toHaveBeenCalledTimes(1),
      );
      expect(mocks.createRequestAction.mock.calls[0]?.[0]).toMatchObject({
        destinationId: null,
        destinationOther: "Cliente avulso",
      });
    });

    it("o originRef da passagem vai na action", async () => {
      mocks.createRequestAction.mockResolvedValue(ok({ id: CREATED_ID }));
      setup({ originRef: REF });

      await userEvent.type(description(), "Pedido da passagem");
      await userEvent.click(submit());

      await waitFor(() =>
        expect(mocks.createRequestAction).toHaveBeenCalledTimes(1),
      );
      expect(mocks.createRequestAction.mock.calls[0]?.[0]).toMatchObject({
        originRef: REF,
      });
    });

    it("erro do servidor no campo certo; o digitado não se perde", async () => {
      mocks.createRequestAction.mockResolvedValue(
        fail("DESTINATION_INACTIVE", DESTINATION_INACTIVE_MESSAGE, {
          destinationId: DESTINATION_INACTIVE_MESSAGE,
        }),
      );
      const { onCreated } = setup();

      await userEvent.type(description(), "Luvas para a doca");
      await choose("Luva");
      await userEvent.click(submit());

      expect(
        await screen.findByText(DESTINATION_INACTIVE_MESSAGE),
      ).toBeInTheDocument();
      expect(destination()).toHaveAttribute("aria-invalid", "true");
      expect(description()).toHaveValue("Luvas para a doca");
      expect(quantities()).toHaveLength(1);
      expect(onCreated).not.toHaveBeenCalled();
      expect(mocks.toastSuccess).not.toHaveBeenCalled();
      expect(mocks.toastError).not.toHaveBeenCalled();
    });

    it("erro sem campo (passagem já confirmada) aparece no pé, com o digitado preservado", async () => {
      mocks.createRequestAction.mockResolvedValue(
        fail("HANDOVER_LOCKED", ORIGIN_LOCKED_MESSAGE),
      );
      setup({ originRef: REF });

      await userEvent.type(description(), "Pedido da passagem");
      await userEvent.click(submit());

      expect(
        await screen.findByText(ORIGIN_LOCKED_MESSAGE),
      ).toBeInTheDocument();
      expect(description()).toHaveValue("Pedido da passagem");
      expect(submit()).toBeEnabled();
    });

    it("exceção da action vira o erro genérico, sem perder o digitado", async () => {
      mocks.createRequestAction.mockRejectedValue(new Error("rede"));
      setup();

      await userEvent.type(description(), "Pedido");
      await userEvent.click(submit());

      expect(
        await screen.findByText("Não foi possível concluir. Tente de novo."),
      ).toBeInTheDocument();
      expect(description()).toHaveValue("Pedido");
    });

    it("pendente: 'Criando…', tudo desativado e um segundo envio não chama a action de novo", async () => {
      let resolve: (value: unknown) => void = () => {};
      mocks.createRequestAction.mockReturnValue(
        new Promise((done) => {
          resolve = done;
        }),
      );
      const { onPendingChange } = setup();

      await userEvent.type(description(), "Pedido");
      await userEvent.click(submit());

      expect(
        await screen.findByRole("button", { name: "Criando…" }),
      ).toBeDisabled();
      expect(description()).toBeDisabled();
      fireEvent.submit(description().closest("form") as HTMLFormElement);
      expect(mocks.createRequestAction).toHaveBeenCalledTimes(1);
      expect(onPendingChange.mock.calls).toEqual([[true]]);

      resolve(ok({ id: CREATED_ID }));
      await waitFor(() => expect(submit()).toBeEnabled());
      expect(onPendingChange.mock.calls).toEqual([[true], [false]]);
    });
  });

  it("campos digitáveis com text-base e alvos de 44px no celular", () => {
    setup({ choices: NO_DESTINATIONS });

    expect(description()).toHaveClass("text-base");
    expect(screen.getByLabelText("Qual destino?")).toHaveClass("text-base");
    expect(submit().className).toContain("h-14");
  });
});
