import { describe, expect, it } from "vitest";

import { formatLastAccess } from "./lastAccess";

// São Paulo é UTC-3 o ano todo (sem horário de verão desde 2019): 07:12 em SP = 10:12 UTC.
const NOW = new Date("2026-11-24T15:00:00.000Z"); // 24/11/2026, 12:00 em SP

function last(updatedAt: string, now: Date = NOW): string {
  return formatLastAccess({
    updatedAt: new Date(updatedAt),
    now,
    current: false,
  });
}

describe("formatLastAccess: a sessão atual", () => {
  it("é sempre 'Ativa agora', qualquer que seja a data", () => {
    for (const updatedAt of [
      NOW,
      new Date("2020-01-01T00:00:00.000Z"),
      new Date("2030-01-01T00:00:00.000Z"),
    ]) {
      expect(formatLastAccess({ updatedAt, now: NOW, current: true })).toBe(
        "Ativa agora",
      );
    }
  });
});

describe("formatLastAccess: hoje, ontem e antes", () => {
  it("mesmo dia: 'hoje às' com a hora de São Paulo", () => {
    expect(last("2026-11-24T10:12:00.000Z")).toBe(
      "Último acesso hoje às 07:12",
    );
  });

  it("dia anterior: 'ontem às'", () => {
    expect(last("2026-11-24T01:40:00.000Z")).toBe(
      "Último acesso ontem às 22:40",
    ); // 23/11, 22:40 em SP
  });

  it("dois dias ou mais: a data completa no formato brasileiro", () => {
    expect(last("2026-11-22T17:05:00.000Z")).toBe(
      "Último acesso 22/11/2026 às 14:05",
    );
    expect(last("2026-01-03T12:00:00.000Z")).toBe(
      "Último acesso 03/01/2026 às 09:00",
    );
  });

  it("passa de ano: ontem é 31/12 e antes disso traz o ano", () => {
    const newYear = new Date("2027-01-01T15:00:00.000Z");
    expect(last("2026-12-31T20:00:00.000Z", newYear)).toBe(
      "Último acesso ontem às 17:00",
    );
    expect(last("2026-12-30T20:00:00.000Z", newYear)).toBe(
      "Último acesso 30/12/2026 às 17:00",
    );
  });
});

describe("formatLastAccess: a virada do dia no fuso de São Paulo", () => {
  it("23:30 em SP é 02:30 UTC do dia seguinte: ainda é 'hoje' para quem olha às 23:50 em SP", () => {
    const updatedAt = "2026-11-25T02:30:00.000Z"; // 24/11, 23:30 em SP
    const now = new Date("2026-11-25T02:50:00.000Z"); // 24/11, 23:50 em SP
    expect(last(updatedAt, now)).toBe("Último acesso hoje às 23:30");
  });

  it("o mesmo instante, visto depois da meia-noite de SP, passa a ser 'ontem' (e UTC ainda diz o mesmo dia)", () => {
    const updatedAt = "2026-11-25T02:30:00.000Z"; // 24/11, 23:30 em SP
    const now = new Date("2026-11-25T03:05:00.000Z"); // 25/11, 00:05 em SP
    expect(last(updatedAt, now)).toBe("Último acesso ontem às 23:30");
  });

  it("00:00 em SP (03:00 UTC) já é o dia novo", () => {
    const now = new Date("2026-11-25T14:00:00.000Z");
    expect(last("2026-11-25T03:00:00.000Z", now)).toBe(
      "Último acesso hoje às 00:00",
    );
    expect(last("2026-11-25T02:59:00.000Z", now)).toBe(
      "Último acesso ontem às 23:59",
    );
  });

  it("a hora nunca sai como 24:xx na meia-noite", () => {
    expect(last("2026-11-24T03:00:00.000Z")).toBe(
      "Último acesso hoje às 00:00",
    );
  });
});

describe("formatLastAccess: data no futuro (relógio torto)", () => {
  it("conta como hoje, mesmo dias à frente", () => {
    expect(last("2026-11-24T20:00:00.000Z")).toBe(
      "Último acesso hoje às 17:00",
    );
    expect(last("2026-12-30T20:00:00.000Z")).toBe(
      "Último acesso hoje às 17:00",
    );
  });
});
