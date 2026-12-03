import { describe, expect, it } from "vitest";

import {
  pendingsByStep,
  type SetupStep,
} from "@/features/onboarding/validation";

import { REVIEW_PENDING_TITLE } from "./stepCopy";
import {
  buildStepper,
  type StepCounts,
  segmentTone,
  showsPending,
  stepAnnouncement,
} from "./stepperModel";

const COUNTS: StepCounts = {
  sectors: 4,
  shifts: 10,
  items: 1,
  destinations: 0,
  invites: 2,
};

// Um setor sem itens e nenhum destino: pendência em Itens e em Destinos.
const PENDING = pendingsByStep({
  sectors: [{ id: "s1", name: "Doca", shiftCount: 2, itemCount: 0 }],
  destinationCount: 0,
});
const CLEAN = pendingsByStep({
  sectors: [{ id: "s1", name: "Doca", shiftCount: 2, itemCount: 2 }],
  destinationCount: 1,
});

function build(
  current: SetupStep,
  furthest: SetupStep,
  options: {
    tried?: SetupStep[];
    pendings?: typeof PENDING;
  } = {},
) {
  return buildStepper({
    current,
    furthest,
    pendings: options.pendings ?? CLEAN,
    tried: new Set(options.tried ?? []),
    counts: COUNTS,
  });
}

describe("buildStepper", () => {
  it("só a primeira etapa: ela é a atual; as outras, não iniciadas e fora de alcance", () => {
    const items = build("setores", "setores");

    expect(items.map((item) => item.status)).toEqual([
      "current",
      "idle",
      "idle",
      "idle",
      "idle",
      "idle",
    ]);
    expect(items.map((item) => item.reachable)).toEqual([
      true,
      false,
      false,
      false,
      false,
      false,
    ]);
    expect(items.every((item) => !item.filled)).toBe(true);
    expect(items[0]?.isCurrent).toBe(true);
    expect(items[0]?.description).toBe("Onde cada pessoa trabalha.");
  });

  it("as etapas que ficaram para trás estão concluídas e mostram a contagem", () => {
    const items = build("itens", "itens");

    expect(items[0]).toMatchObject({
      status: "done",
      description: "4 setores",
      reachable: true,
      filled: true,
    });
    expect(items[1]).toMatchObject({
      status: "done",
      description: "10 turnos",
    });
    expect(items[2]).toMatchObject({ status: "current", filled: false });
    expect(items[3]).toMatchObject({ status: "idle", reachable: false });
  });

  it("voltar a uma etapa antiga mantém as já alcançadas concluídas e clicáveis, e a linha preenchida", () => {
    const items = build("setores", "revisao");

    expect(items[0]?.status).toBe("current");
    expect(items.slice(1, 4).map((item) => item.status)).toEqual([
      "done",
      "done",
      "done",
    ]);
    // A mais avançada ainda não foi concluída: é onde a pessoa estava.
    expect(items[4]?.status).toBe("idle");
    expect(items[4]?.reachable).toBe(true);
    expect(items[5]?.reachable).toBe(false);
    // A linha vai até a mais avançada.
    expect(items.map((item) => item.filled)).toEqual([
      true,
      true,
      true,
      true,
      false,
      false,
    ]);
  });

  it("a etapa mais avançada nunca fica atrás da atual", () => {
    const items = build("revisao", "setores");

    expect(items[4]?.isCurrent).toBe(true);
    expect(items[3]?.status).toBe("done");
  });

  it("a Revisão concluída diz 'Tudo conferido.'", () => {
    const items = build("convites", "convites");

    expect(items[4]).toMatchObject({
      status: "done",
      description: "Tudo conferido.",
    });
    expect(items[5]).toMatchObject({ status: "current" });
  });

  it("pendência só aparece depois de tentar seguir: antes, a etapa atual é só a atual", () => {
    const before = build("itens", "itens", { pendings: PENDING });

    expect(before[2]).toMatchObject({
      status: "current",
      hasPending: false,
      description: "O que se conta na passagem.",
    });

    const after = build("itens", "itens", {
      pendings: PENDING,
      tried: ["itens"],
    });
    expect(after[2]).toMatchObject({
      status: "pending",
      isCurrent: true,
      hasPending: true,
      description: "Doca ainda não tem itens.",
      stateText: "Etapa atual, com pendência",
    });
  });

  it("ao chegar na Revisão todas as pendências aparecem nas etapas e na própria Revisão", () => {
    const items = build("revisao", "revisao", {
      pendings: PENDING,
      tried: ["revisao"],
    });

    expect(items[2]).toMatchObject({
      status: "pending",
      description: "Doca ainda não tem itens.",
      stateText: "Com pendência",
    });
    expect(items[3]).toMatchObject({
      status: "pending",
      description: "Cadastre pelo menos um destino.",
    });
    expect(items[4]).toMatchObject({
      status: "pending",
      isCurrent: true,
      description: `${REVIEW_PENDING_TITLE}.`,
    });
    // Setores e Turnos estão em ordem: continuam concluídas.
    expect(items[0]?.status).toBe("done");
    expect(items[1]?.status).toBe("done");
  });

  it("resolvida a pendência, a etapa volta a concluída", () => {
    const items = build("revisao", "revisao", {
      pendings: CLEAN,
      tried: ["revisao", "itens"],
    });

    expect(items[2]?.status).toBe("done");
    expect(items[4]?.status).toBe("current");
  });

  it("o texto de estado das quatro situações", () => {
    const items = build("turnos", "destinos");

    expect(items[0]?.stateText).toBe("Concluída");
    expect(items[1]?.stateText).toBe("Etapa atual");
    expect(items[4]?.stateText).toBe("Não iniciada");
  });

  it("uma etapa já alcançada e que não é a atual nunca é lida como 'Não iniciada'", () => {
    // A pessoa chegou à Revisão e voltou a Setores: a Revisão é alcançável, só que ainda não foi concluída.
    const items = build("setores", "revisao");

    expect(items[4]).toMatchObject({
      status: "idle",
      reachable: true,
      stateText: "Já visitada",
    });
    // As que ela passou seguem "Concluída" e as que nunca viu seguem "Não iniciada".
    expect(items[1]?.stateText).toBe("Concluída");
    expect(items[5]).toMatchObject({
      reachable: false,
      stateText: "Não iniciada",
    });
    // Só as alcançáveis ganham o texto: ninguém fora de alcance diz "Já visitada".
    for (const item of items) {
      if (!item.reachable) expect(item.stateText).toBe("Não iniciada");
    }
  });

  it("os números do stepper são os do snapshot, no singular quando é 1", () => {
    const items = buildStepper({
      current: "convites",
      furthest: "convites",
      pendings: CLEAN,
      tried: new Set(),
      counts: { sectors: 1, shifts: 1, items: 1, destinations: 1, invites: 1 },
    });

    expect(items.slice(0, 4).map((item) => item.description)).toEqual([
      "1 setor",
      "1 turno",
      "1 item",
      "1 destino",
    ]);
  });
});

