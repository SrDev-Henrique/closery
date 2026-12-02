import { describe, expect, it } from "vitest";

import {
  activeRequestFilterCount,
  activeRequestFilters,
} from "./activeFilters";
import type { RequestFilterChoices } from "./filterOptions";
import { DESTINATION_OTHER } from "./limits";
import {
  buildRequestsHref,
  defaultRequestFilters,
  type RequestFilters,
  resetPaging,
} from "./requestFilters";

const DEST_ACTIVE = "11111111-1111-4111-8111-111111111111";
const DEST_INACTIVE = "22222222-2222-4222-8222-222222222222";
const ITEM_ULD = "44444444-4444-4444-8444-444444444444";
const ITEM_CARGA = "55555555-5555-4555-8555-555555555555";
const ITEM_STRETCH = "66666666-6666-4666-8666-666666666666";
const MISSING = "99999999-9999-4999-8999-999999999999";

const choices: RequestFilterChoices = {
  destinations: [
    { id: DEST_ACTIVE, name: "Doca Norte", active: true },
    { id: DEST_INACTIVE, name: "Box 7", active: false },
  ],
  creators: [
    { id: "user-ana", name: "Ana Teste" },
    { id: "user-bruno", name: "Bruno Teste" },
  ],
  items: [
    {
      id: ITEM_ULD,
      name: "Rede de proteção",
      unit: "unidade",
      sectorName: "ULD",
    },
    {
      id: ITEM_CARGA,
      name: "Rede de proteção",
      unit: "unidade",
      sectorName: "Carga",
    },
    { id: ITEM_STRETCH, name: "Stretch", unit: "rolo", sectorName: "ULD" },
  ],
  allSectors: false,
};

function filtersWith(patch: Partial<RequestFilters>): RequestFilters {
  return { ...defaultRequestFilters(), ...patch };
}

// Um filtro de cada tipo, todos ligados.
const EVERYTHING = filtersWith({
  status: "delivered",
  stale: true,
  destination: DEST_ACTIVE,
  period: "7",
  from: "2026-11-21",
  to: "2026-11-27",
  delivery: { period: "30", from: "2026-10-29", to: "2026-11-27" },
  creatorId: "user-ana",
  itemId: ITEM_STRETCH,
});

