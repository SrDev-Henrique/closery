// Configuração da tela Solicitações (handoff #4, refeita): pares do protótipo com pessoas e textos inventados.
// As cópias `proto/<lista>-<perfil>-<tema>.html` (fora do git, feitas pelo proto.mjs com o proto.config.mjs da
// branch) têm as 76 solicitações do mesmo gerador do seed (`solicitacoes:varias`; `poucas` são as 16
// primeiras). O relógio visual (`bun run visual:app`) parte de 27/11/2026 18:00, o dia que o protótipo congela.
//
// Os dois lados falam com nomes diferentes: o seletor de visão é link no app e botão no protótipo; o setor
// "Todos" é "Todos os setores" no app (o nome acessível) e "Todos" no protótipo. Onde só um lado clica, a
// `equivalence` diz como o outro chega ao mesmo estado (o app, pela URL).
//
// A simulação de medida de 40px do celular (como em Passagens) não entra: o passe de pixel (C4) decide por
// estado se precisa, e o desvio T7 (alvos de 44) fica declarado no pixel.md.

/** @typedef {{ suffix: "escuro" | "claro", theme: "dark" | "light" }} Look */

/** @type {readonly Look[]} */
const LOOKS = [
  { suffix: "escuro", theme: "dark" },
  { suffix: "claro", theme: "light" },
];

const SCOPED = "/solicitacoes?setor={setor}";
const OPERATOR = "/solicitacoes";

/** @param {number} ms */
const wait = (ms) => ({ kind: "wait", ms });
/** @param {import("../screen.mjs").Target} target */
const click = (target) => ({ kind: "click", target });
/** A visão no app é um link (Segmented em modo link); no protótipo, um botão. */
const appView = (name) => click({ role: "link", name, exact: true });
const protoView = (name) => click({ role: "button", name, exact: true });
/** O nome acessível do Segmented de setor: "Todos os setores" no app, "Todos" no protótipo. */
const APP_ALL_SECTORS = click({
  role: "radio",
  name: "Todos os setores",
  exact: true,
});
const PROTO_ALL_SECTORS = click({ role: "radio", name: "Todos", exact: true });
const FILTERS = click({ role: "button", name: "Filtros", exact: true });
const SEARCH = { css: 'input[aria-label="Busca"]' };
// Os dois lados digitam o mesmo termo (do vocabulário: está nas descrições e nos destinos) e confirmam com
// Enter (o protótipo filtra no `change`; o app, no debounce).
const TYPE_SEARCH = [
  { kind: "fill", target: SEARCH, value: "doca" },
  { kind: "press", key: "Enter" },
  wait(1500),
];

/**
 * @param {"varias" | "poucas" | "vazio"} list  a semente `solicitacoes:<list>` e a lista da cópia
 * @param {"admin" | "colega"} profile
 * @param {Look} look
 * @param {string} path
 * @param {Partial<import("../screen.mjs").StateConfig>} [extra]
 * @returns {import("../screen.mjs").StateConfig}
 */
function state(list, profile, look, path, extra = {}) {
  return {
    seed: `solicitacoes:${list}`,
    person: profile === "colega" ? "carla" : "ana",
    theme: look.theme,
    path,
    proto: `${list}-${profile}-${look.suffix}`,
    ...extra,
  };
}

// As máscaras (nos dois lados, a união): a sidebar do shell, as imagens (os avatares são por rota no app e
// data URI no protótipo) e o cabeçalho do shell (76px). O `aside` só conta se encosta na borda esquerda.
function masks() {
  const out = [];
  const add = (el) => {
    const r = el?.getBoundingClientRect();
    if (r && r.width > 0 && r.height > 0)
      out.push([r.x, r.y, r.width, r.height].map(Math.round));
  };
  document.querySelectorAll('[data-slot="sidebar"], img').forEach(add);
  document.querySelectorAll("aside").forEach((el) => {
    if (el.getBoundingClientRect().x < 8) add(el);
  });
  out.push([0, 0, document.documentElement.clientWidth, 76]);
  return out;
}