describe("showsPending", () => {
  it("Convites nunca tem pendência; Revisão só depois de chegar nela", () => {
    expect(showsPending("convites", PENDING, new Set(["revisao"]))).toBe(false);
    expect(showsPending("revisao", PENDING, new Set())).toBe(false);
    expect(showsPending("revisao", PENDING, new Set(["revisao"]))).toBe(true);
  });

  it("etapa de cadastro: ao tentar seguir nela, ou ao chegar na Revisão", () => {
    expect(showsPending("itens", PENDING, new Set())).toBe(false);
    expect(showsPending("itens", PENDING, new Set(["itens"]))).toBe(true);
    expect(showsPending("itens", PENDING, new Set(["revisao"]))).toBe(true);
    // Sem pendência de fato, tentar não marca nada.
    expect(showsPending("setores", PENDING, new Set(["setores"]))).toBe(false);
  });
});

describe("segmentTone e stepAnnouncement", () => {
  it("a barra do celular: tinta para a feita e a atual, vermelho para pendência, apagado no resto", () => {
    const items = build("itens", "itens", {
      pendings: PENDING,
      tried: ["itens"],
    });

    expect(items.map(segmentTone)).toEqual([
      "ink",
      "ink",
      "danger",
      "idle",
      "idle",
      "idle",
    ]);
  });

  it("o anúncio traz o número e o nome", () => {
    expect(stepAnnouncement("setores")).toBe("Etapa 1 de 6: Setores");
    expect(stepAnnouncement("convites")).toBe("Etapa 6 de 6: Convites");
  });
});
