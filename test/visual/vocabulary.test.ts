import { describe, expect, it } from "vitest";
import { UNIT_MAX_LENGTH } from "@/features/admin/itemOptions";
import { NAME_MAX_LENGTH } from "@/features/admin/names";
import { ADMIN_INVITE_LABEL_MAX_LENGTH } from "@/features/invites/adminInvite";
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
  DASHBOARD_ITEMS,
  DETAIL_REQUESTS,
  REQUEST_COMMENTS,
  REQUEST_DESCRIPTIONS,
  REQUEST_OTHER_DESTINATIONS,
  REQUEST_REASONS,
  TWEAKS_TEXTS,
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
  DETAIL_REQUESTS,
  TWEAKS_TEXTS,
  DASHBOARD_ITEMS,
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

describe("solicitações do detalhe (DETAIL_REQUESTS)", () => {
  const entries = Object.entries(DETAIL_REQUESTS);
  const STAMP = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/;
  const at = (value: string) =>
    new Date(`${value.replace(" ", "T")}:00-03:00`).getTime();

  it("são as quatro do protótipo, na ordem: separação, parada, entregue e cancelada", () => {
    expect(Object.keys(DETAIL_REQUESTS)).toEqual([
      "separacao",
      "parada",
      "entregue",
      "cancelada",
    ]);
  });

  it("status válido, setor e criador do mundo, e toda pessoa é uma das quatro", () => {
    const sectors = VISUAL_SECTORS.map((s) => s.name);
    const people = Object.keys(VISUAL_PEOPLE);
    expect(entries.map(([, r]) => r.status)).toEqual([
      "in_transit",
      "requested",
      "delivered",
      "cancelled",
    ]);
    for (const [key, request] of entries) {
      expect(REQUEST_STATUSES, key).toContain(request.status);
      expect(sectors, key).toContain(request.sector);
      expect(people, key).toContain(request.createdBy);
      for (const event of request.events)
        expect(people, key).toContain(event.by);
      for (const comment of request.comments)
        expect(people, key).toContain(comment.by);
      // A Ana confirma a passagem de origem no seed: quem cria nunca é ela.
      expect(request.createdBy, key).not.toBe("ana");
    }
  });

  it("o destino é o da lista OU o texto do Outro, nunca os dois nem nenhum", () => {
    for (const [key, request] of entries) {
      expect(
        (request.destination === null) !== (request.destinationOther === null),
        key,
      ).toBe(true);
      if (request.destination !== null) {
        expect(VISUAL_DESTINATIONS, key).toContain(request.destination);
      }
      if (request.destinationOther !== null) {
        expect(REQUEST_OTHER_DESTINATIONS, key).toContain(
          request.destinationOther,
        );
        expect(request.destinationOther.length, key).toBeLessThanOrEqual(
          DESTINATION_OTHER_MAX_LENGTH,
        );
      }
    }
    expect(DETAIL_REQUESTS.entregue.destinationOther).toBe(
      REQUEST_OTHER_DESTINATIONS[0],
    );
  });

  it("a descrição cabe no limite, não é só espaço e a de separação tem duas linhas", () => {
    for (const [key, request] of entries) {
      expect(request.description.trim(), key).not.toBe("");
      expect(request.description.length, key).toBeLessThanOrEqual(
        DESCRIPTION_MAX_LENGTH,
      );
    }
    expect(DETAIL_REQUESTS.separacao.description).toContain("\n");
  });

  it("os itens são do cadastro do setor, com quantidade inteira maior que zero e unidade", () => {
    for (const [key, request] of entries) {
      const catalog = VISUAL_ITEMS[request.sector] ?? [];
      for (const line of request.items) {
        expect(catalog, key).toContain(line.name);
        expect(Number.isInteger(line.quantity), key).toBe(true);
        expect(line.quantity, key).toBeGreaterThan(0);
        expect(line.unit.trim(), key).not.toBe("");
      }
      // Na ordem do cadastro: é a ordem que o app lista (por `item.sortOrder`).
      const order = request.items.map((line) => catalog.indexOf(line.name));
      expect(order, key).toEqual([...order].sort((a, b) => a - b));
    }
    expect(DETAIL_REQUESTS.separacao.items.map((i) => i.name)).toEqual([
      "Rede de proteção",
      "Stretch",
      "Cinta azul",
    ]);
    expect(DETAIL_REQUESTS.separacao.items[1]).toEqual({
      name: "Stretch",
      quantity: 2,
      unit: "rolo",
    });
    expect(DETAIL_REQUESTS.cancelada.items).toEqual([]);
  });

  it("as datas são AAAA-MM-DD HH:MM; a linha do tempo anda para a frente e termina no status", () => {
    for (const [key, request] of entries) {
      expect(request.createdAt, key).toMatch(STAMP);
      let previous = at(request.createdAt);
      for (const event of request.events) {
        expect(event.at, key).toMatch(STAMP);
        expect(REQUEST_STATUSES, key).toContain(event.to);
        expect(at(event.at), key).toBeGreaterThan(previous);
        previous = at(event.at);
      }
      const last = request.events.at(-1)?.to ?? "requested";
      expect(last, key).toBe(request.status);
    }
  });

  it("só o cancelamento leva motivo, e é o segundo motivo do vocabulário, dentro do limite", () => {
    for (const [key, request] of entries) {
      for (const event of request.events) {
        expect(event.reason !== undefined, key).toBe(event.to === "cancelled");
      }
    }
    expect(DETAIL_REQUESTS.cancelada.events).toEqual([
      expect.objectContaining({ to: "cancelled", reason: REQUEST_REASONS[1] }),
    ]);
    expect((REQUEST_REASONS[1] ?? "").length).toBeLessThanOrEqual(
      CANCEL_REASON_MAX_LENGTH,
    );
  });

  it("os comentários andam para a frente depois da criação e cabem no limite; a de separação tem 7 (o protótipo mostra 4)", () => {
    for (const [key, request] of entries) {
      let previous = at(request.createdAt);
      for (const comment of request.comments) {
        expect(comment.at, key).toMatch(STAMP);
        expect(at(comment.at), key).toBeGreaterThanOrEqual(previous);
        previous = at(comment.at);
        expect(comment.body.trim(), key).not.toBe("");
        expect(comment.body.length, key).toBeLessThanOrEqual(
          COMMENT_MAX_LENGTH,
        );
      }
    }
    expect(DETAIL_REQUESTS.separacao.comments).toHaveLength(7);
    expect(DETAIL_REQUESTS.parada.comments).toEqual([]);
    expect(DETAIL_REQUESTS.entregue.comments).toHaveLength(1);
    // O último comentário da de separação é da Ana, às 11:48 de 26/11: o "Apagar" que os pares clicam.
    expect(DETAIL_REQUESTS.separacao.comments.at(-1)).toMatchObject({
      by: "ana",
      at: "2026-11-26 11:48",
    });
  });

  it("só a de separação (a aberta que mudou há 2 dias) não está parada; a parada é a única aberta há 3 dias ou mais", () => {
    const stale = entries
      .filter(
        ([, r]) =>
          (r.status === "requested" || r.status === "in_transit") &&
          r.daysInStatus >= 3,
      )
      .map(([key]) => key);
    expect(stale).toEqual(["parada"]);
    expect(entries.map(([, r]) => r.daysInStatus)).toEqual([2, 4, 4, 6]);
  });

  it("a origem é um turno do vocabulário: só a de separação e a cancelada têm", () => {
    const turns = VISUAL_SHIFTS.map((s) => s.name);
    expect(DETAIL_REQUESTS.parada.origin).toBeNull();
    expect(DETAIL_REQUESTS.entregue.origin).toBeNull();
    expect(DETAIL_REQUESTS.separacao.origin).toEqual({
      shift: "Turno 3",
      date: "2026-11-25",
    });
    expect(DETAIL_REQUESTS.cancelada.origin).toEqual({
      shift: "Turno 1",
      date: "2026-11-20",
    });
    expect(DETAIL_REQUESTS.cancelada.sector).toBe("Carga");
    for (const [key, request] of entries) {
      if (request.origin) expect(turns, key).toContain(request.origin.shift);
    }
  });

  it("é imutável, até as linhas", () => {
    expect(Object.isFrozen(DETAIL_REQUESTS)).toBe(true);
    expect(Object.isFrozen(DETAIL_REQUESTS.separacao)).toBe(true);
    expect(Object.isFrozen(DETAIL_REQUESTS.separacao.items[0])).toBe(true);
    expect(Object.isFrozen(DETAIL_REQUESTS.separacao.events[0])).toBe(true);
    expect(Object.isFrozen(DETAIL_REQUESTS.separacao.comments[0])).toBe(true);
  });

  it("o completeRequest da F antiga saiu do VISUAL_TEXTS", () => {
    expect("completeRequest" in VISUAL_TEXTS).toBe(false);
  });
});

