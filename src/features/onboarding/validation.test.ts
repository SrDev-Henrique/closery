import { describe, expect, it } from "vitest";

import {
  blockingPendings,
  initialStep,
  isSetupStep,
  NO_DESTINATIONS_MESSAGE,
  NO_SECTORS_MESSAGE,
  noItemsMessage,
  noShiftsMessage,
  pendingsByStep,
  resolveStep,
  SETUP_STEP_LABELS,
  SETUP_STEPS,
  type SetupSectorCounts,
  type SetupValidationSnapshot,
  setupPendings,
  validateStep,
} from "./validation";

function sector(
  name: string,
  shiftCount: number,
  itemCount: number,
): SetupSectorCounts {
  return { id: `id-${name}`, name, shiftCount, itemCount };
}

function snapshot(
  sectors: SetupSectorCounts[],
  destinationCount = 1,
): SetupValidationSnapshot {
  return { sectors, destinationCount };
}

const COMPLETE = snapshot([sector("ULD", 2, 3), sector("Carga", 1, 1)], 2);
const EMPTY = snapshot([], 0);

describe("as seis etapas", () => {
  it("estão na ordem da tela, com o rótulo do handoff", () => {
    expect(SETUP_STEPS).toEqual([
      "setores",
      "turnos",
      "itens",
      "destinos",
      "revisao",
      "convites",
    ]);
    expect(SETUP_STEPS.map((step) => SETUP_STEP_LABELS[step])).toEqual([
      "Setores",
      "Turnos",
      "Itens",
      "Destinos",
      "Revisão",
      "Convites",
    ]);
  });

  it("isSetupStep só aceita as chaves", () => {
    for (const step of SETUP_STEPS) expect(isSetupStep(step)).toBe(true);
    for (const value of ["Setores", "", "revisão", undefined, null, 1, []]) {
      expect(isSetupStep(value), String(value)).toBe(false);
    }
  });
});

describe("as mensagens do handoff", () => {
  it("turnos: um setor no singular, dois ou mais no plural, com a junção em português", () => {
    expect(noShiftsMessage(["Doca"])).toBe("Doca ainda não tem turnos.");
    expect(noShiftsMessage(["ULD", "Carga"])).toBe(
      "ULD e Carga ainda não têm turnos.",
    );
    expect(noShiftsMessage(["ULD", "Carga", "Doca"])).toBe(
      "ULD, Carga e Doca ainda não têm turnos.",
    );
  });

  it("itens: o mesmo, com a palavra itens", () => {
    expect(noItemsMessage(["Doca"])).toBe("Doca ainda não tem itens.");
    expect(noItemsMessage(["ULD", "Carga"])).toBe(
      "ULD e Carga ainda não têm itens.",
    );
    expect(noItemsMessage(["A", "B", "C"])).toBe(
      "A, B e C ainda não têm itens.",
    );
  });

  it("setor e destino têm a mensagem fixa", () => {
    expect(NO_SECTORS_MESSAGE).toBe("Cadastre pelo menos um setor.");
    expect(NO_DESTINATIONS_MESSAGE).toBe("Cadastre pelo menos um destino.");
  });
});

