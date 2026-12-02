import { describe, expect, it } from "vitest";

import {
  ALL_VALUE,
  creatorOptions,
  DELIVERY_OPTIONS,
  destinationOptions,
  itemOptions,
  PERIOD_OPTIONS,
  STATUS_OPTIONS,
} from "./filterOptions";
import { DESTINATION_OTHER } from "./limits";

const DEST_A = "11111111-1111-4111-8111-111111111111";
const DEST_B = "22222222-2222-4222-8222-222222222222";
const ITEM_ULD = "44444444-4444-4444-8444-444444444444";
const ITEM_CARGA = "55555555-5555-4555-8555-555555555555";
const ITEM_STRETCH = "66666666-6666-4666-8666-666666666666";

describe("STATUS_OPTIONS", () => {
  it("'Todos os status' primeiro, depois Abertas, Não canceladas e os quatro status, na ordem do formulário de hoje", () => {
    expect(STATUS_OPTIONS).toEqual([
      { value: "all", label: "Todos os status" },
      { value: "open", label: "Abertas" },
      { value: "not_cancelled", label: "Não canceladas" },
      { value: "requested", label: "Solicitada" },
      { value: "in_transit", label: "Em separação / Trânsito" },
      { value: "delivered", label: "Entregue" },
      { value: "cancelled", label: "Cancelada" },
    ]);
  });

  it("o valor 'all' é o ALL_VALUE (o que a URL não carrega)", () => {
    expect(STATUS_OPTIONS[0]?.value).toBe(ALL_VALUE);
  });
});

describe("PERIOD_OPTIONS e DELIVERY_OPTIONS", () => {
  it("Período: Todo o período, 7, 30 e Intervalo, cada um com o rótulo curto do segmented", () => {
    expect(PERIOD_OPTIONS).toEqual([
      { value: "all", label: "Todo o período", short: "Todo" },
      { value: "7", label: "Últimos 7 dias", short: "7 dias" },
      { value: "30", label: "Últimos 30 dias", short: "30 dias" },
      { value: "range", label: "Intervalo", short: "Intervalo" },
    ]);
  });

  it("Entregue em: só o primeiro muda (Qualquer data / Qualquer)", () => {
    expect(DELIVERY_OPTIONS).toEqual([
      { value: "all", label: "Qualquer data", short: "Qualquer" },
      { value: "7", label: "Últimos 7 dias", short: "7 dias" },
      { value: "30", label: "Últimos 30 dias", short: "30 dias" },
      { value: "range", label: "Intervalo", short: "Intervalo" },
    ]);
  });

  it("as duas listas têm quatro partes iguais (o segmented do sheet)", () => {
    expect(PERIOD_OPTIONS).toHaveLength(4);
    expect(DELIVERY_OPTIONS).toHaveLength(4);
  });
});

describe("destinationOptions", () => {
  it("'Todos os destinos' primeiro, os nomes na ordem recebida e 'Outro' por último", () => {
    const options = destinationOptions([
      { id: DEST_A, name: "Doca Norte", active: true },
    ]);
    expect(options).toEqual([
      { value: ALL_VALUE, label: "Todos os destinos" },
      { value: DEST_A, label: "Doca Norte" },
      { value: DESTINATION_OTHER, label: "Outro" },
    ]);
  });

  it("destino inativo ganha ' (inativo)'", () => {
    const options = destinationOptions([
      { id: DEST_A, name: "Doca Norte", active: true },
      { id: DEST_B, name: "Box 7", active: false },
    ]);
    expect(options.map((option) => option.label)).toEqual([
      "Todos os destinos",
      "Doca Norte",
      "Box 7 (inativo)",
      "Outro",
    ]);
  });

  it("sem destinos devolve só 'Todos os destinos' e 'Outro'", () => {
    expect(destinationOptions([])).toEqual([
      { value: ALL_VALUE, label: "Todos os destinos" },
      { value: DESTINATION_OTHER, label: "Outro" },
    ]);
  });
});

describe("creatorOptions", () => {
  it("'Todas as pessoas' primeiro e os nomes, com o id como valor", () => {
    expect(
      creatorOptions([
        { id: "user-ana", name: "Ana Teste" },
        { id: "user-bruno", name: "Bruno Teste" },
      ]),
    ).toEqual([
      { value: ALL_VALUE, label: "Todas as pessoas" },
      { value: "user-ana", label: "Ana Teste" },
      { value: "user-bruno", label: "Bruno Teste" },
    ]);
  });

  it("sem pessoas devolve só 'Todas as pessoas'", () => {
    expect(creatorOptions([])).toEqual([
      { value: ALL_VALUE, label: "Todas as pessoas" },
    ]);
  });
});

describe("itemOptions", () => {
  const uld = {
    id: ITEM_ULD,
    name: "Rede de proteção",
    unit: "unidade",
    sectorName: "ULD",
  };
  const carga = {
    id: ITEM_CARGA,
    name: "Rede de proteção",
    unit: "unidade",
    sectorName: "Carga",
  };
  const stretch = {
    id: ITEM_STRETCH,
    name: "Stretch",
    unit: "rolo",
    sectorName: "ULD",
  };

  it("'Todos os itens' primeiro e 'Nome (unidade)' nos demais, sem o setor quando é um setor só", () => {
    expect(itemOptions([uld, stretch], false)).toEqual([
      { value: ALL_VALUE, label: "Todos os itens" },
      { value: ITEM_ULD, label: "Rede de proteção (unidade)" },
      { value: ITEM_STRETCH, label: "Stretch (rolo)" },
    ]);
  });

  it("em 'Todos os setores', só o nome repetido ganha ' · {setor}' (o de cada setor)", () => {
    const options = itemOptions([uld, carga, stretch], true);
    expect(options.map((option) => option.label)).toEqual([
      "Todos os itens",
      "Rede de proteção (unidade) · ULD",
      "Rede de proteção (unidade) · Carga",
      "Stretch (rolo)",
    ]);
  });

  it("em 'Todos os setores' sem nome repetido, ninguém ganha o setor", () => {
    const options = itemOptions([uld, stretch], true);
    expect(options.map((option) => option.label)).toEqual([
      "Todos os itens",
      "Rede de proteção (unidade)",
      "Stretch (rolo)",
    ]);
  });

  it("num setor só (allSectors falso) o nome repetido não ganha o setor", () => {
    const options = itemOptions([uld, carga], false);
    expect(options.map((option) => option.label)).toEqual([
      "Todos os itens",
      "Rede de proteção (unidade)",
      "Rede de proteção (unidade)",
    ]);
  });

  it("o valor é sempre o id do item", () => {
    expect(
      itemOptions([uld, carga], true).map((option) => option.value),
    ).toEqual([ALL_VALUE, ITEM_ULD, ITEM_CARGA]);
  });

  it("sem itens devolve só 'Todos os itens' (nos dois modos)", () => {
    expect(itemOptions([], false)).toEqual([
      { value: ALL_VALUE, label: "Todos os itens" },
    ]);
    expect(itemOptions([], true)).toEqual([
      { value: ALL_VALUE, label: "Todos os itens" },
    ]);
  });

  it("não muta a entrada", () => {
    const items = [uld, carga];
    const before = structuredClone(items);
    itemOptions(items, true);
    expect(items).toEqual(before);
  });
});
