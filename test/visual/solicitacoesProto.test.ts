import { describe, expect, it } from "vitest";

import {
  FEW_REQUESTS,
  PROTO_REQUESTS,
  protoRequests,
} from "../../scripts/visual/seed/states/solicitacoes";
import {
  REQUEST_DESCRIPTIONS,
  REQUEST_OTHER_DESTINATIONS,
  VISUAL_DESTINATIONS,
} from "../../scripts/visual/vocabulary.mjs";

// O gerador do protótipo (o `ALL` do <script> das cópias), portado: o mesmo `rnd`, as mesmas contas. Os números
// literais abaixo saem de rodar as mesmas fórmulas à parte; se um deles mudar, o porte saiu do protótipo.

const count = <T>(rows: readonly T[], key: (row: T) => string) => {
  const out: Record<string, number> = {};
  for (const row of rows) out[key(row)] = (out[key(row)] ?? 0) + 1;
  return out;
};

describe("protoRequests: o gerador do protótipo", () => {
  const many = protoRequests(PROTO_REQUESTS);

  it("são 76 (as 16 de 'poucas' são as 16 primeiras) e o resultado é sempre o mesmo", () => {
    expect(PROTO_REQUESTS).toBe(76);
    expect(FEW_REQUESTS).toBe(16);
    expect(many).toHaveLength(76);
    expect(protoRequests(76)).toEqual(many);
    expect(protoRequests(16)).toEqual(many.slice(0, 16));
  });

  it("sem nenhuma, a lista é vazia; com uma, é a primeira", () => {
    expect(protoRequests(0)).toEqual([]);
    expect(protoRequests(1)).toEqual(many.slice(0, 1));
  });

  it("76 por status e por setor", () => {
    expect(count(many, (row) => row.status)).toEqual({
      requested: 20,
      in_transit: 16,
      delivered: 33,
      cancelled: 7,
    });
    expect(count(many, (row) => String(row.sectorIndex))).toEqual({
      "0": 19,
      "1": 19,
      "2": 19,
      "3": 19,
    });
    expect(many.map((row) => row.sectorIndex)).toEqual(
      many.map((_, index) => index % 4),
    );
  });

  it("as 16 primeiras: 2 solicitadas, 4 em trânsito, 10 entregues e nenhuma cancelada", () => {
    expect(count(protoRequests(16), (row) => row.status)).toEqual({
      requested: 2,
      in_transit: 4,
      delivered: 10,
    });
  });

  it("os totais de controle: 60 itens e 42 comentários (fora os motivos), 11 'Outro' e 11 no Box 7", () => {
    expect(many.reduce((sum, row) => sum + row.items.length, 0)).toBe(60);
    expect(many.reduce((sum, row) => sum + row.commentCount, 0)).toBe(42);
    expect(many.filter((row) => row.destinationIndex === null)).toHaveLength(
      11,
    );
    expect(many.filter((row) => row.destinationIndex === 4)).toHaveLength(11);
    const few = protoRequests(16);
    expect(few.reduce((sum, row) => sum + row.items.length, 0)).toBe(12);
    expect(few.reduce((sum, row) => sum + row.commentCount, 0)).toBe(15);
    expect(few.filter((row) => row.destinationIndex === 4)).toHaveLength(4);
  });

  it("quem criou: 15 da Ana, 22 do Bruno, 20 da Carla e 19 do Diego", () => {
    expect(count(many, (row) => row.creator)).toEqual({
      ana: 15,
      bruno: 22,
      carla: 20,
      diego: 19,
    });
  });

  it("as primeiras linhas batem com o protótipo (índice 0, 1, 2 e 3)", () => {
    expect(many[0]).toEqual({
      index: 0,
      sectorIndex: 0,
      status: "delivered",
      daysInStatus: 23,
      daysSinceCreated: 25,
      destinationIndex: 2,
      destinationOther: null,
      items: [{ position: 2, quantity: 6 }],
      commentCount: 0,
      description: REQUEST_DESCRIPTIONS[0],
      creator: "carla",
      mover: "carla",
      closer: "ana",
      createdTime: "08:20",
    });
    expect(many[1]).toMatchObject({
      status: "delivered",
      daysInStatus: 24,
      daysSinceCreated: 24,
      destinationIndex: 4,
      items: [],
      commentCount: 3,
      creator: "diego",
      createdTime: "10:33",
      description: REQUEST_DESCRIPTIONS[7],
    });
    expect(many[2]).toMatchObject({
      status: "in_transit",
      daysInStatus: 3,
      daysSinceCreated: 4,
      destinationIndex: 1,
      items: [{ position: 1, quantity: 23 }],
      commentCount: 2,
      creator: "ana",
      createdTime: "13:22",
      description: REQUEST_DESCRIPTIONS[14],
    });
    expect(many[3]).toMatchObject({
      status: "requested",
      daysInStatus: 0,
      daysSinceCreated: 1,
      destinationIndex: 2,
      items: [
        { position: 0, quantity: 16 },
        { position: 1, quantity: 1 },
      ],
      commentCount: 0,
      creator: "diego",
      createdTime: "11:24",
      description: REQUEST_DESCRIPTIONS[3],
    });
  });

  it("limites por linha: dias, quantidade, itens do setor, destino, horário, comentários", () => {
    for (const row of many) {
      const open = row.status === "requested" || row.status === "in_transit";
      expect(row.daysSinceCreated).toBeGreaterThanOrEqual(row.daysInStatus);
      expect(row.daysInStatus).toBeGreaterThanOrEqual(0);
      expect(row.daysInStatus).toBeLessThan(open ? 7 : 46);
      expect(row.daysSinceCreated - row.daysInStatus).toBeLessThan(
        open ? 2 : 5,
      );
      expect(row.createdTime).toMatch(/^(0[6-9]|1\d):[0-5]\d$/);
      expect(row.commentCount).toBeGreaterThanOrEqual(0);
      expect(row.commentCount).toBeLessThanOrEqual(3);
      if (row.status === "cancelled") expect(row.commentCount).toBe(0);
      // O ULD (setor 0) tem 3 itens; nos outros, os dois primeiros.
      const positions = row.items.map((line) => line.position);
      expect(positions).toEqual([...positions].sort());
      for (const position of positions) {
        expect(position).toBeLessThan(row.sectorIndex === 0 ? 3 : 2);
      }
      for (const line of row.items) {
        expect(line.quantity).toBeGreaterThanOrEqual(1);
        expect(line.quantity).toBeLessThanOrEqual(30);
      }
      // O destino é exatamente um: o da lista (0 a 4) ou o texto do "Outro".
      if (row.destinationIndex === null) {
        expect(REQUEST_OTHER_DESTINATIONS).toContain(row.destinationOther);
      } else {
        expect(row.destinationOther).toBeNull();
        expect(row.destinationIndex).toBeGreaterThanOrEqual(0);
        expect(row.destinationIndex).toBeLessThan(VISUAL_DESTINATIONS.length);
      }
      expect(REQUEST_DESCRIPTIONS).toContain(row.description);
    }
  });

  it("o 'Outro' alterna os dois textos pelo índice (i % 2)", () => {
    for (const row of many) {
      if (row.destinationIndex === null) {
        expect(row.destinationOther).toBe(
          REQUEST_OTHER_DESTINATIONS[row.index % 2],
        );
      }
    }
  });
});