describe("setupPendings", () => {
  it("tudo certo: nenhuma pendência", () => {
    expect(setupPendings(COMPLETE)).toEqual([]);
  });

  it("vazio: setor e destino pendentes, e só eles (sem setor não há setor sem turno nem sem item)", () => {
    expect(setupPendings(EMPTY)).toEqual([
      { step: "setores", message: NO_SECTORS_MESSAGE, sectorIds: [] },
      { step: "destinos", message: NO_DESTINATIONS_MESSAGE, sectorIds: [] },
    ]);
  });

  it("setor sem turno: a pendência de Turnos lista o setor, pelo id e pelo nome", () => {
    const pendings = setupPendings(
      snapshot([sector("ULD", 0, 2), sector("Carga", 3, 1)]),
    );

    expect(pendings).toEqual([
      {
        step: "turnos",
        message: "ULD ainda não tem turnos.",
        sectorIds: ["id-ULD"],
      },
    ]);
  });

  it("setor sem item: a pendência de Itens, e a ordem dos setores é a da lista", () => {
    const pendings = setupPendings(
      snapshot([
        sector("Doca", 1, 0),
        sector("ULD", 1, 5),
        sector("Carga", 1, 0),
      ]),
    );

    expect(pendings).toEqual([
      {
        step: "itens",
        message: "Doca e Carga ainda não têm itens.",
        sectorIds: ["id-Doca", "id-Carga"],
      },
    ]);
  });

  it("todas juntas, na ordem das etapas: setores, turnos, itens, destinos", () => {
    const pendings = setupPendings(
      snapshot([sector("ULD", 0, 0), sector("Doca", 0, 4)], 0),
    );

    expect(pendings.map((pending) => pending.step)).toEqual([
      "turnos",
      "itens",
      "destinos",
    ]);
    expect(pendings.map((pending) => pending.message)).toEqual([
      "ULD e Doca ainda não têm turnos.",
      "ULD ainda não tem itens.",
      "Cadastre pelo menos um destino.",
    ]);
  });

  it("zero é pendência, um já basta (o limite)", () => {
    expect(setupPendings(snapshot([sector("ULD", 1, 1)], 1))).toEqual([]);
    expect(setupPendings(snapshot([sector("ULD", 0, 1)], 1))).toHaveLength(1);
    expect(setupPendings(snapshot([sector("ULD", 1, 0)], 1))).toHaveLength(1);
    expect(setupPendings(snapshot([sector("ULD", 1, 1)], 0))).toHaveLength(1);
  });

  it("nome com acento, emoji e a letra e no meio continua inteiro na mensagem", () => {
    const [pending] = setupPendings(
      snapshot([
        sector("Câmara fria 🧊", 0, 1),
        sector("Peças e Partes", 0, 1),
      ]),
    );

    expect(pending?.message).toBe(
      "Câmara fria 🧊 e Peças e Partes ainda não têm turnos.",
    );
  });

  it("muitos setores: todos entram, nada é cortado", () => {
    const many = Array.from({ length: 40 }, (_, i) => sector(`S${i}`, 0, 1));

    const [pending] = setupPendings(snapshot(many));

    expect(pending?.sectorIds).toHaveLength(40);
    expect(pending?.message.endsWith("ainda não têm turnos.")).toBe(true);
  });

  it("não muda a entrada", () => {
    const input = snapshot([sector("ULD", 0, 0)], 0);
    const copy = structuredClone(input);

    setupPendings(input);

    expect(input).toEqual(copy);
  });
});

describe("blockingPendings e validateStep (o Continuar de cada etapa)", () => {
  const BROKEN = snapshot([sector("ULD", 0, 0), sector("Doca", 2, 0)], 0);

  it("cada etapa de cadastro só é travada pela própria pendência", () => {
    expect(blockingPendings("setores", BROKEN)).toEqual([]);
    expect(blockingPendings("turnos", BROKEN).map((p) => p.step)).toEqual([
      "turnos",
    ]);
    expect(blockingPendings("itens", BROKEN).map((p) => p.step)).toEqual([
      "itens",
    ]);
    expect(blockingPendings("destinos", BROKEN).map((p) => p.step)).toEqual([
      "destinos",
    ]);
  });

  it("Revisão e Convites (Confirmar e continuar, Concluir) são travadas por todas", () => {
    for (const step of ["revisao", "convites"] as const) {
      expect(blockingPendings(step, BROKEN).map((p) => p.step)).toEqual([
        "turnos",
        "itens",
        "destinos",
      ]);
    }
  });

  it("validateStep: ok sem pendência", () => {
    for (const step of SETUP_STEPS) {
      expect(validateStep(step, COMPLETE), step).toEqual({ ok: true });
    }
  });

  it("validateStep: a mensagem é a da primeira pendência e vêm todas as que travam", () => {
    const result = validateStep("revisao", BROKEN);

    expect(result).toMatchObject({
      ok: false,
      message: "ULD ainda não tem turnos.",
    });
    if (result.ok) throw new Error("devia falhar");
    expect(result.pendings).toHaveLength(3);
  });

  it("validateStep em Setores sem setor: a mensagem do handoff", () => {
    expect(validateStep("setores", EMPTY)).toEqual({
      ok: false,
      message: "Cadastre pelo menos um setor.",
      pendings: [
        { step: "setores", message: NO_SECTORS_MESSAGE, sectorIds: [] },
      ],
    });
  });

  it("validateStep em Turnos só olha Turnos: um destino faltando não trava", () => {
    expect(validateStep("turnos", snapshot([sector("ULD", 1, 0)], 0))).toEqual({
      ok: true,
    });
  });
});

