import { describe, expect, it } from "vitest";

import {
  CANCEL_REASON_MAX_LENGTH,
  COMMENT_MAX_LENGTH,
  DESCRIPTION_MAX_LENGTH,
  DESTINATION_OTHER_MAX_LENGTH,
} from "@/features/requests/limits";
import { SECTOR_COLORS } from "@/features/sectors/colors";
import { REQUEST_STATUSES } from "@/lib/requestStatuses";
import { findForbidden, loadNamesList } from "../../scripts/visual/names.mjs";
import {
  REQUEST_COMMENTS,
  REQUEST_DESCRIPTIONS,
  REQUEST_OTHER_DESTINATIONS,
  REQUEST_REASONS,
  VISUAL_DESTINATIONS,
  VISUAL_ITEMS,
  VISUAL_PASSWORD,
  VISUAL_PEOPLE,
  VISUAL_SECTORS,
  VISUAL_SHIFTS,
  VISUAL_TEXTS,
} from "../../scripts/visual/vocabulary.mjs";

// Guarda do vocabulário inventado do mundo visual (spec §5.4): só pessoas fictícias,
// @example.com, cores da paleta e nada repetido.

/** Todos os textos do vocabulário, para conferir que nenhum está vazio. */
function allStrings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (value && typeof value === "object") {
    return Object.values(value).flatMap((inner) => allStrings(inner));
  }
  return [];
}

const VOCABULARY = {
  VISUAL_PEOPLE,
  VISUAL_PASSWORD,
  VISUAL_SECTORS,
  VISUAL_SHIFTS,
  VISUAL_ITEMS,
  VISUAL_DESTINATIONS,
  VISUAL_TEXTS,
  REQUEST_DESCRIPTIONS,
  REQUEST_COMMENTS,
  REQUEST_OTHER_DESTINATIONS,
  REQUEST_REASONS,
};

describe("pessoas", () => {
  it("são as quatro fictícias: a Ana admin e três operadores", () => {
    expect(Object.keys(VISUAL_PEOPLE)).toEqual([
      "ana",
      "bruno",
      "carla",
      "diego",
    ]);
    expect(VISUAL_PEOPLE.ana.role).toBe("admin");
    for (const key of ["bruno", "carla", "diego"] as const) {
      expect(VISUAL_PEOPLE[key].role).toBe("operator");
    }
  });

  it("e-mail <nome>.teste@example.com e nome terminado em ' Teste', sem repetir", () => {
    const people = Object.entries(VISUAL_PEOPLE);
    for (const [key, person] of people) {
      expect(person.email).toBe(`${key}.teste@example.com`);
      expect(person.name.endsWith(" Teste")).toBe(true);
    }
    expect(new Set(people.map(([, p]) => p.email)).size).toBe(4);
    expect(new Set(people.map(([, p]) => p.name)).size).toBe(4);
  });

  it("a senha é a do E2E", () => {
    expect(VISUAL_PASSWORD).toBe("senha-de-teste-123");
  });
});

describe("setores, turnos, itens e destinos", () => {
  it("quatro setores com cor da paleta, sem repetir nome nem cor", () => {
    expect(VISUAL_SECTORS.map((s) => s.name)).toEqual([
      "ULD",
      "Carga",
      "Operações",
      "Rampa",
    ]);
    for (const sector of VISUAL_SECTORS) {
      expect(SECTOR_COLORS).toContain(sector.color);
    }
    expect(new Set(VISUAL_SECTORS.map((s) => s.color)).size).toBe(4);
  });

  it("em ordem alfabética, o ULD continua o quarto", () => {
    const sorted = VISUAL_SECTORS.map((s) => s.name).sort((a, b) =>
      a.localeCompare(b, "pt-BR"),
    );
    expect(sorted.indexOf("ULD")).toBe(3);
  });

  it("três turnos com HH:MM válido; o 3 atravessa a meia-noite", () => {
    expect(VISUAL_SHIFTS.map((s) => s.name)).toEqual([
      "Turno 1",
      "Turno 2",
      "Turno 3",
    ]);
    for (const turn of VISUAL_SHIFTS) {
      expect(turn.startsAt).toMatch(/^([01]\d|2[0-3]):[0-5]\d$/);
      expect(turn.endsAt).toMatch(/^([01]\d|2[0-3]):[0-5]\d$/);
    }
    const last = VISUAL_SHIFTS[2];
    expect(last && last.endsAt < last.startsAt).toBe(true);
  });

  it("nove itens, um grupo por setor, sem repetir dentro do setor; o Stretch é do ULD", () => {
    expect(Object.keys(VISUAL_ITEMS)).toEqual(
      VISUAL_SECTORS.map((s) => s.name),
    );
    const items = Object.values(VISUAL_ITEMS);
    expect(items.flat()).toHaveLength(9);
    for (const group of items) expect(new Set(group).size).toBe(group.length);
    expect(VISUAL_ITEMS.ULD).toContain("Stretch");
  });

  it("cinco destinos sem repetir; todo destino dos textos existe", () => {
    expect(VISUAL_DESTINATIONS).toHaveLength(5);
    expect(new Set(VISUAL_DESTINATIONS).size).toBe(5);
    const used = [
      ...VISUAL_TEXTS.staleRequests.map((r) => r.destination),
      VISUAL_TEXTS.recentRequests.destination,
      ...VISUAL_TEXTS.historyRequests.map((r) => r.destination),
    ];
    for (const destination of used)
      expect(VISUAL_DESTINATIONS).toContain(destination);
  });
});