describe("textos dos estados cheio dos cadastros e da Conta (TWEAKS_TEXTS)", () => {
  const lower = (names: readonly string[]) => names.map((n) => n.toLowerCase());

  it("as contagens que fazem a segunda página existir (50 por página no admin)", () => {
    expect(TWEAKS_TEXTS.destinations).toHaveLength(63);
    expect(TWEAKS_TEXTS.sectors).toHaveLength(54);
    expect(TWEAKS_TEXTS.shifts).toHaveLength(56);
    expect(TWEAKS_TEXTS.items.names).toHaveLength(56);
    expect(TWEAKS_TEXTS.people).toHaveLength(58);
    expect(TWEAKS_TEXTS.inviteLabels).toHaveLength(56);
    expect(TWEAKS_TEXTS.passkeys).toHaveLength(8);
    // Com o que o mundo já tem, cada lista passa de 50.
    expect(
      VISUAL_DESTINATIONS.length + TWEAKS_TEXTS.destinations.length,
    ).toBeGreaterThan(50);
    expect(VISUAL_SECTORS.length + TWEAKS_TEXTS.sectors.length).toBeGreaterThan(
      50,
    );
    expect(VISUAL_SHIFTS.length + TWEAKS_TEXTS.shifts.length).toBeGreaterThan(
      50,
    );
    expect(VISUAL_PEOPLE.ana && 4 + TWEAKS_TEXTS.people.length).toBeGreaterThan(
      50,
    );
  });

  it("cada nome cabe no limite do app e nenhum se repete (nem em caixa diferente), nem com os do mundo", () => {
    const lists = [
      [TWEAKS_TEXTS.destinations, VISUAL_DESTINATIONS],
      [TWEAKS_TEXTS.sectors, VISUAL_SECTORS.map((s) => s.name)],
      [TWEAKS_TEXTS.shifts, VISUAL_SHIFTS.map((s) => s.name)],
      [TWEAKS_TEXTS.items.names, Object.values(VISUAL_ITEMS).flat()],
    ] as const;
    for (const [extra, base] of lists) {
      expect(new Set(lower(extra)).size).toBe(extra.length);
      for (const name of extra) {
        expect(name.trim()).toBe(name);
        expect([...name].length).toBeLessThanOrEqual(NAME_MAX_LENGTH);
        expect(lower(base)).not.toContain(name.toLowerCase());
      }
    }
  });

  it("os comprimentos variam de verdade em cada lista (pelo menos 25 caracteres de diferença)", () => {
    for (const list of [
      TWEAKS_TEXTS.destinations,
      TWEAKS_TEXTS.sectors,
      TWEAKS_TEXTS.shifts,
      TWEAKS_TEXTS.items.names,
      TWEAKS_TEXTS.people.map((p) => p.name),
      TWEAKS_TEXTS.inviteLabels,
      TWEAKS_TEXTS.passkeys,
    ]) {
      const sizes = list.map((text) => [...text].length);
      expect(Math.max(...sizes) - Math.min(...sizes)).toBeGreaterThanOrEqual(
        25,
      );
    }
  });

  it("as pessoas: nome terminado em Teste e e-mail @example.com, sem repetir nem colidir com as quatro do mundo", () => {
    const mine = TWEAKS_TEXTS.people;
    for (const person of mine) {
      expect(person.name.endsWith(" Teste")).toBe(true);
      expect(person.email).toMatch(/^[a-z]+.[a-z]+.teste@example.com$/);
    }
    expect(new Set(mine.map((p) => p.email)).size).toBe(mine.length);
    expect(new Set(mine.map((p) => p.name)).size).toBe(mine.length);
    const world = Object.values(VISUAL_PEOPLE);
    for (const person of world) {
      expect(mine.map((p) => p.email)).not.toContain(person.email);
      expect(mine.map((p) => p.name)).not.toContain(person.name);
    }
  });

  it("o nome de referência do convite cabe em 80, a unidade em 20 e a de texto livre mais comprida tem os 20", () => {
    for (const label of TWEAKS_TEXTS.inviteLabels) {
      expect([...label].length).toBeLessThanOrEqual(
        ADMIN_INVITE_LABEL_MAX_LENGTH,
      );
    }
    const units = TWEAKS_TEXTS.items.units;
    expect(new Set(units).size).toBe(units.length);
    for (const unit of units) {
      expect([...unit].length).toBeLessThanOrEqual(UNIT_MAX_LENGTH);
    }
    expect(Math.max(...units.map((u) => [...u].length))).toBe(UNIT_MAX_LENGTH);
  });

  it("as passkeys têm nomes que não se repetem", () => {
    expect(new Set(TWEAKS_TEXTS.passkeys).size).toBe(
      TWEAKS_TEXTS.passkeys.length,
    );
  });

  it("é imutável, até as listas e as pessoas", () => {
    expect(Object.isFrozen(TWEAKS_TEXTS)).toBe(true);
    expect(Object.isFrozen(TWEAKS_TEXTS.destinations)).toBe(true);
    expect(Object.isFrozen(TWEAKS_TEXTS.items)).toBe(true);
    expect(Object.isFrozen(TWEAKS_TEXTS.items.units)).toBe(true);
    expect(Object.isFrozen(TWEAKS_TEXTS.people)).toBe(true);
    expect(Object.isFrozen(TWEAKS_TEXTS.people[0])).toBe(true);
  });
});