describe("activeRequestFilters", () => {
  it("sem nenhum filtro: nenhuma pílula", () => {
    expect(activeRequestFilters(defaultRequestFilters(), choices)).toEqual([]);
  });

  it("a visão, a página e os limites não são filtros", () => {
    const filters = filtersWith({
      view: "table",
      page: 4,
      limits: {
        requested: 40,
        in_transit: 20,
        delivered: 60,
        cancelled: 20,
      },
    });
    expect(activeRequestFilters(filters, choices)).toEqual([]);
    expect(activeRequestFilterCount(filters)).toBe(0);
  });

  it("a busca nunca vira pílula nem entra na contagem (SO-D2)", () => {
    const filters = filtersWith({ search: "rede de proteção" });
    expect(activeRequestFilters(filters, choices)).toEqual([]);
    expect(activeRequestFilterCount(filters)).toBe(0);
  });

  it("todos os filtros ligados: sete pílulas na ordem das pílulas do protótipo", () => {
    const pills = activeRequestFilters(EVERYTHING, choices);
    expect(pills.map((pill) => pill.key)).toEqual([
      "status",
      "stale",
      "destination",
      "period",
      "delivery",
      "creator",
      "item",
    ]);
    expect(pills.map((pill) => pill.label)).toEqual([
      "Status",
      "Paradas",
      "Destino",
      "Período",
      "Entregue em",
      "Quem criou",
      "Item",
    ]);
    expect(pills.map((pill) => pill.value)).toEqual([
      "Entregue",
      "Só as paradas",
      "Doca Norte",
      "Últimos 7 dias",
      "Últimos 30 dias",
      "Ana Teste",
      "Stretch (rolo)",
    ]);
    expect(activeRequestFilterCount(EVERYTHING)).toBe(7);
    expect(pills).toHaveLength(activeRequestFilterCount(EVERYTHING));
  });

  it.each([
    ["open", "Abertas"],
    ["not_cancelled", "Não canceladas"],
    ["requested", "Solicitada"],
    ["in_transit", "Em separação / Trânsito"],
    ["delivered", "Entregue"],
    ["cancelled", "Cancelada"],
  ] as const)("status %s vira a pílula '%s'", (status, value) => {
    const [pill] = activeRequestFilters(filtersWith({ status }), choices);
    expect(pill).toMatchObject({ key: "status", label: "Status", value });
    expect(pill?.ariaLabel).toBe(`Remover filtro Status: ${value}`);
  });

  it("'Só as paradas' é a pílula Paradas", () => {
    const [pill] = activeRequestFilters(filtersWith({ stale: true }), choices);
    expect(pill).toMatchObject({
      key: "stale",
      label: "Paradas",
      value: "Só as paradas",
      ariaLabel: "Remover filtro Paradas: Só as paradas",
    });
  });

  it("destino ativo, inativo e 'Outro' mostram o nome que a pessoa reconhece", () => {
    const value = (destination: string) =>
      activeRequestFilters(filtersWith({ destination }), choices)[0]?.value;
    expect(value(DEST_ACTIVE)).toBe("Doca Norte");
    expect(value(DEST_INACTIVE)).toBe("Box 7 (inativo)");
    expect(value(DESTINATION_OTHER)).toBe("Outro");
  });

  it("Período: 7 e 30 dias pelo rótulo longo da opção", () => {
    const value = (filters: RequestFilters) =>
      activeRequestFilters(filters, choices)[0]?.value;
    expect(
      value(filtersWith({ period: "7", from: "2026-11-21", to: "2026-11-27" })),
    ).toBe("Últimos 7 dias");
    expect(
      value(
        filtersWith({ period: "30", from: "2026-10-29", to: "2026-11-27" }),
      ),
    ).toBe("Últimos 30 dias");
  });

  it("Período em intervalo: 'dd/mm/aaaa a dd/mm/aaaa', e conta mesmo cobrindo exatamente 7 dias", () => {
    const filters = filtersWith({
      period: "range",
      from: "2026-11-21",
      to: "2026-11-27",
    });
    const [pill] = activeRequestFilters(filters, choices);
    expect(pill).toMatchObject({
      key: "period",
      label: "Período",
      value: "21/11/2026 a 27/11/2026",
      ariaLabel: "Remover filtro Período: 21/11/2026 a 27/11/2026",
    });
    expect(activeRequestFilterCount(filters)).toBe(1);
  });

  it("Entregue em: o rótulo da opção de entrega e o intervalo próprio", () => {
    const seven = filtersWith({
      delivery: { period: "7", from: "2026-11-21", to: "2026-11-27" },
    });
    expect(activeRequestFilters(seven, choices)[0]).toMatchObject({
      key: "delivery",
      label: "Entregue em",
      value: "Últimos 7 dias",
    });
    const range = filtersWith({
      delivery: { period: "range", from: "2026-11-01", to: "2026-11-15" },
    });
    expect(activeRequestFilters(range, choices)[0]?.value).toBe(
      "01/11/2026 a 15/11/2026",
    );
  });

  it("intervalo sem as duas datas (nunca vem da URL) cai no rótulo 'Intervalo' sem lançar", () => {
    const filters = filtersWith({ period: "range", from: null, to: null });
    expect(activeRequestFilters(filters, choices)[0]?.value).toBe("Intervalo");
    expect(
      activeRequestFilters(
        filtersWith({ period: "range", from: "lixo", to: "2026-11-27" }),
        choices,
      )[0]?.value,
    ).toBe("Intervalo");
  });

  it("Quem criou mostra o nome, nunca o id", () => {
    const [pill] = activeRequestFilters(
      filtersWith({ creatorId: "user-bruno" }),
      choices,
    );
    expect(pill).toMatchObject({
      key: "creator",
      label: "Quem criou",
      value: "Bruno Teste",
      ariaLabel: "Remover filtro Quem criou: Bruno Teste",
    });
  });

  it("Item: 'Nome (unidade)' num setor só, mesmo com nome repetido", () => {
    const [pill] = activeRequestFilters(
      filtersWith({ itemId: ITEM_CARGA }),
      choices,
    );
    expect(pill).toMatchObject({
      key: "item",
      label: "Item",
      value: "Rede de proteção (unidade)",
    });
  });

  it("Item em 'Todos os setores' com nome repetido leva ' · {setor}' do próprio item", () => {
    const all = { ...choices, allSectors: true };
    expect(
      activeRequestFilters(filtersWith({ itemId: ITEM_CARGA }), all)[0]?.value,
    ).toBe("Rede de proteção (unidade) · Carga");
    expect(
      activeRequestFilters(filtersWith({ itemId: ITEM_ULD }), all)[0]?.value,
    ).toBe("Rede de proteção (unidade) · ULD");
    expect(
      activeRequestFilters(filtersWith({ itemId: ITEM_STRETCH }), all)[0]
        ?.value,
    ).toBe("Stretch (rolo)");
  });

  it("valor que as escolhas não conhecem mostra 'Indisponível' (nunca o id) e continua removível e contado", () => {
    const filters = filtersWith({
      destination: MISSING,
      creatorId: "user-sumiu",
      itemId: MISSING,
    });
    const pills = activeRequestFilters(filters, choices);
    expect(pills.map((pill) => pill.value)).toEqual([
      "Indisponível",
      "Indisponível",
      "Indisponível",
    ]);
    expect(pills.map((pill) => pill.ariaLabel)).toEqual([
      "Remover filtro Destino: Indisponível",
      "Remover filtro Quem criou: Indisponível",
      "Remover filtro Item: Indisponível",
    ]);
    expect(activeRequestFilterCount(filters)).toBe(3);
  });

  it("nome muito longo passa inteiro (o corte é do CSS da pílula)", () => {
    const longName = "Bruno Teste ".repeat(12).trim();
    const [pill] = activeRequestFilters(
      filtersWith({ creatorId: "user-longo" }),
      {
        ...choices,
        creators: [{ id: "user-longo", name: longName }],
      },
    );
    expect(pill?.value).toBe(longName);
    expect(pill?.ariaLabel).toBe(`Remover filtro Quem criou: ${longName}`);
  });

  it("sem escolhas nenhuma (listas vazias) ainda devolve uma pílula por filtro, sem lançar", () => {
    const empty: RequestFilterChoices = {
      destinations: [],
      creators: [],
      items: [],
      allSectors: true,
    };
    expect(activeRequestFilters(EVERYTHING, empty)).toHaveLength(7);
  });

  it("não muta os filtros nem as escolhas", () => {
    const filters = structuredClone(EVERYTHING);
    const beforeChoices = structuredClone(choices);
    activeRequestFilters(filters, choices);
    expect(filters).toEqual(EVERYTHING);
    expect(choices).toEqual(beforeChoices);
  });
});