describe("textos", () => {
  it("três paradas e cinco do histórico, com status válidos e uma cancelada", () => {
    expect(VISUAL_TEXTS.staleRequests).toHaveLength(3);
    expect(VISUAL_TEXTS.historyRequests).toHaveLength(5);
    for (const entry of VISUAL_TEXTS.historyRequests) {
      expect(REQUEST_STATUSES).toContain(entry.status);
    }
    expect(
      VISUAL_TEXTS.historyRequests.filter((r) => r.status === "cancelled"),
    ).toHaveLength(1);
    expect(VISUAL_TEXTS.recentRequests.descriptionPrefix).toBe(
      "Pedido recente",
    );
  });

  it("a correção vai do texto antigo para o de ocorrências, que são diferentes", () => {
    expect(VISUAL_TEXTS.history.correctionOld).not.toBe(
      VISUAL_TEXTS.history.occurrences,
    );
  });

  it("a observação do recebimento e o motivo da contagem (Passagem de turno) são textos próprios, sem repetir os outros", () => {
    const { history } = VISUAL_TEXTS;
    expect(history.receiptNote).toBe("Conferido com a doca norte.");
    expect(history.countReason).toBe("Contagem refeita com a doca");
    const others = [
      history.occurrences,
      history.nextShift,
      history.note,
      history.correctionOld,
      history.correctionReason,
    ];
    expect(others).not.toContain(history.receiptNote);
    expect(others).not.toContain(history.countReason);
    expect(history.receiptNote).not.toBe(history.countReason);
  });

  it("nenhum texto vazio nem só de espaços", () => {
    const strings = allStrings(VOCABULARY);
    expect(strings.length).toBeGreaterThan(40);
    for (const text of strings) expect(text.trim()).not.toBe("");
  });

  it("é imutável", () => {
    expect(Object.isFrozen(VISUAL_PEOPLE)).toBe(true);
    expect(Object.isFrozen(VISUAL_PEOPLE.ana)).toBe(true);
    expect(Object.isFrozen(VISUAL_ITEMS.ULD)).toBe(true);
    expect(Object.isFrozen(VISUAL_TEXTS.staleRequests[0])).toBe(true);
  });
});

describe("textos das solicitações do gerador (Solicitações)", () => {
  const LISTS = [
    REQUEST_DESCRIPTIONS,
    REQUEST_COMMENTS,
    REQUEST_OTHER_DESTINATIONS,
    REQUEST_REASONS,
  ];

  it("18 descrições, 6 comentários, 2 destinos de texto livre e 2 motivos, sem repetir dentro de cada lista", () => {
    expect(REQUEST_DESCRIPTIONS).toHaveLength(18);
    expect(REQUEST_COMMENTS).toHaveLength(6);
    expect(REQUEST_OTHER_DESTINATIONS).toHaveLength(2);
    expect(REQUEST_REASONS).toHaveLength(2);
    for (const list of LISTS) {
      expect(new Set(list).size).toBe(list.length);
    }
  });

  it("cada texto cabe no limite do app e não é só espaço", () => {
    const limits = [
      [REQUEST_DESCRIPTIONS, DESCRIPTION_MAX_LENGTH],
      [REQUEST_COMMENTS, COMMENT_MAX_LENGTH],
      [REQUEST_OTHER_DESTINATIONS, DESTINATION_OTHER_MAX_LENGTH],
      [REQUEST_REASONS, CANCEL_REASON_MAX_LENGTH],
    ] as const;
    for (const [list, max] of limits) {
      for (const text of list) {
        expect(text.trim()).not.toBe("");
        expect(text.length).toBeLessThanOrEqual(max);
      }
    }
  });

  it("o primeiro motivo é o cancelReason do mundo; o destino de texto livre nunca repete um destino da lista", () => {
    expect(REQUEST_REASONS[0]).toBe(VISUAL_TEXTS.cancelReason);
    for (const other of REQUEST_OTHER_DESTINATIONS) {
      expect(VISUAL_DESTINATIONS).not.toContain(other);
    }
  });

  it("as quatro listas são imutáveis", () => {
    for (const list of LISTS) {
      expect(Object.isFrozen(list)).toBe(true);
    }
  });
});

// A lista de verdade mora em .git/sdd e só existe na máquina do controlador: no
// CI o caso é pulado. O relatório leva só os números das linhas, nunca o termo.
const namesList = loadNamesList();

describe("vocabulário contra a lista de nomes proibidos", () => {
  it.skipIf(namesList === null)(
    "nenhum termo da lista aparece no vocabulário",
    () => {
      const text = allStrings(VOCABULARY).join("\n");
      const hits = findForbidden(text, namesList ?? { terms: [], allowed: [] });
      expect(
        hits.map(
          (hit) => `linha ${hit.line} do texto, linha ${hit.listLine} da lista`,
        ),
      ).toEqual([]);
    },
  );

  // Um texto inventado que é o começo de uma frase do protótipo é a mesma frase
  // com um final diferente: o pixel e a lista de nomes não distinguem. O relatório
  // leva só o número da linha da lista, nunca o termo.
  it.skipIf(namesList === null)(
    "nenhum texto do vocabulário é o começo de um termo da lista",
    () => {
      const fold = (text: string) =>
        text
          .normalize("NFD")
          .replace(/\p{M}/gu, "")
          .toLowerCase()
          .replace(/\s+/g, " ")
          .trim();
      const strings = allStrings(VOCABULARY).map(fold);
      const lines = (namesList?.terms ?? [])
        .filter((term) =>
          strings.some(
            (text) =>
              text.split(" ").length > 1 &&
              term.value.startsWith(text) &&
              term.value.length > text.length,
          ),
        )
        .map((term) => `linha ${term.listLine} da lista`);
      expect(lines).toEqual([]);
    },
  );
});
