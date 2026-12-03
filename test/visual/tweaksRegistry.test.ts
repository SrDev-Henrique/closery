import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";

import { STATES } from "../../scripts/visual/seed/states/index";
import { PATH_MARKERS, REGISTRY } from "../../scripts/visual/tweaks.mjs";
import { indexRegistry } from "../../scripts/visual/tweaksCore.mjs";

// O REGISTRO do painel de Tweaks (tweaks.mjs) contra o que ele promete: as sementes existem (STATES), os caminhos são
// rotas reais do app e batem com as telas de scripts/visual/screens/*.mjs, e só aparece o que a Ana (admin) vê.

/**
 * Os estados que só existem para o painel (vazio e cheio das telas de cadastro e da Conta, os cinco da tela
 * Configurar perfil e os quatro do Onboarding): nenhuma tela de scripts/visual/screens/*.mjs os usa.
 */
const TWEAKS_ONLY = [
  "onboarding:vazio",
  "onboarding:exemplo",
  "onboarding:pendencia",
  "onboarding:concluido",
  "perfil:sem-avatar",
  "perfil:criando",
  "perfil:admin",
  "perfil:equipe-com-avatares",
  "perfil:completo",
  "destinos:vazio",
  "destinos:cheio",
  "setores:vazio",
  "setores:cheio",
  "turnos:vazio",
  "turnos:cheio",
  "itens:vazio",
  "itens:cheio",
  "equipe:vazio",
  "equipe:cheio",
  "administracao:vazio",
  "administracao:cheio",
  "conta:vazio",
  "conta:cheio",
];

/** As sementes de STATES que o painel NÃO oferece, cada uma com o motivo (um estado novo precisa de uma decisão aqui). */
const NOT_OFFERED: Record<string, string> = {
  // O tema é do seletor do painel: a variante clara tem os mesmos dados da escura.
  "dashboard:dados-admin-claro": "tema",
  "passagens:varias-admin-claro": "tema",
  "passagens:poucas-admin-claro": "tema",
  "passagens:vazio-admin-claro": "tema",
  // Estados de quem não é a Ana: para vê-los, entrar como a pessoa.
  "dashboard:dados-colega-escuro": "colega",
  "passagens:varias-operador-escuro": "colega",
  "passagens:varias-operador-claro": "colega",
  "passagens:poucas-operador-escuro": "colega",
  "passagens:poucas-operador-claro": "colega",
  "passagens:vazio-operador-escuro": "colega",
  "passagens:vazio-operador-claro": "colega",
  "passagem-de-turno:resumo-voce-entregou": "colega",
  // O mesmo mundo de `varias`: a folha de filtros é uma interação do app, não um estado de dados.
  "passagens:filtros-admin-escuro": "mesmo mundo",
};

/**
 * Os estados do registro que nenhuma tela de screens/*.mjs usa pelo nome: o rico (o mundo da legibilidade) e o dos
 * 30 dias de Passagens, que a tela `paginas-admin-escuro` abre com a semente `varias-admin-escuro` e `&periodo=30`, e
 * os que só existem para o painel.
 */
const NOT_FROM_A_SCREEN = new Set([
  "geral:rico",
  "passagens:paginas-admin-escuro",
  ...TWEAKS_ONLY,
]);

const registrySeeds = [...indexRegistry(REGISTRY).keys()];
const allStates = REGISTRY.flatMap((group) =>
  group.screens.flatMap((screen) => screen.states),
);

