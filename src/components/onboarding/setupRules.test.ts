import { describe, expect, it } from "vitest";

import type { SetupSector } from "@/features/onboarding/snapshot";

import {
  copySourceFor,
  DAY_LINE_LABEL_MIN_MINUTES,
  dayLineBars,
  firstSectorToFill,
  formatShiftMeta,
  formatUnit,
  inviteInitial,
  nextShiftDefaults,
  overlapFormWarning,
  overlapRowNote,
  overlapsOf,
  pickSectorTab,
  shiftsOf,
} from "./setupRules";

const shift = (id: string, name: string, startsAt: string, endsAt: string) => ({
  id,
  name,
  startsAt,
  endsAt,
});

function sector(
  id: string,
  shiftCount: number,
  itemCount: number,
): SetupSector {
  return { id, name: `Setor ${id}`, shiftCount, itemCount, color: "lilac" };
}

describe("dayLineBars (a linha do dia)", () => {
  it("um turno de dia vira uma barra, com posição e largura em % das 24 h", () => {
    const [bar, ...rest] = dayLineBars([
      shift("a", "Turno 1", "06:00", "14:00"),
    ]);

    expect(rest).toEqual([]);
    expect(bar).toEqual({
      shiftId: "a",
      left: 25,
      width: (8 / 24) * 100,
      label: "Turno 1",
    });
  });

  it("um turno que passa da meia-noite vira dois segmentos; o nome fica só no maior", () => {
    const bars = dayLineBars([shift("n", "Noite", "22:00", "06:00")]);

    expect(bars).toHaveLength(2);
    const [late, early] = bars;
    expect(late?.left).toBeCloseTo((22 / 24) * 100);
    expect(late?.width).toBeCloseTo((2 / 24) * 100);
    expect(early?.left).toBe(0);
    expect(early?.width).toBeCloseTo((6 / 24) * 100);
    // O de 6 h é o maior; o de 2 h não leva nome.
    expect(late?.label).toBeNull();
    expect(early?.label).toBe("Noite");
  });

  it("o nome só aparece com o segmento de pelo menos 2 h 30 (o limite vale)", () => {
    expect(DAY_LINE_LABEL_MIN_MINUTES).toBe(150);
    const exact = dayLineBars([shift("a", "Ponte", "10:00", "12:30")]);
    const short = dayLineBars([shift("b", "Ponte", "10:00", "12:29")]);

    expect(exact[0]?.label).toBe("Ponte");
    expect(short[0]?.label).toBeNull();
  });

  it("turno que acaba às 00:00 é uma barra só, até o fim do trilho", () => {
    const [bar, ...rest] = dayLineBars([shift("a", "Tarde", "16:00", "00:00")]);

    expect(rest).toEqual([]);
    expect(bar ? bar.left + bar.width : 0).toBeCloseTo(100);
  });

  it("sem turnos: nada; horário que não lê é ignorado, sem lançar", () => {
    expect(dayLineBars([])).toEqual([]);
    expect(dayLineBars([shift("a", "Ruim", "", "14:00")])).toEqual([]);
  });
});

describe("formatShiftMeta", () => {
  it("horário e duração; passar da meia-noite não muda a conta", () => {
    expect(formatShiftMeta({ startsAt: "06:00", endsAt: "14:00" })).toBe(
      "06:00–14:00 · 8 h",
    );
    expect(formatShiftMeta({ startsAt: "22:00", endsAt: "06:00" })).toBe(
      "22:00–06:00 · 8 h",
    );
    expect(formatShiftMeta({ startsAt: "10:00", endsAt: "10:45" })).toBe(
      "10:00–10:45 · 45 min",
    );
  });
});

describe("sobreposição", () => {
  const others = [
    shift("a", "Turno 1", "06:00", "14:00"),
    shift("b", "Turno 2", "14:00", "22:00"),
  ];

  it("encostar não sobrepõe; sobrepor devolve quem", () => {
    expect(
      overlapsOf({ startsAt: "14:00", endsAt: "14:30" }, others.slice(0, 1)),
    ).toEqual([]);
    const warnings = overlapsOf({ startsAt: "06:00", endsAt: "14:00" }, others);
    expect(warnings.map((warning) => warning.name)).toEqual(["Turno 1"]);
  });

  it("ao editar, o próprio turno não conta contra si", () => {
    expect(
      overlapsOf({ id: "a", startsAt: "06:00", endsAt: "14:00" }, others),
    ).toEqual([]);
  });

  it("horário vazio ou incompleto (o campo ainda em branco) não avisa nem lança", () => {
    expect(overlapsOf({ startsAt: "", endsAt: "14:00" }, others)).toEqual([]);
    expect(overlapsOf({ startsAt: "06:00", endsAt: "" }, others)).toEqual([]);
  });

  it("início igual ao fim não sobrepõe (o formulário recusa esse horário à parte)", () => {
    expect(overlapsOf({ startsAt: "08:00", endsAt: "08:00" }, others)).toEqual(
      [],
    );
  });

  it("o aviso do formulário cita o horário e diz que dá para salvar; o da linha só os nomes", () => {
    const warnings = overlapsOf({ startsAt: "06:00", endsAt: "23:00" }, others);

    expect(overlapFormWarning(warnings)).toBe(
      "Sobrepõe Turno 1 (06:00–14:00) e Turno 2 (14:00–22:00). Dá para salvar assim mesmo.",
    );
    expect(overlapRowNote(warnings)).toBe("Sobrepõe Turno 1 e Turno 2");
  });

  it("sem sobreposição os dois avisos somem", () => {
    expect(overlapFormWarning([])).toBeNull();
    expect(overlapRowNote([])).toBeNull();
  });
});

