import { describe, expect, it } from "vitest";

import { formatDateTimeAtBR, formatDateTimeBR } from "@/lib/dateTime";

describe("formatDateTimeBR", () => {
  it("formata dia/mês/ano e hora no fuso de São Paulo", () => {
    expect(formatDateTimeBR(new Date("2026-11-28T17:30:00Z"))).toBe(
      "28/11/2026, 14:30",
    );
  });

  it("meia-noite em São Paulo é 03:00 UTC: 00:00 do mesmo dia", () => {
    expect(formatDateTimeBR(new Date("2026-11-28T03:00:00Z"))).toBe(
      "28/11/2026, 00:00",
    );
  });

  it("um minuto antes da meia-noite ainda é o dia anterior", () => {
    expect(formatDateTimeBR(new Date("2026-11-28T02:59:00Z"))).toBe(
      "27/11/2026, 23:59",
    );
  });

  it("vira o ano no fuso de São Paulo, não no UTC", () => {
    expect(formatDateTimeBR(new Date("2027-01-01T02:00:00Z"))).toBe(
      "31/12/2026, 23:00",
    );
  });
});

describe("formatDateTimeAtBR", () => {
  it("separa a data e a hora com 'às', no fuso de São Paulo", () => {
    expect(formatDateTimeAtBR(new Date("2026-11-20T12:00:00.000Z"))).toBe(
      "20/11/2026 às 09:00",
    );
  });

  it("vira o dia em São Paulo, não em UTC", () => {
    expect(formatDateTimeAtBR(new Date("2026-11-21T02:30:00.000Z"))).toBe(
      "20/11/2026 às 23:30",
    );
  });
});