describe("o reset de cada pílula", () => {
  it.each([
    "status",
    "stale",
    "destination",
    "period",
    "delivery",
    "creator",
    "item",
  ] as const)("remover %s tira só ela: as outras seis ficam", (key) => {
    const pill = activeRequestFilters(EVERYTHING, choices).find(
      (entry) => entry.key === key,
    );
    expect(pill).toBeDefined();
    const next = { ...EVERYTHING, ...pill?.reset };
    const keys = activeRequestFilters(next, choices).map((entry) => entry.key);
    expect(keys).not.toContain(key);
    expect(keys).toHaveLength(6);
    expect(activeRequestFilterCount(next)).toBe(6);
  });

  it("o período volta com as datas zeradas, e a entrega também", () => {
    const pills = activeRequestFilters(EVERYTHING, choices);
    const period = pills.find((pill) => pill.key === "period");
    const delivery = pills.find((pill) => pill.key === "delivery");
    expect(period?.reset).toEqual({ period: "all", from: null, to: null });
    expect(delivery?.reset).toEqual({
      delivery: { period: "all", from: null, to: null },
    });
  });

  it("o patch só mexe no próprio filtro (visão, busca e limites ficam fora dele)", () => {
    for (const pill of activeRequestFilters(EVERYTHING, choices)) {
      expect(Object.keys(pill.reset)).not.toContain("view");
      expect(Object.keys(pill.reset)).not.toContain("search");
      expect(Object.keys(pill.reset)).not.toContain("page");
      expect(Object.keys(pill.reset)).not.toContain("limits");
    }
  });

  it("na URL: remover mantém a visão, a busca e o setor, tira o filtro e volta à página 1", () => {
    const filters = filtersWith({
      view: "list",
      status: "delivered",
      stale: true,
      search: "rede",
      page: 3,
    });
    const status = activeRequestFilters(filters, choices).find(
      (pill) => pill.key === "status",
    );
    const href = buildRequestsHref(
      resetPaging({ ...filters, ...status?.reset }),
      { sector: "setor-uld" },
    );
    expect(href).toBe(
      "/solicitacoes?visao=lista&parada=1&busca=rede&setor=setor-uld",
    );
  });
});

describe("activeRequestFilterCount", () => {
  it("conta cada filtro uma vez, sem a busca", () => {
    expect(activeRequestFilterCount(filtersWith({ status: "open" }))).toBe(1);
    expect(
      activeRequestFilterCount(
        filtersWith({ status: "open", stale: true, search: "x" }),
      ),
    ).toBe(2);
  });

  it("bate com o número de pílulas", () => {
    const filters = filtersWith({
      status: "cancelled",
      creatorId: "user-ana",
      destination: DESTINATION_OTHER,
    });
    expect(activeRequestFilterCount(filters)).toBe(
      activeRequestFilters(filters, choices).length,
    );
  });
});