describe("itens do estado Com dados do Dashboard (DASHBOARD_ITEMS)", () => {
  const { stockUnit, extraStock, extraControl } = DASHBOARD_ITEMS;

  it("os dois itens do estado não repetem nenhum do mundo nem do Tweaks, e cabem nos limites do app", () => {
    const taken = [
      ...Object.values(VISUAL_ITEMS).flat(),
      ...TWEAKS_TEXTS.items.names,
    ].map((name) => name.toLowerCase());
    for (const entry of [extraStock, extraControl]) {
      expect(taken).not.toContain(entry.name.toLowerCase());
      expect(entry.name.trim()).toBe(entry.name);
      expect([...entry.name].length).toBeLessThanOrEqual(NAME_MAX_LENGTH);
      expect([...entry.unit].length).toBeLessThanOrEqual(UNIT_MAX_LENGTH);
    }
    expect(extraStock.name.toLowerCase()).not.toBe(
      extraControl.name.toLowerCase(),
    );
    expect([...stockUnit].length).toBeLessThanOrEqual(UNIT_MAX_LENGTH);
  });

  it("a unidade do estoque é a mesma em que o Stretch aparece nas solicitações, e é imutável", () => {
    expect(stockUnit).toBe("rolo");
    expect(Object.isFrozen(DASHBOARD_ITEMS)).toBe(true);
    expect(Object.isFrozen(DASHBOARD_ITEMS.extraStock)).toBe(true);
    expect(Object.isFrozen(DASHBOARD_ITEMS.extraControl)).toBe(true);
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