/** @type {Record<string, import("../screen.mjs").StateConfig>} */
const states = {};

for (const look of LOOKS) {
  /**
   * @param {string} name
   * @param {import("../screen.mjs").StateConfig} config
   */
  const add = (name, config) => {
    states[`${name}-${look.suffix}`] = config;
  };

  // O app abre no Quadro no desktop e na Lista no celular (a URL sem `visao`); o protótipo faz o mesmo.
  add("quadro-varias-admin", state("varias", "admin", look, SCOPED));
  add("quadro-poucas-admin", state("poucas", "admin", look, SCOPED));
  add("quadro-varias-colega", state("varias", "colega", look, OPERATOR));

  // O Quadro no celular (86%, snap): os dois lados clicam em "Quadro". A referência é uma rodada nova do
  // protótipo com o clique (`ref/` não a tem).
  add(
    "quadro-celular",
    state("varias", "admin", look, SCOPED, {
      sizes: [390],
      steps: {
        app: [appView("Quadro"), wait(900)],
        proto: [protoView("Quadro"), wait(600)],
      },
    }),
  );
  add(
    "quadro-poucas-celular",
    state("poucas", "admin", look, SCOPED, {
      sizes: [390],
      steps: {
        app: [appView("Quadro"), wait(900)],
        proto: [protoView("Quadro"), wait(600)],
      },
    }),
  );

  // Lista e Tabela: o app abre pela URL; o protótipo clica a visão.
  add(
    "lista-varias-admin",
    state("varias", "admin", look, `${SCOPED}&visao=lista`, {
      steps: { proto: [protoView("Lista"), wait(600)] },
      equivalence:
        "o app abre na Lista pela URL (visao=lista); o protótipo clica em Lista",
    }),
  );
  add(
    "tabela-varias-admin",
    state("varias", "admin", look, `${SCOPED}&visao=tabela`, {
      steps: { proto: [protoView("Tabela"), wait(600)] },
      equivalence:
        "o app abre na Tabela pela URL (visao=tabela); o protótipo clica em Tabela",
    }),
  );
  // O ULD sozinho tem 19 solicitações (cabem na página de 20): a página 2 existe em "Todos os setores" (76).
  // A paginação numerada só aparece a 1440 (no celular o protótipo mostra "Página 2 de 4", sem botão "2").
  add(
    "tabela-pagina-2",
    state(
      "varias",
      "admin",
      look,
      "/solicitacoes?setor=todos&visao=tabela&pagina=2",
      {
        sizes: [1440],
        steps: {
          proto: [
            PROTO_ALL_SECTORS,
            wait(900),
            protoView("Tabela"),
            wait(600),
            protoView("2"),
            wait(900),
          ],
        },
        equivalence:
          "o app abre em Todos os setores, na Tabela, página 2, pela URL; o protótipo clica Todos, Tabela e 2",
      },
    ),
  );

  // "Todos os setores": os dois lados clicam (o chip do setor aparece nos cartões e nas linhas).
  add(
    "todos-admin",
    state("varias", "admin", look, SCOPED, {
      steps: {
        app: [APP_ALL_SECTORS, wait(1500)],
        proto: [PROTO_ALL_SECTORS, wait(900)],
      },
    }),
  );

  // O sheet de filtros aberto: os dois lados clicam em "Filtros" (a pílula no desktop, o círculo no celular).
  add(
    "filtros-aberto",
    state("varias", "admin", look, SCOPED, {
      steps: { app: [FILTERS, wait(1000)], proto: [FILTERS, wait(900)] },
    }),
  );
  // Filtros ativos (pílulas no desktop, selo no círculo do celular): o app abre pela URL; o protótipo escolhe
  // os três no sheet e fecha. `destino=outro` é o "Outro" (a URL não tem como citar um destino da lista).
  add(
    "filtros-ativos",
    state(
      "varias",
      "admin",
      look,
      `${SCOPED}&status=entregue&periodo=30&destino=outro`,
      {
        steps: {
          proto: [
            FILTERS,
            wait(900),
            click({ role: "radio", name: "Entregue", exact: true }),
            wait(500),
            click({ role: "radio", name: "30 dias", exact: true }),
            wait(500),
            click({ role: "radio", name: "Outro", exact: true }),
            wait(500),
            click({ role: "button", name: "Fechar filtros" }),
            wait(900),
          ],
        },
        equivalence:
          "o app abre com status=entregue, periodo=30 e destino=outro na URL; o protótipo escolhe os três no sheet e fecha",
      },
    ),
  );

  // A busca: os dois lados digitam o mesmo termo do vocabulário.
  add(
    "busca",
    state("varias", "admin", look, SCOPED, {
      steps: { app: TYPE_SEARCH, proto: TYPE_SEARCH },
    }),
  );

  // Os vazios: sem nenhuma solicitação, e um filtro sem resultado (a busca num banco vazio).
  add("vazio-admin", state("vazio", "admin", look, SCOPED));
  add(
    "vazio-filtros",
    state("vazio", "admin", look, SCOPED, {
      steps: { app: TYPE_SEARCH, proto: TYPE_SEARCH },
    }),
  );
}