describe("nextShiftDefaults (o formulário nunca nasce em branco)", () => {
  it("sem turnos: Turno 1, das 06:00 às 14:00", () => {
    expect(nextShiftDefaults([])).toEqual({
      name: "Turno 1",
      startsAt: "06:00",
      endsAt: "14:00",
    });
  });

  it("começa onde o último termina e dura 8 h; passa da meia-noite", () => {
    expect(
      nextShiftDefaults([
        { name: "Turno 1", startsAt: "06:00", endsAt: "14:00" },
        { name: "Turno 2", startsAt: "14:00", endsAt: "22:00" },
      ]),
    ).toEqual({ name: "Turno 3", startsAt: "22:00", endsAt: "06:00" });
  });

  it("o nome não repete um que já existe", () => {
    expect(
      nextShiftDefaults([
        { name: "Turno 2", startsAt: "06:00", endsAt: "14:00" },
      ]).name,
    ).toBe("Turno 3");
  });
});

describe("copySourceFor e pickSectorTab", () => {
  const sectors = [sector("1", 0, 0), sector("2", 3, 0), sector("3", 2, 4)];

  it("a origem da cópia é o primeiro OUTRO setor que tem registros do tipo", () => {
    expect(copySourceFor(sectors, "1", "shifts")?.id).toBe("2");
    expect(copySourceFor(sectors, "1", "items")?.id).toBe("3");
    // O próprio setor nunca é a origem.
    expect(copySourceFor(sectors, "2", "shifts")?.id).toBe("3");
  });

  it("ninguém tem registros: sem origem (o vazio não mostra o botão)", () => {
    expect(
      copySourceFor([sector("1", 0, 0), sector("2", 0, 0)], "1", "shifts"),
    ).toBeNull();
    expect(copySourceFor([sector("1", 5, 5)], "1", "shifts")).toBeNull();
  });

  it("a aba mantém a escolha enquanto o setor existe; senão, o primeiro setor sem registros; senão o primeiro", () => {
    expect(pickSectorTab(sectors, "shifts", "3")).toBe("3");
    expect(pickSectorTab(sectors, "shifts", "sumiu")).toBe("1");
    expect(pickSectorTab(sectors, "items", null)).toBe("1");
    expect(
      firstSectorToFill([sector("a", 1, 1), sector("b", 0, 1)], "shifts"),
    ).toBe("b");
    expect(firstSectorToFill([sector("a", 1, 1)], "shifts")).toBe("a");
  });

  it("sem setores: nenhuma aba", () => {
    expect(pickSectorTab([], "shifts")).toBeNull();
  });
});

describe("shiftsOf e inviteInitial", () => {
  it("filtra os turnos do setor, na ordem em que vieram", () => {
    const rows = [
      {
        id: "1",
        sectorId: "a",
        name: "x",
        startsAt: "06:00",
        endsAt: "14:00",
        sortOrder: 1,
      },
      {
        id: "2",
        sectorId: "b",
        name: "y",
        startsAt: "06:00",
        endsAt: "14:00",
        sortOrder: 1,
      },
      {
        id: "3",
        sectorId: "a",
        name: "z",
        startsAt: "14:00",
        endsAt: "22:00",
        sortOrder: 2,
      },
    ];

    expect(shiftsOf(rows, "a").map((row) => row.id)).toEqual(["1", "3"]);
    expect(shiftsOf(rows, "nenhum")).toEqual([]);
  });

  it("a inicial vem em maiúscula; sem nome, um ponto de interrogação", () => {
    expect(inviteInitial("carla")).toBe("C");
    expect(inviteInitial("  álvaro ")).toBe("Á");
    expect(inviteInitial("")).toBe("?");
    expect(inviteInitial(null)).toBe("?");
  });
});

describe("formatUnit", () => {
  it("a unidade do cadastro vira o rótulo; a outra aparece como foi gravada", () => {
    expect(formatUnit("rolo")).toBe("Rolo");
    expect(formatUnit("kg")).toBe("kg");
    expect(formatUnit("galão")).toBe("galão");
  });
});
