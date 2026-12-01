import { describe, expect, it } from "vitest";

import {
  ALL_VALUE,
  itemOptions,
  SITUATION_OPTIONS,
  shiftOptions,
} from "./historyOptions";

const SHIFT_A = "11111111-1111-4111-8111-111111111111";
const SHIFT_B = "22222222-2222-4222-8222-222222222222";
const ITEM_A = "44444444-4444-4444-8444-444444444444";
const ITEM_B = "55555555-5555-4555-8555-555555555555";

describe("SITUATION_OPTIONS", () => {
  it("oito situações, 'Todas' primeiro, na ordem da barra e da folha", () => {
    expect(SITUATION_OPTIONS.map((option) => option.value)).toEqual([
      "all",
      "delivered",
      "expected",
      "awaiting",
      "confirmed",
      "unconfirmed",
      "missing",
      "corrected",
    ]);
    expect(SITUATION_OPTIONS[0]).toEqual({ value: "all", label: "Todas" });
    expect(SITUATION_OPTIONS.map((option) => option.label)).toEqual([
      "Todas",
      "Entregues",
      "Esperadas",
      "Aguardando",
      "Confirmada",
      "Não confirmada",
      "Sem passagem",
      "Corrigida",
    ]);
  });
});

describe("shiftOptions", () => {
  it("'Todos os turnos' vem primeiro, com o valor ALL_VALUE", () => {
    const options = shiftOptions([
      { id: SHIFT_A, name: "Turno Manhã", startsAt: "06:00", endsAt: "14:00" },
    ]);
    expect(options).toEqual([
      { value: ALL_VALUE, label: "Todos os turnos" },
      { value: SHIFT_A, label: "Turno Manhã" },
    ]);
  });

  it("turno inativo ganha '(inativo)'; sem o campo active conta como ativo", () => {
    const options = shiftOptions([
      { id: SHIFT_A, name: "Turno Manhã", startsAt: "06:00", endsAt: "14:00" },
      {
        id: SHIFT_B,
        name: "Turno Noite",
        startsAt: "22:00",
        endsAt: "06:00",
        active: false,
      },
    ]);
    expect(options.map((option) => option.label)).toEqual([
      "Todos os turnos",
      "Turno Manhã",
      "Turno Noite (inativo)",
    ]);
  });

  it("sem turnos devolve só 'Todos os turnos'", () => {
    expect(shiftOptions([])).toEqual([
      { value: ALL_VALUE, label: "Todos os turnos" },
    ]);
  });
});

describe("itemOptions", () => {
  it("'Todos os itens' primeiro e 'Nome (unidade)' nos demais", () => {
    expect(
      itemOptions([
        { id: ITEM_A, name: "Cinta azul", unit: "unidade", active: true },
      ]),
    ).toEqual([
      { value: ALL_VALUE, label: "Todos os itens" },
      { value: ITEM_A, label: "Cinta azul (unidade)" },
    ]);
  });

  it("item inativo termina com '(inativo)' depois da unidade", () => {
    const options = itemOptions([
      { id: ITEM_A, name: "Cinta azul", unit: "unidade", active: true },
      {
        id: ITEM_B,
        name: "Lona longa de nome muito extenso",
        unit: "rolo",
        active: false,
      },
    ]);
    expect(options.at(-1)).toEqual({
      value: ITEM_B,
      label: "Lona longa de nome muito extenso (rolo) (inativo)",
    });
  });

  it("sem itens devolve só 'Todos os itens'", () => {
    expect(itemOptions([])).toEqual([
      { value: ALL_VALUE, label: "Todos os itens" },
    ]);
  });
});