// 1280 (SE-E21): a área útil é 1000 e as colunas do Quadro passam a 340 e rolam.
states["quadro-varias-admin-escuro-1280"] = state(
  "varias",
  "admin",
  LOOKS[0],
  SCOPED,
  { sizes: [1280] },
);
states["quadro-varias-admin-claro-1280"] = state(
  "varias",
  "admin",
  LOOKS[1],
  SCOPED,
  { sizes: [1280] },
);
states["quadro-poucas-admin-escuro-1280"] = state(
  "poucas",
  "admin",
  LOOKS[0],
  SCOPED,
  { sizes: [1280] },
);

// A sidebar recolhida: o conteúdo ocupa a largura toda e o Quadro muda de corte; o botão tem um nome em cada lado.
states["sidebar-recolhida-quadro-escuro"] = state(
  "varias",
  "admin",
  LOOKS[0],
  SCOPED,
  {
    sizes: [1440],
    steps: {
      app: [click({ role: "button", name: "Alternar menu" }), wait(900)],
      proto: [
        click({ role: "button", name: "Alternar barra lateral" }),
        wait(900),
      ],
    },
  },
);

// Simulação de medida (nunca correção): abaixo de 860px o app tem alvos de 44 (T7, spec §2.4) onde o protótipo tem a
// altura do desktop. A Lista (o "Mover para…" de 42 e o ↗ de 32), o cartão do Quadro (o "Mover para" de 40, que o
// Button leva a 44 no celular) e os chips do sheet de filtros (40): separa, nos pares de 390, o deslocamento dos
// alvos do que sobra de verdade. VISUAL_REAL_44=1 a desliga e o par mede o app como ele é.
const MOBILE_DESKTOP_HEIGHTS = String.raw`@media (max-width: 859.98px) {
  [data-slot="request-list-row"] button.max-md\:h-11 { height: 42px !important; }
  article.rounded-\[22px\] button.h-10 { height: 40px !important; }
  [data-slot="request-list-row"] a.max-md\:size-11 { width: 32px !important; height: 32px !important; margin-top: -5px !important; }
  [role="radiogroup"] [role="radio"].h-10.max-md\:h-11 { height: 40px !important; min-width: 40px !important; }
}`;
if (process.env.VISUAL_REAL_44 !== "1") {
  for (const config of Object.values(states)) {
    if (config.css === undefined) config.css = MOBILE_DESKTOP_HEIGHTS;
  }
}

/** @type {import("../screen.mjs").ScreenConfig} */
const solicitacoes = {
  name: "solicitacoes",
  ready: "main",
  masks: `(${masks})()`,
  states,
};

export default solicitacoes;