describe("pendingsByStep (o que o stepper mostra)", () => {
  it("cada etapa tem as suas, a Revisão todas e Convites nenhuma", () => {
    const broken = snapshot([sector("ULD", 0, 0)], 0);

    const byStep = pendingsByStep(broken);

    expect(byStep.setores).toEqual([]);
    expect(byStep.turnos.map((p) => p.message)).toEqual([
      "ULD ainda não tem turnos.",
    ]);
    expect(byStep.itens.map((p) => p.message)).toEqual([
      "ULD ainda não tem itens.",
    ]);
    expect(byStep.destinos.map((p) => p.message)).toEqual([
      "Cadastre pelo menos um destino.",
    ]);
    expect(byStep.revisao.map((p) => p.step)).toEqual([
      "turnos",
      "itens",
      "destinos",
    ]);
    expect(byStep.convites).toEqual([]);
  });

  it("tudo certo: todas vazias", () => {
    for (const step of SETUP_STEPS) {
      expect(pendingsByStep(COMPLETE)[step], step).toEqual([]);
    }
  });
});

describe("initialStep (a etapa em que a tela abre, sem rascunho)", () => {
  it("sem setor: Setores", () => {
    expect(initialStep(EMPTY)).toBe("setores");
  });

  it("setor sem turno: Turnos", () => {
    expect(initialStep(snapshot([sector("ULD", 0, 0)], 0))).toBe("turnos");
  });

  it("turnos de todos mas um setor sem item: Itens", () => {
    expect(initialStep(snapshot([sector("ULD", 1, 0)], 0))).toBe("itens");
  });

  it("setores, turnos e itens certos mas sem destino: Destinos", () => {
    expect(initialStep(snapshot([sector("ULD", 1, 1)], 0))).toBe("destinos");
  });

  it("tudo certo: Revisão", () => {
    expect(initialStep(COMPLETE)).toBe("revisao");
  });

  it("a primeira pendência manda, mesmo com as de trás", () => {
    expect(initialStep(snapshot([sector("ULD", 0, 0)], 0))).toBe("turnos");
  });
});

describe("resolveStep (o ?etapa= da URL)", () => {
  const PENDING_ITEMS = snapshot([sector("ULD", 1, 0)], 1);

  it("ausente ou desconhecida vale a etapa inicial", () => {
    for (const requested of [undefined, null, "", "outra", "Setores", 2, []]) {
      expect(resolveStep(requested, PENDING_ITEMS), String(requested)).toBe(
        "itens",
      );
    }
    expect(resolveStep(undefined, COMPLETE)).toBe("revisao");
  });

  it("não deixa pular pendência: pedir uma etapa à frente da primeira pendente volta para ela", () => {
    for (const requested of ["destinos", "revisao", "convites"]) {
      expect(resolveStep(requested, PENDING_ITEMS), requested).toBe("itens");
    }
  });

  it("voltar a uma etapa anterior ou ficar na pendente sempre vale", () => {
    for (const requested of ["setores", "turnos", "itens"] as const) {
      expect(resolveStep(requested, PENDING_ITEMS), requested).toBe(requested);
    }
  });

  it("com tudo certo todas as etapas valem, inclusive Convites", () => {
    for (const step of SETUP_STEPS) {
      expect(resolveStep(step, COMPLETE), step).toBe(step);
    }
  });

  it("sem setor só Setores abre", () => {
    for (const step of SETUP_STEPS) {
      expect(resolveStep(step, EMPTY), step).toBe("setores");
    }
  });
});