describe("a forma do registro", () => {
  it("tem as pastas do painel, na ordem", () => {
    expect(REGISTRY.map((group) => group.id)).toEqual([
      "inicio",
      "passagens",
      "passagem-de-turno",
      "solicitacoes",
      "dashboard",
      "cadastros",
      "equipe",
      "administracao",
      "conta",
      "perfil",
      "onboarding",
      "publicas",
    ]);
  });

  it("ids de pasta e de tela únicos, rótulos escritos, cada tela com estados e semente única", () => {
    const groupIds = REGISTRY.map((group) => group.id);
    expect(new Set(groupIds).size).toBe(groupIds.length);
    const screenIds = REGISTRY.flatMap((group) =>
      group.screens.map((screen) => screen.id),
    );
    expect(new Set(screenIds).size).toBe(screenIds.length);
    expect(new Set(registrySeeds).size).toBe(registrySeeds.length);
    for (const group of REGISTRY) {
      expect(group.label.trim(), group.id).not.toBe("");
      for (const screen of group.screens) {
        expect(screen.label.trim(), screen.id).not.toBe("");
        expect(screen.states.length, screen.id).toBeGreaterThan(0);
        const labels = screen.states.map((state) => state.label);
        expect(new Set(labels).size, screen.id).toBe(labels.length);
        for (const state of screen.states) {
          expect(state.label.trim(), state.seed).not.toBe("");
          expect(state.seed, state.seed).toMatch(/^[a-z0-9-]+:[a-z0-9-]+$/);
        }
      }
    }
  });

  it("a pasta Configurar perfil oferece os cinco estados do primeiro acesso, todos na tela /perfil/configurar", () => {
    const group = REGISTRY.find((entry) => entry.id === "perfil");
    expect(group?.screens.map((screen) => screen.id)).toEqual([
      "configurar-perfil",
    ]);
    const states = group?.screens.flatMap((screen) => screen.states) ?? [];
    expect(states.map((state) => state.seed)).toEqual([
      "perfil:sem-avatar",
      "perfil:criando",
      "perfil:admin",
      "perfil:equipe-com-avatares",
      "perfil:completo",
    ]);
    for (const state of states) {
      expect(state.path, state.seed).toBe("/perfil/configurar");
    }
  });

  it("a pasta Onboarding oferece os quatro estados da configuração da operação, todos na tela /configuracao", () => {
    const group = REGISTRY.find((entry) => entry.id === "onboarding");
    expect(group?.screens.map((screen) => screen.id)).toEqual(["onboarding"]);
    const states = group?.screens.flatMap((screen) => screen.states) ?? [];
    expect(states.map((state) => state.seed)).toEqual([
      "onboarding:vazio",
      "onboarding:exemplo",
      "onboarding:pendencia",
      "onboarding:concluido",
    ]);
    for (const state of states) {
      expect(state.path, state.seed).toBe("/configuracao");
    }
  });

  it("os caminhos são locais, sem espaço, e só usam os marcadores que o processo resolve", () => {
    expect(PATH_MARKERS).toEqual(["setor", "handover", "request"]);
    const paths = [
      ...allStates.map((state) => state.path),
      ...REGISTRY.flatMap((group) => (group.links ?? []).map((l) => l.path)),
    ];
    for (const path of paths) {
      expect(path, path).toMatch(/^\/(?!\/)[^\s]*$/);
      for (const [, marker] of path.matchAll(/\{([a-z]+)\}/g)) {
        expect(PATH_MARKERS, path).toContain(marker);
      }
    }
  });
});

describe("as sementes", () => {
  it("toda semente do registro existe em STATES, sem exceção", () => {
    for (const seed of registrySeeds) {
      expect(Object.keys(STATES), seed).toContain(seed);
    }
  });

  it("todo estado de STATES está no registro ou na lista dos que ele não oferece, e nenhum fica nos dois", () => {
    for (const seed of Object.keys(STATES)) {
      const offered = registrySeeds.includes(seed);
      const skipped = Object.hasOwn(NOT_OFFERED, seed);
      expect(offered !== skipped, seed).toBe(true);
    }
    for (const seed of Object.keys(NOT_OFFERED)) {
      expect(Object.keys(STATES), seed).toContain(seed);
    }
  });
});

