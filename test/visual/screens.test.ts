import { readdirSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { Script } from "node:vm";
import { describe, expect, it } from "vitest";

import { resolvePath, validateScreen } from "../../scripts/visual/screen.mjs";
import inicio from "../../scripts/visual/screens/inicio.mjs";
import legibilidade from "../../scripts/visual/screens/legibilidade.mjs";
import passagemDeTurno from "../../scripts/visual/screens/passagem-de-turno.mjs";
import passagens from "../../scripts/visual/screens/passagens.mjs";
import provas from "../../scripts/visual/screens/provas.mjs";
import solicitacaoDetalhe from "../../scripts/visual/screens/solicitacao-detalhe.mjs";
import solicitacoes from "../../scripts/visual/screens/solicitacoes.mjs";
import { STATES } from "../../scripts/visual/seed/states/index";
import {
  VISUAL_ITEMS,
  VISUAL_PEOPLE,
  VISUAL_SHIFTS,
  VISUAL_TEXTS,
} from "../../scripts/visual/vocabulary.mjs";

// As configurações de tela versionadas (spec §5.5) são válidas, e cada semente existe. O primeiro
// bloco lê a pasta inteira: a configuração que uma branch de tela acrescenta (skill handoff-visual,
// Etapa 3) entra sozinha, sem ninguém lembrar de importá-la aqui. Os outros detalham as três de hoje.

const SCREENS_DIR = join(
  import.meta.dirname,
  "..",
  "..",
  "scripts",
  "visual",
  "screens",
);
const SCREEN_FILES = readdirSync(SCREENS_DIR)
  .filter((file) => file.endsWith(".mjs"))
  .sort();

describe("scripts/visual/screens/ (todas as configurações da pasta)", () => {
  it("tem ao menos as três de hoje, e nada além de .mjs", () => {
    expect(SCREEN_FILES).toEqual(
      expect.arrayContaining(["inicio.mjs", "legibilidade.mjs", "provas.mjs"]),
    );
    expect(readdirSync(SCREENS_DIR).sort()).toEqual(SCREEN_FILES);
  });

  it.each(
    SCREEN_FILES,
  )("%s é válida, com o nome do arquivo e cada semente em STATES", async (file) => {
    const module = (await import(
      pathToFileURL(join(SCREENS_DIR, file)).href
    )) as { default?: unknown };
    const screen = module.default as
      | { name?: unknown; states?: Record<string, { seed?: unknown }> }
      | undefined;
    expect(validateScreen(screen), file).toEqual([]);
    expect(screen?.name, file).toBe(file.replace(/\.mjs$/, ""));
    for (const [name, state] of Object.entries(screen?.states ?? {})) {
      expect(Object.keys(STATES), `${file}: estado ${name}`).toContain(
        state.seed,
      );
    }
  });
});

const INICIO_COPIES = [
  "proto-admin-escuro",
  "proto-admin-claro",
  "proto-primeiro-escuro",
  "proto-primeiro-claro",
  "proto-continuar",
  "proto-sem-turnos",
  "proto-entregue-escuro-uld",
  "proto-confirmada-escuro-uld",
  "proto-entregue-claro-carga",
  "proto-confirmada-claro-operacoes",
];

/** A expressão é JavaScript que o navegador consegue ler: só compila, não roda. */
function parses(source: string): boolean {
  if (source === "") return false;
  try {
    return new Script(`(${source});`) instanceof Script;
  } catch {
    return false;
  }
}

describe("screens/inicio.mjs", () => {
  const states = Object.entries(inicio.states);

  it("é válida", () => {
    expect(validateScreen(inicio)).toEqual([]);
  });

  it("tem os 11 estados da spec §5.5, todos com a Ana em /?setor={setor}", () => {
    expect(Object.keys(inicio.states)).toEqual([
      "admin-escuro",
      "admin-claro",
      "primeiro-escuro",
      "primeiro-claro",
      "continuar",
      "sem-turnos",
      "menu",
      "entregue-escuro-uld",
      "confirmada-escuro-uld",
      "entregue-claro-carga",
      "confirmada-claro-operacoes",
    ]);
    for (const [, state] of states) {
      expect(state.person).toBe("ana");
      expect(state.path).toBe("/?setor={setor}");
    }
  });

  it("cada semente existe em STATES", () => {
    for (const [name, state] of states) {
      expect(Object.keys(STATES), name).toContain(state.seed);
    }
  });

  it("usa exatamente as dez cópias do protótipo", () => {
    expect(new Set(states.map(([, state]) => state.proto))).toEqual(
      new Set(INICIO_COPIES),
    );
  });

  it("os quatro do pack medem a região cartao; os outros, não", () => {
    const withCard = states
      .filter(([, state]) => state.regions?.cartao)
      .map(([name]) => name);
    expect(withCard).toEqual([
      "entregue-escuro-uld",
      "confirmada-escuro-uld",
      "entregue-claro-carga",
      "confirmada-claro-operacoes",
    ]);
  });

  it("o menu é só 390, só a janela, aberto pelos passos dos dois lados", () => {
    const menu = inicio.states.menu;
    expect(menu?.sizes).toEqual([390]);
    expect(menu?.viewportOnly).toBe(true);
    expect(menu?.steps?.app?.[0]).toMatchObject({ kind: "click" });
    expect(menu?.steps?.proto?.[0]).toMatchObject({ kind: "click" });
  });

  it("os do pack em Carga e Operações são só 1440, no setor certo", () => {
    expect(inicio.states["entregue-claro-carga"]).toMatchObject({
      sector: "Carga",
      sizes: [1440],
    });
    expect(inicio.states["confirmada-claro-operacoes"]).toMatchObject({
      sector: "Operações",
      sizes: [1440],
    });
  });

  it("patch, máscaras e região são JavaScript que o navegador lê", () => {
    expect(parses(inicio.patch?.read ?? "")).toBe(true);
    expect(parses(inicio.patch?.write ?? "")).toBe(true);
    expect(parses(inicio.masks ?? "")).toBe(true);
    expect(
      parses(inicio.states["entregue-escuro-uld"]?.regions?.cartao ?? ""),
    ).toBe(true);
  });
});

describe("screens/legibilidade.mjs", () => {
  const audit = legibilidade.audit ?? [];

  it("é válida e só tem audit (nenhum par)", () => {
    expect(validateScreen(legibilidade)).toEqual([]);
    expect(Object.keys(legibilidade.states)).toEqual([]);
  });

  it("tem as 27 telas do passe do PR A, as 2 do perfil e as 6 do onboarding, sem repetir", () => {
    expect(audit).toHaveLength(35);
    expect(new Set(audit.map((entry) => entry.name)).size).toBe(35);
    expect(
      audit
        .filter((entry) => entry.path === "/perfil/configurar")
        .map((entry) => entry.name),
    ).toEqual(["perfil-configurar", "perfil-editor"]);
  });

  it("as seis do onboarding são da Ana, em /configuracao, cada etapa pela URL, e só a folha é só do celular", () => {
    const onboarding = audit.filter((entry) =>
      entry.name.startsWith("onboarding-"),
    );
    expect(
      onboarding.map((entry) => [entry.name, entry.path, entry.person]),
    ).toEqual([
      ["onboarding-setores", "/configuracao", "ana"],
      ["onboarding-turnos", "/configuracao?etapa=turnos", "ana"],
      ["onboarding-itens-pendencia", "/configuracao", "ana"],
      ["onboarding-revisao", "/configuracao?etapa=revisao", "ana"],
      ["onboarding-convites", "/configuracao?etapa=convites", "ana"],
      ["onboarding-etapas-folha", "/configuracao?etapa=turnos", "ana"],
    ]);
    const byName = Object.fromEntries(
      onboarding.map((entry) => [entry.name, entry]),
    );
    // A pendência é cobrada pelo "Continuar" e esperada pelo texto da mensagem.
    expect(byName["onboarding-itens-pendencia"]?.steps).toEqual([
      {
        kind: "click",
        target: { role: "button", name: "Continuar", exact: true },
      },
      { kind: "waitFor", target: { text: "Carga ainda não tem itens." } },
    ]);
    // A folha das etapas abre pelo botão do resumo (só do celular) e espera o diálogo; só a janela.
    expect(byName["onboarding-etapas-folha"]).toMatchObject({
      viewportOnly: true,
      steps: [
        {
          kind: "click",
          target: { role: "button", name: "Ver etapas da configuração" },
        },
        { kind: "waitFor", target: { css: '[role="dialog"]' } },
      ],
    });
    // As cinco de desktop levam o 1000 a mais (barra lateral e área útil estreita); só a folha, do celular, não.
    expect(
      onboarding
        .filter((entry) => entry.extraWidths?.includes(1000))
        .map((entry) => entry.name),
    ).toEqual([
      "onboarding-setores",
      "onboarding-turnos",
      "onboarding-itens-pendencia",
      "onboarding-revisao",
      "onboarding-convites",
    ]);
    expect(byName["onboarding-etapas-folha"]?.extraWidths).toBeUndefined();
    // As outras quatro abrem a etapa sem passo (a etapa vem da URL e do estado semeado).
    for (const name of [
      "onboarding-setores",
      "onboarding-turnos",
      "onboarding-revisao",
      "onboarding-convites",
    ]) {
      expect(byName[name]?.steps, name).toBeUndefined();
    }
  });

  it("as telas do perfil são da Ana, e o editor abre pelo 'Criar avatar' e pela aba Fundo", () => {
    const configurar = audit.find(
      (entry) => entry.name === "perfil-configurar",
    );
    const editor = audit.find((entry) => entry.name === "perfil-editor");
    expect(configurar).toMatchObject({
      path: "/perfil/configurar",
      person: "ana",
    });
    expect(configurar?.steps).toBeUndefined();
    expect(editor).toMatchObject({ path: "/perfil/configurar", person: "ana" });
    expect(editor?.steps).toEqual([
      { kind: "click", target: { role: "button", name: "Criar avatar" } },
      { kind: "click", target: { role: "tab", name: "Fundo" } },
      { kind: "waitFor", target: { role: "radiogroup", name: "Fundo" } },
    ]);
  });

  it("as quatro de fora do (app) vão sem sessão; o resto, com a Ana ou a Carla", () => {
    expect(
      audit.filter((entry) => entry.person === null).map((entry) => entry.name),
    ).toEqual(["entrar", "convite-invalido", "redefinir-senha", "privacidade"]);
    for (const entry of audit) {
      expect([null, "ana", "carla"]).toContain(entry.person);
    }
  });

  it("820 onde há tabela ou lista", () => {
    expect(
      audit
        .filter((entry) => entry.extraWidths?.includes(820))
        .map((entry) => entry.name),
    ).toEqual([
      "passagens",
      "passagens-operador",
      "nova-passagem",
      "solicitacoes-quadro",
      "solicitacoes-lista",
      "solicitacoes-tabela",
      "solicitacoes-operador",
      "dashboard",
      "admin-setores",
      "admin-turnos",
      "admin-itens",
      "admin-destinos",
      "admin-equipe",
    ]);
  });

  it("só usa os marcadores que o audit.mjs resolve", () => {
    const used = new Set(
      audit.flatMap((entry) =>
        [...entry.path.matchAll(/\{([a-z]+)\}/g)].map((m) => m[1]),
      ),
    );
    expect([...used].sort()).toEqual([
      "corrigida",
      "pendente",
      "setor",
      "solicitacao",
    ]);
  });

  it("o Sheet do detalhe é só a janela, aberto pelos passos", () => {
    const sheet = audit.find((entry) => entry.name === "solicitacao-sheet");
    expect(sheet?.viewportOnly).toBe(true);
    expect(sheet?.steps?.map((step) => step.kind)).toEqual([
      "click",
      "waitFor",
    ]);
  });
});

describe("screens/provas.mjs", () => {
  const states = Object.entries(provas.states);

  it("é válida", () => {
    expect(validateScreen(provas)).toEqual([]);
  });

  it("os estados da prova, todos só do app e com semente existente", () => {
    expect(Object.keys(provas.states)).toEqual([
      "falha-de-rede",
      "hover-outline-em-cartao",
      "hover-ghost-em-cartao",
      "hover-statlink",
      "hover-barlist-claro",
      "hover-barlist-escuro",
      "hover-agora-nao-claro",
      "hover-agora-nao-escuro",
    ]);
    for (const [name, state] of states) {
      expect(state.proto, name).toBeNull();
      expect(Object.keys(STATES), name).toContain(state.seed);
    }
  });

  it("a falha de rede aborta uma Server Action do 'Agora não' e exige o registro dela", () => {
    const state = provas.states["falha-de-rede"];
    expect(state).toMatchObject({
      seed: "inicio:primeiro",
      person: "ana",
      theme: "dark",
      path: "/",
    });
    expect(state?.steps?.app).toEqual([
      {
        kind: "failRequests",
        match: { method: "POST", header: "next-action" },
        times: 1,
      },
      { kind: "click", target: { role: "button", name: "Agora não" } },
      { kind: "wait", ms: 1500 },
    ]);
    expect(state?.expect).toEqual({ failedRequests: 1 });
  });

  it("os três hovers passam o mouse num alvo e esperam, no estado rico", () => {
    for (const name of [
      "hover-outline-em-cartao",
      "hover-ghost-em-cartao",
      "hover-statlink",
    ]) {
      const state = provas.states[name];
      expect(state?.seed, name).toBe("geral:rico");
      expect(
        state?.steps?.app?.map((step) => step.kind),
        name,
      ).toEqual(["hover", "wait"]);
    }
    // No claro o hover do outline e do ghost é bg-accent opaco: a sonda distingue o antes do depois.
    expect(provas.states["hover-outline-em-cartao"]?.theme).toBe("light");
    expect(provas.states["hover-ghost-em-cartao"]?.theme).toBe("light");
  });

  it("os hovers do P109 rodam nos dois temas, com um alvo cada, no estado rico", () => {
    const pairs = [
      ["hover-barlist", "/dashboard?setor={setor}"],
      ["hover-agora-nao", "/bem-vindo"],
    ] as const;
    for (const [prefix, path] of pairs) {
      const light = provas.states[`${prefix}-claro`];
      const dark = provas.states[`${prefix}-escuro`];
      expect(light?.theme, prefix).toBe("light");
      expect(dark?.theme, prefix).toBe("dark");
      for (const state of [light, dark]) {
        expect(state).toMatchObject({
          seed: "geral:rico",
          person: "ana",
          path,
        });
        expect(state?.steps?.app?.map((step) => step.kind)).toEqual([
          "hover",
          "wait",
        ]);
      }
      expect(light?.steps).toEqual(dark?.steps);
    }
    // A segunda linha da lista com barras: a barra é parcial e o trilho aparece.
    expect(provas.states["hover-barlist-claro"]?.steps?.app?.[0]).toEqual({
      kind: "hover",
      target: {
        css: 'ul[aria-label="Tempo até a entrega por destino"] > li:nth-child(2) > a',
      },
    });
  });
});

describe("passagens.mjs: o estado páginas chega ao mesmo estado nos dois lados", () => {
  type Step = { kind: string; target?: { role?: string; name?: string } };
  type PassagensState = {
    path: string;
    proto: string | null;
    equivalence?: string;
    steps?: { app?: Step[]; proto?: Step[] };
  };

  // O período que os passos escolhem ("30 dias"), ou o da URL (o período é um parâmetro dela).
  const daysFromSteps = (steps: Step[] | undefined) =>
    steps
      ?.filter((step) => step.kind === "click")
      .map((step) => step.target?.name?.match(/^(\d+) dias$/)?.[1])
      .filter((days): days is string => days !== undefined)
      .at(-1);
  const daysFromUrl = (path: string) =>
    new URL(path, "http://app.local").searchParams.get("periodo") ?? undefined;

  it("os dois lados terminam no mesmo período, por passos ou pela URL, e a configuração é válida", async () => {
    const { default: passagens } = (await import(
      pathToFileURL(join(SCREENS_DIR, "passagens.mjs")).href
    )) as {
      default: { name: string; states: Record<string, PassagensState> };
    };
    expect(validateScreen(passagens)).toEqual([]);
    const state = passagens.states["paginas-admin-escuro"];
    const protoDays = daysFromSteps(state.steps?.proto) ?? daysFromUrl("/");
    const appDays = daysFromSteps(state.steps?.app) ?? daysFromUrl(state.path);
    expect(protoDays).toBeDefined();
    expect(appDays).toBe(protoDays);
    // Se só um lado chega lá por passos, o motivo está declarado.
    const oneSided =
      (state.steps?.proto?.length ?? 0) > 0 !==
      (state.steps?.app?.length ?? 0) > 0;
    if (oneSided) expect(state.equivalence).toBeTruthy();
  });
});

describe("screens/passagens.mjs: os estados do fechamento", () => {
  const states = Object.entries(passagens.states);
  type Step = { kind: string; target?: { name?: string } };
  const stepsOf = (side: "app" | "proto") =>
    states.flatMap(([name, state]) =>
      ((state.steps?.[side] ?? []) as Step[]).map((step) => ({ name, step })),
    );

  it("é válida e tem os 27 estados: 12 base, páginas e filtros, 10 de interação, os 2 de 820 e a sidebar recolhida", () => {
    expect(validateScreen(passagens)).toEqual([]);
    expect(Object.keys(passagens.states).sort()).toEqual(
      [
        "varias-admin-escuro",
        "varias-admin-claro",
        "varias-operador-escuro",
        "varias-operador-claro",
        "poucas-admin-escuro",
        "poucas-admin-claro",
        "poucas-operador-escuro",
        "poucas-operador-claro",
        "vazio-admin-escuro",
        "vazio-admin-claro",
        "vazio-operador-escuro",
        "vazio-operador-claro",
        "paginas-admin-escuro",
        "filtros-admin-escuro",
        "situacao-aberta-admin-escuro",
        "filtros-ativos-admin-escuro",
        "intervalo-admin-claro",
        "pagina3-admin-escuro",
        "paginacao-celular-admin-escuro",
        "paginacao-celular-p3-admin-escuro",
        "folha-ativa-admin-claro",
        "badge-filtros-admin-claro",
        "todos-admin-escuro",
        "item-longo-admin-escuro",
        "varias-admin-820-escuro",
        "varias-admin-820-claro",
        "sidebar-recolhida-admin-escuro",
      ].sort(),
    );
  });

  it("todo estado abre /passagens com o setor da semente, com a Ana (admin) ou o Bruno (operador)", () => {
    for (const [name, state] of states) {
      expect(state.path, name).toMatch(/^\/passagens\?setor=\{setor\}/);
      expect(state.person, name).toBe(
        name.includes("operador") ? "bruno" : "ana",
      );
      expect(Object.keys(STATES), name).toContain(state.seed);
    }
  });

  it("as interações usam as sementes 'varias' (o banco é o mesmo; mudam os passos)", () => {
    const interaction = states.filter(([name]) =>
      /^(situacao|filtros-ativos|intervalo|pagina3|paginacao|folha|badge|todos|item-longo|sidebar)/.test(
        name,
      ),
    );
    expect(interaction).toHaveLength(11);
    for (const [name, state] of interaction) {
      expect(state.seed, name).toMatch(
        /^passagens:varias-admin-(escuro|claro)$/,
      );
    }
  });

  it("os dois lados interagem em todo estado de interação; só o 'páginas' usa a equivalência da URL", () => {
    const withEquivalence = states
      .filter(([, state]) => state.equivalence)
      .map(([name]) => name);
    expect(withEquivalence).toEqual(["paginas-admin-escuro"]);
    for (const [name, state] of states) {
      if (name === "paginas-admin-escuro" || !state.steps) continue;
      const kinds = (side: "app" | "proto") =>
        ((state.steps?.[side] ?? []) as Step[]).filter(
          (step) => step.kind === "click",
        );
      expect(kinds("app").length, `${name}: cliques no app`).toBeGreaterThan(0);
      expect(
        kinds("proto").length,
        `${name}: cliques no protótipo`,
      ).toBeGreaterThan(0);
    }
  });

  it("a 820 são dois estados, um por tema, só nessa largura", () => {
    for (const [name, theme] of [
      ["varias-admin-820-escuro", "dark"],
      ["varias-admin-820-claro", "light"],
    ] as const) {
      expect(passagens.states[name]).toMatchObject({ sizes: [820], theme });
    }
  });

  it("a sidebar recolhida clica o botão de cada lado ('Alternar menu' no app, 'Alternar barra lateral' no protótipo), só a 1440", () => {
    const state = passagens.states["sidebar-recolhida-admin-escuro"];
    expect(state?.sizes).toEqual([1440]);
    expect(state?.seed).toBe("passagens:varias-admin-escuro");
    expect(state?.steps?.app?.[0]).toEqual({
      kind: "click",
      target: { role: "button", name: "Alternar menu" },
    });
    expect(state?.steps?.proto?.[0]).toEqual({
      kind: "click",
      target: { role: "button", name: "Alternar barra lateral" },
    });
  });

  it("'Todos os setores' é o rádio 'Todos os setores' no app e 'Todos' no protótipo", () => {
    const state = passagens.states["todos-admin-escuro"];
    expect(state?.steps?.app?.[0]).toMatchObject({
      target: { role: "radio", name: "Todos os setores", exact: true },
    });
    expect(state?.steps?.proto?.[0]).toMatchObject({
      target: { role: "radio", name: "Todos", exact: true },
    });
  });

  it("nenhum passo nomeia pessoa nem texto fora do vocabulário inventado", () => {
    const allowed = new Set<string>([
      // rótulos da interface (os mesmos nos dois lados, ou os do protótipo)
      "Filtros",
      "Fechar filtros",
      "Situação",
      "Turno",
      "Item",
      "Entregues",
      "Intervalo",
      "30 dias",
      "Últimos 30 dias",
      "Todos os setores",
      "Todos",
      "Próxima",
      "Próxima página",
      "Página 3",
      "3",
      "Alternar menu",
      "Alternar barra lateral",
      // o vocabulário
      ...VISUAL_SHIFTS.map((shift) => shift.name),
      ...(VISUAL_ITEMS.ULD ?? []).map((name) => `${name} (unidade)`),
    ]);
    const used = [...stepsOf("app"), ...stepsOf("proto")]
      .map(({ step }) => step.target?.name)
      .filter((name): name is string => typeof name === "string");
    expect(used.length).toBeGreaterThan(20);
    for (const name of used) expect(allowed.has(name), name).toBe(true);
    const text = JSON.stringify(passagens);
    for (const person of Object.values(VISUAL_PEOPLE)) {
      expect(text).not.toContain(person.name);
      expect(text).not.toContain(person.email);
    }
    expect(text).not.toContain("Teste");
  });

  it("as datas do Intervalo são as do protótipo (01/11 e 27/11) e só o app as preenche", () => {
    for (const name of ["intervalo-admin-claro", "folha-ativa-admin-claro"]) {
      const state = passagens.states[name];
      const fills = (state?.steps?.app ?? []).filter(
        (step) => step.kind === "fill",
      );
      expect(
        fills.map((step) => step.value),
        name,
      ).toEqual(["2026-11-01", "2026-11-27"]);
      expect(
        (state?.steps?.proto ?? []).filter((step) => step.kind === "fill"),
        name,
      ).toEqual([]);
    }
  });

  it("as máscaras são JavaScript que o navegador lê e cobrem o shell e o cabeçalho", () => {
    expect(parses(passagens.masks ?? "")).toBe(true);
    expect(passagens.masks).toContain("img");
    expect(passagens.masks).toContain("76");
  });
});

describe("screens/passagem-de-turno.mjs (handoff #3, spec §10.2)", () => {
  type Step = {
    kind: string;
    target?: { role?: string; name?: string; css?: string; text?: string };
    value?: string;
  };
  const NOVA = "/passagens/nova?setor={setor}";
  const RESUMO = "/passagens/{handover}";
  const CORRIGIR = "/passagens/{handover}?editar=1";
  const THEMES = [
    ["escuro", "dark"],
    ["claro", "light"],
  ] as const;
  // [cópia do protótipo, semente, pessoa, caminho]: o que a spec §10.1 e §10.2 pedem de cada par de base.
  const PAIRS = [
    ["preenchendo-admin", "preenchendo", "ana", NOVA],
    ["preenchendo-colega", "preenchendo", "diego", NOVA],
    ["preenchendo-erro", "preenchendo", "ana", NOVA],
    ["preenchendo-cheio", "preenchendo-cheio", "ana", NOVA],
    ["sem-itens-admin", "sem-itens", "ana", NOVA],
    ["sem-itens-colega", "sem-itens", "diego", NOVA],
    ["sem-turnos-admin", "sem-turnos", "ana", NOVA],
    ["sem-turnos-colega", "sem-turnos", "diego", NOVA],
    ["resumo-aguardando", "resumo-aguardando", "ana", RESUMO],
    ["resumo-voce-entregou", "resumo-voce-entregou", "diego", RESUMO],
    ["resumo-confirmada", "resumo-confirmada", "ana", RESUMO],
    ["resumo-corrigida", "resumo-corrigida", "ana", RESUMO],
    ["resumo-inativo", "resumo-inativo", "ana", RESUMO],
    ["corrigir", "corrigir", "ana", CORRIGIR],
    ["corrigir-motivo", "corrigir-motivo", "ana", CORRIGIR],
  ] as const;
  const WITH_1280 = [
    "preenchendo-admin",
    "preenchendo-erro",
    "preenchendo-cheio",
    "corrigir",
    "corrigir-motivo",
    "resumo-aguardando",
    "resumo-corrigida",
  ];
  const stepsOf = (name: string, side: "app" | "proto") =>
    (passagemDeTurno.states[name]?.steps?.[side] ?? []) as Step[];

  it("é válida", () => {
    expect(validateScreen(passagemDeTurno)).toEqual([]);
  });

  it("tem 43 estados: 30 pares de base, 11 de interação e o resumo-nao-confirmada nos dois temas", () => {
    const names = Object.keys(passagemDeTurno.states);
    expect(names).toHaveLength(43);
    expect(new Set(names).size).toBe(43);
    for (const [base] of PAIRS) {
      for (const [suffix] of THEMES)
        expect(names).toContain(`${base}-${suffix}`);
    }
    expect(names).toEqual(
      expect.arrayContaining([
        "observacao-editando-escuro",
        "observacao-editando-claro",
        "menu-turno-escuro",
        "menu-turno-claro",
        "motivo-alterado-escuro",
        "motivo-alterado-claro",
        "motivo-erro-escuro",
        "motivo-erro-claro",
        "demais-itens-escuro",
        "demais-itens-claro",
        "sidebar-recolhida-escuro",
        "resumo-nao-confirmada-escuro",
        "resumo-nao-confirmada-claro",
      ]),
    );
  });

  it("cada par de base usa a semente, a pessoa e o caminho da spec, no tema do nome, com a cópia de mesmo nome", () => {
    for (const [base, seed, person, path] of PAIRS) {
      for (const [suffix, theme] of THEMES) {
        expect(passagemDeTurno.states[`${base}-${suffix}`], base).toMatchObject(
          {
            seed: `passagem-de-turno:${seed}`,
            person,
            theme,
            path,
            proto: `${base}-${suffix}`,
          },
        );
      }
    }
  });

  it("os 30 pares usam as 30 cópias do protótipo, sem repetir (os estados de interação reaproveitam cópias de propósito)", () => {
    const pairNames = PAIRS.flatMap(([base]) =>
      THEMES.map(([suffix]) => `${base}-${suffix}`),
    );
    expect(pairNames).toHaveLength(30);
    const copies = pairNames.map((name) => passagemDeTurno.states[name]?.proto);
    expect(copies).toEqual(pairNames);
    expect(new Set(copies).size).toBe(30);
  });

  it("o 1280 (PD-E15) só nos sete pares da spec, com as três larguras; os outros ficam no padrão", () => {
    for (const [base] of PAIRS) {
      for (const [suffix] of THEMES) {
        const sizes = passagemDeTurno.states[`${base}-${suffix}`]?.sizes;
        if (WITH_1280.includes(base))
          expect(sizes, base).toEqual([1440, 390, 1280]);
        else expect(sizes, base).toBeUndefined();
      }
    }
  });

  it("todo caminho de resumo e de correção usa {handover}, e a semente dele devolve a passagem", () => {
    for (const [, state] of Object.entries(passagemDeTurno.states)) {
      if (!state.path.includes("{handover}")) continue;
      expect(state.seed).toMatch(
        /^passagem-de-turno:(resumo-[a-z-]+|corrigir|corrigir-motivo)$/,
      );
      expect(Object.keys(STATES)).toContain(state.seed);
    }
    expect(resolvePath(RESUMO, { sectorId: "s-1", handover: "h-1" })).toBe(
      "/passagens/h-1",
    );
    expect(resolvePath(CORRIGIR, { sectorId: "s-1", handover: "h-1" })).toBe(
      "/passagens/h-1?editar=1",
    );
    expect(() => resolvePath(RESUMO, { sectorId: "s-1" })).toThrow(
      "marcador sem valor: {handover}",
    );
  });

  it("o resumo-nao-confirmada não tem cópia do protótipo (entra na legibilidade e no E2E, não no pixel)", () => {
    for (const name of [
      "resumo-nao-confirmada-escuro",
      "resumo-nao-confirmada-claro",
    ]) {
      expect(passagemDeTurno.states[name]).toMatchObject({
        seed: "passagem-de-turno:resumo-nao-confirmada",
        person: "ana",
        path: RESUMO,
        proto: null,
      });
    }
  });

  it("o preenchendo-erro: o app falha as ações e clica Aumentar e Diminuir; a cópia já abre com o erro (equivalence)", () => {
    for (const [suffix] of THEMES) {
      const state = passagemDeTurno.states[`preenchendo-erro-${suffix}`];
      expect(state?.equivalence).toMatch(/salvamento/);
      expect(stepsOf(`preenchendo-erro-${suffix}`, "proto")).toEqual([]);
      const kinds = stepsOf(`preenchendo-erro-${suffix}`, "app").map(
        (s) => s.kind,
      );
      expect(kinds).toEqual(["failRequests", "click", "click", "wait"]);
    }
  });

  it("os estados de interação (spec §10.2): os dois lados interagem, no mesmo estado de seed", () => {
    const cases = [
      [
        "observacao-editando",
        "passagem-de-turno:preenchendo-cheio",
        "preenchendo-cheio",
        2,
      ],
      ["menu-turno", "passagem-de-turno:preenchendo", "preenchendo-admin", 1],
      [
        "motivo-alterado",
        "passagem-de-turno:corrigir-motivo",
        "corrigir-motivo",
        1,
      ],
      [
        "motivo-erro",
        "passagem-de-turno:corrigir-motivo",
        "corrigir-motivo",
        1,
      ],
      [
        "demais-itens",
        "passagem-de-turno:resumo-aguardando",
        "resumo-aguardando",
        1,
      ],
    ] as const;
    for (const [name, seed, copy, interactions] of cases) {
      for (const [suffix, theme] of THEMES) {
        const state = passagemDeTurno.states[`${name}-${suffix}`];
        expect(state, name).toMatchObject({
          seed,
          theme,
          proto: `${copy}-${suffix}`,
        });
        for (const side of ["app", "proto"] as const) {
          const real = stepsOf(`${name}-${suffix}`, side).filter((s) =>
            ["click", "fill"].includes(s.kind),
          );
          expect(real, `${name} ${side}`).toHaveLength(interactions);
        }
        expect(state?.equivalence, name).toBeUndefined();
      }
    }
  });

  it("observacao-editando clica 'Adicionar observação em Cinta azul' e digita o texto do vocabulário", () => {
    const [click, fill] = stepsOf("observacao-editando-escuro", "app");
    expect(click?.target).toEqual({
      role: "button",
      name: "Adicionar observação em Cinta azul",
    });
    expect(fill?.target).toEqual({
      role: "textbox",
      name: "Observação de Cinta azul",
      exact: true,
    });
    expect(fill?.value).toBe(VISUAL_TEXTS.history.note);
    expect(stepsOf("observacao-editando-escuro", "proto")).toEqual(
      stepsOf("observacao-editando-escuro", "app"),
    );
  });

  it("o menu do turno abre pelo combobox 'Turno' no app e pelo botão do listbox no protótipo; a sidebar recolhida usa o nome de cada lado", () => {
    expect(stepsOf("menu-turno-escuro", "app")[0]?.target).toEqual({
      role: "combobox",
      name: "Turno",
    });
    expect(stepsOf("menu-turno-escuro", "proto")[0]?.target).toEqual({
      css: 'button[aria-haspopup="listbox"]',
    });
    const sidebar = passagemDeTurno.states["sidebar-recolhida-escuro"];
    expect(sidebar).toMatchObject({
      seed: "passagem-de-turno:preenchendo-cheio",
      sizes: [1440],
      proto: "preenchendo-cheio-escuro",
    });
    expect(stepsOf("sidebar-recolhida-escuro", "app")[0]?.target?.name).toBe(
      "Alternar menu",
    );
    expect(stepsOf("sidebar-recolhida-escuro", "proto")[0]?.target?.name).toBe(
      "Alternar barra lateral",
    );
  });

  it("nenhum passo nomeia pessoa; o único texto digitado é o do vocabulário", () => {
    const text = JSON.stringify(passagemDeTurno);
    for (const person of Object.values(VISUAL_PEOPLE)) {
      expect(text).not.toContain(person.name);
      expect(text).not.toContain(person.email);
    }
    expect(text).not.toContain("Teste");
    const typed = Object.keys(passagemDeTurno.states).flatMap((name) =>
      (["app", "proto"] as const).flatMap((side) =>
        stepsOf(name, side)
          .filter((step) => step.kind === "fill")
          .map((step) => step.value),
      ),
    );
    expect(typed.length).toBeGreaterThan(0);
    for (const value of typed) expect(value).toBe(VISUAL_TEXTS.history.note);
  });

  it("as máscaras são JavaScript que o navegador lê e cobrem o shell, as imagens e o 'Salvo às…' da barra da correção", () => {
    expect(parses(passagemDeTurno.masks ?? "")).toBe(true);
    expect(passagemDeTurno.masks).toContain("img");
    expect(passagemDeTurno.masks).toContain("76");
    expect(passagemDeTurno.masks).toContain("Registrar");
  });
});

describe("screens/solicitacoes.mjs", () => {
  const states = Object.entries(solicitacoes.states);
  type Step = {
    kind: string;
    target?: { role?: string; name?: string; css?: string };
    value?: string;
    key?: string;
  };
  const appSteps = (name: string) =>
    (solicitacoes.states[name]?.steps?.app ?? []) as Step[];
  const protoSteps = (name: string) =>
    (solicitacoes.states[name]?.steps?.proto ?? []) as Step[];

  // 14 telas por tema, mais os três de 1280 e a sidebar recolhida.
  const SCREENS = [
    "quadro-varias-admin",
    "quadro-poucas-admin",
    "quadro-varias-colega",
    "quadro-celular",
    "quadro-poucas-celular",
    "lista-varias-admin",
    "tabela-varias-admin",
    "tabela-pagina-2",
    "todos-admin",
    "filtros-aberto",
    "filtros-ativos",
    "busca",
    "vazio-admin",
    "vazio-filtros",
  ];

  it("é válida e tem os 32 estados: 14 por tema, os três de 1280 e a sidebar recolhida", () => {
    expect(validateScreen(solicitacoes)).toEqual([]);
    expect(Object.keys(solicitacoes.states).sort()).toEqual(
      [
        ...SCREENS.flatMap((screen) => [`${screen}-escuro`, `${screen}-claro`]),
        "quadro-varias-admin-escuro-1280",
        "quadro-varias-admin-claro-1280",
        "quadro-poucas-admin-escuro-1280",
        "sidebar-recolhida-quadro-escuro",
      ].sort(),
    );
  });

  it("cada semente é varias, poucas ou vazio e existe em STATES", () => {
    for (const [name, state] of states) {
      expect(state.seed, name).toMatch(/^solicitacoes:(varias|poucas|vazio)$/);
      expect(Object.keys(STATES), name).toContain(state.seed);
    }
    expect(solicitacoes.states["quadro-poucas-admin-claro"]?.seed).toBe(
      "solicitacoes:poucas",
    );
    expect(solicitacoes.states["vazio-filtros-escuro"]?.seed).toBe(
      "solicitacoes:vazio",
    );
    expect(solicitacoes.states["tabela-pagina-2-claro"]?.seed).toBe(
      "solicitacoes:varias",
    );
  });

  it("o tema do estado é o do sufixo, e a cópia do protótipo é a do mesmo tema", () => {
    for (const [name, state] of states) {
      const dark = name.includes("-escuro");
      expect(state.theme, name).toBe(dark ? "dark" : "light");
      expect(state.proto, name).toMatch(dark ? /-escuro$/ : /-claro$/);
    }
  });

  it("usa só oito das dez cópias do protótipo (não há par de poucas-colega)", () => {
    expect(new Set(states.map(([, state]) => state.proto))).toEqual(
      new Set([
        "varias-admin-escuro",
        "varias-admin-claro",
        "poucas-admin-escuro",
        "poucas-admin-claro",
        "varias-colega-escuro",
        "varias-colega-claro",
        "vazio-admin-escuro",
        "vazio-admin-claro",
      ]),
    );
  });

  it("o admin é a Ana, em /solicitacoes?setor={setor}; o colega é a Carla, em /solicitacoes sem setor", () => {
    for (const [name, state] of states) {
      if (name.startsWith("quadro-varias-colega")) {
        expect(state.person, name).toBe("carla");
        expect(state.path, name).toBe("/solicitacoes");
      } else {
        expect(state.person, name).toBe("ana");
        expect(state.path, name).toMatch(/^\/solicitacoes\?setor=/);
      }
    }
  });

  it("1280 só no Quadro de várias e de poucas; 390 só nos dois do celular; a paginação numerada só a 1440", () => {
    expect(
      states.filter(([, state]) => state.sizes?.includes(1280)).map(([n]) => n),
    ).toEqual([
      "quadro-varias-admin-escuro-1280",
      "quadro-varias-admin-claro-1280",
      "quadro-poucas-admin-escuro-1280",
    ]);
    for (const name of [
      "quadro-varias-admin-escuro-1280",
      "quadro-varias-admin-claro-1280",
      "quadro-poucas-admin-escuro-1280",
    ]) {
      expect(solicitacoes.states[name]?.sizes, name).toEqual([1280]);
    }
    for (const theme of ["escuro", "claro"]) {
      expect(solicitacoes.states[`quadro-celular-${theme}`]?.sizes).toEqual([
        390,
      ]);
      expect(
        solicitacoes.states[`quadro-poucas-celular-${theme}`]?.sizes,
      ).toEqual([390]);
      expect(solicitacoes.states[`tabela-pagina-2-${theme}`]?.sizes).toEqual([
        1440,
      ]);
    }
  });

  it("quadro-celular: os dois lados clicam em Quadro (link no app, botão no protótipo), sem equivalence", () => {
    for (const name of [
      "quadro-celular-escuro",
      "quadro-poucas-celular-claro",
    ]) {
      expect(appSteps(name)[0]).toEqual({
        kind: "click",
        target: { role: "link", name: "Quadro", exact: true },
      });
      expect(protoSteps(name)[0]).toEqual({
        kind: "click",
        target: { role: "button", name: "Quadro", exact: true },
      });
      expect(solicitacoes.states[name]?.equivalence).toBeUndefined();
    }
  });

  it("lista e tabela: o app chega pela URL, o protótipo clica a visão, e a equivalência está declarada", () => {
    expect(solicitacoes.states["lista-varias-admin-escuro"]?.path).toContain(
      "visao=lista",
    );
    expect(solicitacoes.states["tabela-varias-admin-claro"]?.path).toContain(
      "visao=tabela",
    );
    for (const [name, label] of [
      ["lista-varias-admin-escuro", "Lista"],
      ["tabela-varias-admin-claro", "Tabela"],
    ] as const) {
      expect(appSteps(name)).toEqual([]);
      expect(protoSteps(name)[0]?.target).toEqual({
        role: "button",
        name: label,
        exact: true,
      });
      expect(solicitacoes.states[name]?.equivalence).toBeTruthy();
    }
  });

  it("tabela-pagina-2 usa 'Todos os setores' (76 linhas: o ULD sozinho tem 19 e não passa de 20) e a URL traz a página 2", () => {
    const state = solicitacoes.states["tabela-pagina-2-escuro"];
    expect(state?.path).toBe("/solicitacoes?setor=todos&visao=tabela&pagina=2");
    expect(appSteps("tabela-pagina-2-escuro")).toEqual([]);
    const names = protoSteps("tabela-pagina-2-escuro")
      .filter((step) => step.kind === "click")
      .map((step) => step.target?.name);
    expect(names).toEqual(["Todos", "Tabela", "2"]);
    expect(state?.equivalence).toBeTruthy();
  });

  it("todos-admin: o app clica em 'Todos os setores' (o nome acessível) e o protótipo em 'Todos', nos dois lados", () => {
    for (const theme of ["escuro", "claro"]) {
      const name = `todos-admin-${theme}`;
      expect(appSteps(name)[0]?.target).toEqual({
        role: "radio",
        name: "Todos os setores",
        exact: true,
      });
      expect(protoSteps(name)[0]?.target).toEqual({
        role: "radio",
        name: "Todos",
        exact: true,
      });
      expect(solicitacoes.states[name]?.equivalence).toBeUndefined();
    }
  });

  it("filtros-aberto: os dois lados clicam em Filtros; filtros-ativos: a URL traz status, período e destino e o protótipo escolhe os três e fecha", () => {
    for (const theme of ["escuro", "claro"]) {
      const open = `filtros-aberto-${theme}`;
      expect(appSteps(open)[0]?.target).toEqual({
        role: "button",
        name: "Filtros",
        exact: true,
      });
      expect(protoSteps(open)[0]?.target).toEqual({
        role: "button",
        name: "Filtros",
        exact: true,
      });
      const active = `filtros-ativos-${theme}`;
      const url = new URL(
        solicitacoes.states[active]?.path ?? "",
        "http://app.local",
      );
      expect(url.searchParams.get("status")).toBe("entregue");
      expect(url.searchParams.get("periodo")).toBe("30");
      expect(url.searchParams.get("destino")).toBe("outro");
      expect(appSteps(active)).toEqual([]);
      expect(
        protoSteps(active)
          .filter((step) => step.kind === "click")
          .map((step) => step.target?.name),
      ).toEqual(["Filtros", "Entregue", "30 dias", "Outro", "Fechar filtros"]);
      expect(solicitacoes.states[active]?.equivalence).toBeTruthy();
    }
  });

  it("busca e vazio-filtros: os dois lados digitam o mesmo termo do vocabulário e confirmam com Enter", () => {
    for (const name of [
      "busca-escuro",
      "busca-claro",
      "vazio-filtros-escuro",
      "vazio-filtros-claro",
    ]) {
      const fill = (steps: Step[]) =>
        steps.find((step) => step.kind === "fill");
      expect(fill(appSteps(name))).toEqual(fill(protoSteps(name)));
      expect(fill(appSteps(name))?.value).toBe("doca");
      expect(
        appSteps(name).some(
          (step) => step.kind === "press" && step.key === "Enter",
        ),
      ).toBe(true);
      expect(solicitacoes.states[name]?.equivalence).toBeUndefined();
    }
  });

  it("a sidebar recolhida: o botão tem um nome em cada lado", () => {
    const name = "sidebar-recolhida-quadro-escuro";
    expect(appSteps(name)[0]?.target).toEqual({
      role: "button",
      name: "Alternar menu",
    });
    expect(protoSteps(name)[0]?.target).toEqual({
      role: "button",
      name: "Alternar barra lateral",
    });
    expect(solicitacoes.states[name]?.sizes).toEqual([1440]);
  });

  it("as máscaras são JavaScript que o navegador lê e a tela espera o <main>", () => {
    expect(parses(solicitacoes.masks ?? "")).toBe(true);
    expect(solicitacoes.ready).toBe("main");
  });
});

describe("screens/solicitacao-detalhe.mjs (handoff #5 e #4 §8, spec §10.2)", () => {
  type Step = {
    kind: string;
    target?: { role?: string; name?: string; css?: string };
    value?: string;
    key?: string;
  };
  const config = solicitacaoDetalhe.states;
  const states = Object.entries(config);
  const appSteps = (name: string) => (config[name]?.steps?.app ?? []) as Step[];
  const protoSteps = (name: string) =>
    (config[name]?.steps?.proto ?? []) as Step[];

  // 13 telas por tema, mais as larguras de 1200 e 1100 e a sidebar recolhida.
  const SCREENS = [
    "separacao-admin",
    "separacao-colega",
    "inativo-admin",
    "parada-admin",
    "entregue-admin",
    "cancelada-admin",
    "dialogo-cancelar",
    "dialogo-cancelar-erro",
    "dialogo-apagar",
    "compositor-digitando",
    "preview-quadro",
    "preview-lista",
    "preview-cancelar",
  ];
  const EXTRA = [
    "separacao-admin-escuro-1200",
    "separacao-admin-claro-1200",
    "cancelada-admin-escuro-1200",
    "cancelada-admin-claro-1200",
    "separacao-admin-escuro-1100",
    "separacao-admin-claro-1100",
    "sidebar-recolhida-separacao-escuro",
  ];
  const themed = (name: string) => /-(escuro|claro)(-\d+)?$/.test(name);

  it("é válida e tem os 33 estados: 13 por tema, as larguras de 1200 e 1100 e a sidebar recolhida", () => {
    expect(validateScreen(solicitacaoDetalhe)).toEqual([]);
    expect(Object.keys(config).sort()).toEqual(
      [
        ...SCREENS.flatMap((screen) => [`${screen}-escuro`, `${screen}-claro`]),
        ...EXTRA,
      ].sort(),
    );
    expect(states).toHaveLength(33);
  });

  it("cada semente existe em STATES: a página usa solicitacao-detalhe:*, o preview e as lista usam solicitacoes:varias", () => {
    for (const [name, state] of states) {
      expect(Object.keys(STATES), name).toContain(state.seed);
    }
    const SEEDS: Record<string, string> = {
      "separacao-admin": "solicitacao-detalhe:separacao",
      "separacao-colega": "solicitacao-detalhe:separacao",
      "inativo-admin": "solicitacao-detalhe:inativo",
      "parada-admin": "solicitacao-detalhe:parada",
      "entregue-admin": "solicitacao-detalhe:entregue",
      "cancelada-admin": "solicitacao-detalhe:cancelada",
      "dialogo-cancelar": "solicitacao-detalhe:separacao",
      "dialogo-cancelar-erro": "solicitacao-detalhe:separacao",
      "dialogo-apagar": "solicitacao-detalhe:separacao",
      "compositor-digitando": "solicitacao-detalhe:separacao",
      "preview-quadro": "solicitacoes:varias",
      "preview-lista": "solicitacoes:varias",
      "preview-cancelar": "solicitacoes:varias",
    };
    for (const [screen, seed] of Object.entries(SEEDS)) {
      for (const theme of ["escuro", "claro"]) {
        expect(config[`${screen}-${theme}`]?.seed, `${screen}-${theme}`).toBe(
          seed,
        );
      }
    }
    expect(config["cancelada-admin-escuro-1200"]?.seed).toBe(
      "solicitacao-detalhe:cancelada",
    );
    expect(config["separacao-admin-claro-1100"]?.seed).toBe(
      "solicitacao-detalhe:separacao",
    );
  });

  it("o tema do estado é o do sufixo, e a cópia do protótipo é a do mesmo tema", () => {
    for (const [name, state] of states) {
      expect(themed(name), name).toBe(true);
      const dark = name.includes("-escuro");
      expect(state.theme, name).toBe(dark ? "dark" : "light");
      expect(state.proto, name).toMatch(dark ? /-escuro$/ : /-claro$/);
    }
  });

  it("usa as doze cópias da página e só as duas do admin da E para o preview", () => {
    expect(new Set(states.map(([, state]) => state.proto))).toEqual(
      new Set([
        "separacao-admin-escuro",
        "separacao-admin-claro",
        "separacao-colega-escuro",
        "separacao-colega-claro",
        "inativo-admin-escuro",
        "inativo-admin-claro",
        "parada-admin-escuro",
        "parada-admin-claro",
        "entregue-admin-escuro",
        "entregue-admin-claro",
        "cancelada-admin-escuro",
        "cancelada-admin-claro",
        "varias-admin-escuro",
        "varias-admin-claro",
      ]),
    );
  });

  it("a página abre /solicitacoes/{request} (a Ana; a Carla no colega) e o preview abre a lista do setor, sempre com a Ana", () => {
    for (const [name, state] of states) {
      const preview = name.startsWith("preview-");
      expect(state.path, name).toBe(
        preview ? "/solicitacoes?setor={setor}" : "/solicitacoes/{request}",
      );
      expect(state.person, name).toBe(
        name.startsWith("separacao-colega") ? "carla" : "ana",
      );
    }
  });

  it("nenhum estado de lista usa {request} (só a semente do detalhe devolve o id)", () => {
    for (const [name, state] of states) {
      if (state.path.includes("{request}")) {
        expect(state.seed, name).toMatch(/^solicitacao-detalhe:/);
      }
    }
  });

  it("as larguras: 1200 e 1100 só em separação e cancelada (1200) e separação (1100); o preview do Quadro é 1440 e o da Lista 390", () => {
    expect(
      states
        .filter(([, state]) => state.sizes?.includes(1200))
        .map(([n]) => n)
        .sort(),
    ).toEqual([
      "cancelada-admin-claro-1200",
      "cancelada-admin-escuro-1200",
      "separacao-admin-claro-1200",
      "separacao-admin-escuro-1200",
    ]);
    expect(
      states
        .filter(([, state]) => state.sizes?.includes(1100))
        .map(([n]) => n)
        .sort(),
    ).toEqual(["separacao-admin-claro-1100", "separacao-admin-escuro-1100"]);
    for (const name of [
      "separacao-admin-escuro-1200",
      "separacao-admin-escuro-1100",
    ]) {
      expect(config[name]?.sizes, name).toHaveLength(1);
    }
    for (const theme of ["escuro", "claro"]) {
      expect(config[`preview-quadro-${theme}`]?.sizes).toEqual([1440]);
      expect(config[`preview-lista-${theme}`]?.sizes).toEqual([390]);
      expect(config[`preview-cancelar-${theme}`]?.sizes).toBeUndefined();
      expect(config[`separacao-admin-${theme}`]?.sizes).toBeUndefined();
    }
  });

  it("separação, colega e inativo: o app mostra os 7 comentários e o protótipo clica Ver comentários anteriores; a equivalência está declarada", () => {
    for (const theme of ["escuro", "claro"]) {
      for (const screen of [
        "separacao-admin",
        "separacao-colega",
        "inativo-admin",
      ]) {
        const name = `${screen}-${theme}`;
        expect(appSteps(name), name).toEqual([]);
        expect(protoSteps(name)[0], name).toEqual({
          kind: "click",
          target: {
            role: "button",
            name: "Ver comentários anteriores",
            exact: true,
          },
        });
        expect(config[name]?.equivalence, name).toBeTruthy();
      }
    }
    for (const name of [
      "separacao-admin-escuro-1200",
      "separacao-admin-claro-1100",
      "cancelada-admin-claro-1200",
    ]) {
      const expanded = name.startsWith("separacao");
      expect(protoSteps(name).length > 0, name).toBe(expanded);
      expect(Boolean(config[name]?.equivalence), name).toBe(expanded);
    }
  });

  it("parada, entregue e cancelada: sem passo nem equivalência (1 comentário ou nenhum: os dois lados mostram tudo)", () => {
    for (const theme of ["escuro", "claro"]) {
      for (const screen of [
        "parada-admin",
        "entregue-admin",
        "cancelada-admin",
      ]) {
        const name = `${screen}-${theme}`;
        expect(appSteps(name), name).toEqual([]);
        expect(protoSteps(name), name).toEqual([]);
        expect(config[name]?.equivalence, name).toBeUndefined();
      }
    }
  });

  it("dialogo-cancelar: os dois lados clicam em Cancelar solicitação; o erro confirma vazio pelo botão de dentro do diálogo", () => {
    for (const theme of ["escuro", "claro"]) {
      const open = `dialogo-cancelar-${theme}`;
      const cancel = {
        kind: "click",
        target: { role: "button", name: "Cancelar solicitação", exact: true },
      };
      expect(appSteps(open)[0]).toEqual(cancel);
      expect(protoSteps(open)[0]).toEqual(cancel);
      expect(config[open]?.viewportOnly).toBe(true);
      expect(config[open]?.equivalence).toBeUndefined();

      const error = `dialogo-cancelar-erro-${theme}`;
      for (const steps of [appSteps(error), protoSteps(error)]) {
        expect(steps[0]).toEqual(cancel);
        const confirm = steps.find((step) => step.target?.css !== undefined);
        // O botão de dentro do diálogo, não o da página: o último botão do diálogo (o rodapé vem antes do X).
        expect(confirm?.target?.css).toBe('[role="dialog"] button:last-child');
      }
      expect(config[error]?.equivalence).toBeUndefined();
    }
  });

  it("dialogo-apagar: os dois lados clicam no Apagar do comentário da Ana de 26/11 às 11:48 (pelo prefixo e o fim do rótulo, que a vírgula e o 'às' não mudam); o protótipo expande antes", () => {
    for (const theme of ["escuro", "claro"]) {
      const name = `dialogo-apagar-${theme}`;
      const apagar = appSteps(name).find((step) => step.kind === "click");
      const protoApagar = protoSteps(name).filter(
        (step) => step.kind === "click",
      );
      expect(apagar?.target?.css).toContain("Apagar comentário de 26/11/2026");
      expect(apagar?.target?.css).toContain('$="11:48"');
      expect(protoApagar).toHaveLength(2);
      expect(protoApagar[0]?.target).toEqual({
        role: "button",
        name: "Ver comentários anteriores",
        exact: true,
      });
      expect(protoApagar[1]).toEqual(apagar);
      expect(config[name]?.viewportOnly).toBe(true);
      expect(config[name]?.equivalence).toBeUndefined();
    }
  });

  it("compositor-digitando: os dois lados digitam o mesmo texto do vocabulário no compositor e saem do campo com Tab (o protótipo só confirma no change)", () => {
    for (const theme of ["escuro", "claro"]) {
      const name = `compositor-digitando-${theme}`;
      const fill = (steps: Step[]) =>
        steps.find((step) => step.kind === "fill");
      expect(fill(appSteps(name))).toEqual(fill(protoSteps(name)));
      expect(fill(appSteps(name))?.value).toBe(
        "Pode deixar no box 2, por favor.",
      );
      expect(fill(appSteps(name))?.target?.css).toContain(
        "Escreva para a equipe do setor",
      );
      for (const steps of [appSteps(name), protoSteps(name)]) {
        expect(
          steps.some((step) => step.kind === "press" && step.key === "Tab"),
        ).toBe(true);
      }
      expect(protoSteps(name)[0]?.target?.name).toBe(
        "Ver comentários anteriores",
      );
      expect(config[name]?.equivalence).toBeUndefined();
    }
  });

  it("o preview abre pelo primeiro cartão (Quadro) ou pela primeira linha (Lista); só a janela; o cancelar inline é o clique seguinte nos dois lados", () => {
    for (const theme of ["escuro", "claro"]) {
      for (const screen of [
        "preview-quadro",
        "preview-lista",
        "preview-cancelar",
      ]) {
        const name = `${screen}-${theme}`;
        expect(config[name]?.viewportOnly, name).toBe(true);
        expect(config[name]?.equivalence, name).toBeUndefined();
        const [openApp] = appSteps(name);
        const [openProto] = protoSteps(name);
        expect(openApp?.kind, name).toBe("click");
        expect(openApp?.target?.css, name).toContain("request-card-link");
        expect(openApp?.target?.css, name).toContain("request-list-row");
        expect(openProto?.kind, name).toBe("click");
        expect(openProto?.target?.css, name).toContain("section[aria-label]");
      }
      const cancel = "preview-cancelar";
      const click = (steps: Step[]) =>
        steps.filter((step) => step.kind === "click");
      expect(click(appSteps(`${cancel}-${theme}`))[1]?.target).toEqual({
        role: "button",
        name: "Cancelar solicitação",
        exact: true,
      });
      expect(click(protoSteps(`${cancel}-${theme}`))[1]?.target).toEqual({
        role: "button",
        name: "Cancelar solicitação",
        exact: true,
      });
      expect(click(appSteps(`preview-quadro-${theme}`))).toHaveLength(1);
    }
  });

  it("a sidebar recolhida: só 1440, o botão tem um nome em cada lado e o protótipo também expande os comentários", () => {
    const name = "sidebar-recolhida-separacao-escuro";
    expect(config[name]?.sizes).toEqual([1440]);
    expect(appSteps(name)[0]?.target).toEqual({
      role: "button",
      name: "Alternar menu",
    });
    expect(
      protoSteps(name).find(
        (step) => step.target?.name === "Alternar barra lateral",
      )?.target,
    ).toEqual({ role: "button", name: "Alternar barra lateral" });
    expect(config[name]?.equivalence).toBeUndefined();
  });

  it("as máscaras são JavaScript que o navegador lê e a tela espera o <main>", () => {
    expect(parses(solicitacaoDetalhe.masks ?? "")).toBe(true);
    expect(solicitacaoDetalhe.ready).toBe("main");
  });

  it("a configuração antiga da PR #13 (solicitacao-completa) saiu da pasta", () => {
    expect(SCREEN_FILES).not.toContain("solicitacao-completa.mjs");
    expect(SCREEN_FILES).toContain("solicitacao-detalhe.mjs");
  });
});