describe("contra as telas de scripts/visual/screens", () => {
  const SCREENS_DIR = join(
    import.meta.dirname,
    "..",
    "..",
    "scripts",
    "visual",
    "screens",
  );

  type Config = { seed: string; person: string | null; path: string };

  async function screenConfigs(): Promise<Config[]> {
    const configs: Config[] = [];
    for (const file of readdirSync(SCREENS_DIR).filter((f) =>
      f.endsWith(".mjs"),
    )) {
      const module = (await import(
        pathToFileURL(join(SCREENS_DIR, file)).href
      )) as { default?: { states?: Record<string, Config> } };
      for (const state of Object.values(module.default?.states ?? {})) {
        configs.push(state);
      }
    }
    return configs;
  }

  it("cada estado do registro que vem de uma tela é visto pela Ana, no mesmo caminho dela", async () => {
    const configs = await screenConfigs();
    for (const state of allStates) {
      if (NOT_FROM_A_SCREEN.has(state.seed)) continue;
      const ofSeed = configs.filter((config) => config.seed === state.seed);
      expect(ofSeed.length, `${state.seed} sem tela`).toBeGreaterThan(0);
      expect(
        ofSeed.some(
          (config) => config.person === "ana" && config.path === state.path,
        ),
        `${state.seed}: nenhuma tela da Ana abre ${state.path}`,
      ).toBe(true);
    }
  });

  it("o de 30 dias de Passagens é o `varias` com o período na URL, como a tela de paginação o abre", async () => {
    const configs = await screenConfigs();
    const thirtyDays = allStates.find(
      (state) => state.seed === "passagens:paginas-admin-escuro",
    );
    expect(thirtyDays?.path).toBe("/passagens?setor={setor}&periodo=30");
    expect(
      configs.some(
        (config) =>
          config.seed === "passagens:varias-admin-escuro" &&
          config.person === "ana" &&
          config.path === thirtyDays?.path,
      ),
    ).toBe(true);
  });
});

describe("os caminhos são rotas do app", () => {
  const APP_DIR = join(import.meta.dirname, "..", "..", "src", "app");

  /** Existe uma `page.tsx` para estes segmentos? Pastas `(grupo)` são transparentes, `@slot` não é rota, `[x]` casa um. */
  function routeExists(dir: string, segments: string[]): boolean {
    if (segments.length === 0 && existsSync(join(dir, "page.tsx"))) return true;
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isDirectory() || entry.name.startsWith("@")) continue;
      const next = join(dir, entry.name);
      if (entry.name.startsWith("(")) {
        if (routeExists(next, segments)) return true;
        continue;
      }
      const [head, ...rest] = segments;
      if (
        head !== undefined &&
        (entry.name === head || /^\[[^\].]+\]$/.test(entry.name)) &&
        routeExists(next, rest)
      ) {
        return true;
      }
    }
    return false;
  }

  const exists = (path: string) =>
    routeExists(
      APP_DIR,
      (path.split(/[?#]/, 1)[0] ?? "").split("/").filter(Boolean),
    );

  it("todo estado abre uma página que existe", () => {
    for (const state of allStates) {
      expect(exists(state.path), `${state.seed}: ${state.path}`).toBe(true);
    }
  });

  it("os links públicos abrem páginas que existem, menos a 'não encontrada', que é de propósito", () => {
    const links =
      REGISTRY.find((group) => group.id === "publicas")?.links ?? [];
    expect(links.map((link) => link.path)).toEqual([
      "/entrar",
      "/redefinir-senha",
      "/redefinir-senha#token=visual-token",
      "/convite/visual-token-invalido",
      "/privacidade",
      "/rota-que-nao-existe",
    ]);
    for (const link of links) {
      expect(exists(link.path), link.path).toBe(
        link.path !== "/rota-que-nao-existe",
      );
      expect(link.note, link.path).toBe("Abra numa janela anônima");
    }
  });

  it("o detector de rota não aprova qualquer coisa", () => {
    expect(exists("/admin/nao-existe")).toBe(false);
    expect(exists("/solicitacoes/um-id/outra")).toBe(false);
    expect(exists("/solicitacoes/um-id")).toBe(true);
  });
});
