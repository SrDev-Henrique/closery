// Configuração das telas Solicitação completa (handoff #5) e Preview da solicitação (handoff #4 §8), refeitas: pares do
// protótipo com pessoas e textos inventados. As cópias da página são `proto/<solicitação>-<perfil>-<tema>.html` (fora do
// git, feitas pelo proto.mjs com o proto.config.mjs da branch; as quatro solicitações são as de `DETAIL_REQUESTS`); as do
// preview são as da E (`varias-admin-<tema>`, copiadas para a mesma pasta: o `protoDir` não sobe de pasta). O relógio
// visual (`bun run visual:app`) parte de 27/11/2026 18:00, o dia que o protótipo congela.
//
// A página abre pela URL `/solicitacoes/{request}` (o `request` do state.json do seed `solicitacao-detalhe:*`); o
// preview abre pelo clique no primeiro cartão do Quadro (1440) ou na primeira linha da Lista (390) de `solicitacoes:varias`.
//
// Os dois lados falam com nomes diferentes: o app mostra os 7 comentários da separação (o limite é 50) e o protótipo abre
// com 4 e expande no clique de "Ver comentários anteriores"; o rótulo do "Apagar" é "…26/11/2026, 11:48" no app e
// "…26/11/2026 às 11:48" no protótipo (o alvo é o prefixo e o fim); o botão "Cancelar solicitação" da página e o de dentro
// do diálogo têm o mesmo nome (o de dentro se acha pelo `[role="dialog"]`); a sidebar tem um nome em cada lado. Onde só um
// lado clica, a `equivalence` diz como o outro chega ao mesmo estado.
//
// A simulação de medida dos 44px do celular (T7) não entra: o passe de pixel (C4) decide por estado se precisa, e o desvio
// fica declarado no pixel.md.
import { REQUEST_COMMENTS } from "../vocabulary.mjs";

/** @typedef {{ suffix: "escuro" | "claro", theme: "dark" | "light" }} Look */

/** @type {readonly Look[]} */
const LOOKS = [
  { suffix: "escuro", theme: "dark" },
  { suffix: "claro", theme: "light" },
];

const PAGE = "/solicitacoes/{request}";
const LIST = "/solicitacoes?setor={setor}";

/** @param {number} ms */
const wait = (ms) => ({ kind: "wait", ms });
/** @param {import("../screen.mjs").Target} target */
const click = (target) => ({ kind: "click", target });
/** @param {string} name */
const button = (name) => click({ role: "button", name, exact: true });

// O protótipo mostra 4 comentários e expande no clique; o app já mostra os 7.
const EARLIER = [button("Ver comentários anteriores"), wait(700)];
const EXPANDED_EQUIVALENCE =
  "o app lista os 7 comentários (o limite é 50); o protótipo abre com 4 e o passo clica em Ver comentários anteriores para mostrar os 7";

const OPEN_CANCEL = [button("Cancelar solicitação"), wait(900)];
// O botão de dentro do diálogo, achado pela ordem do DOM: o rodapé vem antes do X, então o último botão é o
// que confirma (o protótipo não tem `data-slot`, e o da página se chama igual).
const CONFIRM_CANCEL = [
  click({ css: '[role="dialog"] button:last-child' }),
  wait(700),
];
// O "Apagar" do último comentário (Ana, 26/11/2026 11:48). O rótulo do app e o do protótipo usam o mesmo "às".
const DELETE_LAST = [
  click({
    css: '[aria-label^="Apagar comentário de 26/11/2026"][aria-label$="11:48"]',
  }),
  wait(900),
];
const COMPOSER = {
  css: 'textarea[placeholder="Escreva para a equipe do setor"]',
};
// O protótipo só confirma o texto no `change` (ao sair do campo): os dois lados saem com Tab.
const TYPE_COMMENT = [
  {
    kind: "fill",
    target: COMPOSER,
    value: REQUEST_COMMENTS[1] ?? "",
  },
  { kind: "press", key: "Tab" },
  wait(500),
];

// O preview: a solicitação "Separar material para a vistoria de sexta" de Bruno (a primeira do protótipo; a ordem do app
// é outra, SD-D2), no cartão do Quadro (1440) ou na linha da Lista (390). No app o clique cai no link da
// descrição (o link esticado cobre o cartão); no protótipo, no texto da descrição (o `onClick` é do `<li>`).
const APP_OPEN_PREVIEW = click({
  css: `li:has-text("vistoria de sexta"):has-text("Bruno Teste") [data-slot="request-card-link"], [data-slot="request-list-row"]:has-text("vistoria de sexta"):has-text("Bruno Teste") a:not([aria-label])`,
});
const PROTO_OPEN_PREVIEW = click({ css: "section[aria-label] ul > li p" });

/**
 * A página `/solicitacoes/{request}` com a solicitação do estado `seed`; a cópia do protótipo é a mesma solicitação.
 * @param {string} seed  "separacao" | "parada" | "entregue" | "cancelada" | "inativo"
 * @param {"admin" | "colega"} profile
 * @param {Look} look
 * @param {Partial<import("../screen.mjs").StateConfig>} [extra]
 * @returns {import("../screen.mjs").StateConfig}
 */
function page(seed, profile, look, extra = {}) {
  return {
    seed: `solicitacao-detalhe:${seed}`,
    person: profile === "colega" ? "carla" : "ana",
    theme: look.theme,
    path: PAGE,
    proto: `${seed}-${profile}-${look.suffix}`,
    ...extra,
  };
}

/**
 * O preview aberto sobre o Quadro ou a Lista do ULD (o seed da E, 76 solicitações) com a cópia da E.
 * @param {Look} look
 * @param {Partial<import("../screen.mjs").StateConfig>} extra
 * @returns {import("../screen.mjs").StateConfig}
 */
function preview(look, extra) {
  return {
    seed: "solicitacoes:varias",
    person: "ana",
    theme: look.theme,
    path: LIST,
    proto: `varias-admin-${look.suffix}`,
    viewportOnly: true,
    ...extra,
  };
}

// As máscaras (nos dois lados, a união): a sidebar do shell, as imagens (os avatares são por rota no app e data URI no
// protótipo) e o cabeçalho do shell (76px). O `aside` só conta se encosta na borda esquerda.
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
  const expanded = {
    steps: { proto: EARLIER },
    equivalence: EXPANDED_EQUIVALENCE,
  };

  // A página (1440 e 390): a de separação (a Ana e a Carla) e a inativa mostram os 7 comentários; as outras, 1 ou nenhum.
  add("separacao-admin", page("separacao", "admin", look, expanded));
  add("separacao-colega", page("separacao", "colega", look, expanded));
  add("inativo-admin", page("inativo", "admin", look, expanded));
  add("parada-admin", page("parada", "admin", look));
  add("entregue-admin", page("entregue", "admin", look));
  add("cancelada-admin", page("cancelada", "admin", look));

  // Os diálogos e o compositor, sobre a de separação. Os dois lados clicam (ou digitam): nada de equivalência.
  add(
    "dialogo-cancelar",
    page("separacao", "admin", look, {
      viewportOnly: true,
      steps: { app: OPEN_CANCEL, proto: OPEN_CANCEL },
    }),
  );
  add(
    "dialogo-cancelar-erro",
    page("separacao", "admin", look, {
      viewportOnly: true,
      steps: {
        app: [...OPEN_CANCEL, ...CONFIRM_CANCEL],
        proto: [...OPEN_CANCEL, ...CONFIRM_CANCEL],
      },
    }),
  );
  add(
    "dialogo-apagar",
    page("separacao", "admin", look, {
      viewportOnly: true,
      steps: { app: DELETE_LAST, proto: [...EARLIER, ...DELETE_LAST] },
    }),
  );
  add(
    "compositor-digitando",
    page("separacao", "admin", look, {
      steps: { app: TYPE_COMMENT, proto: [...EARLIER, ...TYPE_COMMENT] },
    }),
  );

  // O preview (README #4 §8): o clique abre o painel (soft navigation no app: espera a resposta e a entrada).
  const OPEN_APP = [APP_OPEN_PREVIEW, wait(1500)];
  const OPEN_PROTO = [PROTO_OPEN_PREVIEW, wait(1200)];
  add(
    "preview-quadro",
    preview(look, {
      sizes: [1440],
      steps: { app: OPEN_APP, proto: OPEN_PROTO },
    }),
  );
  add(
    "preview-lista",
    preview(look, {
      sizes: [390],
      steps: { app: OPEN_APP, proto: OPEN_PROTO },
    }),
  );
  // O cancelamento inline do preview: o bloco `--danger` no lugar dos botões (nos dois tamanhos).
  add(
    "preview-cancelar",
    preview(look, {
      steps: {
        app: [...OPEN_APP, button("Cancelar solicitação"), wait(700)],
        proto: [...OPEN_PROTO, button("Cancelar solicitação"), wait(700)],
      },
    }),
  );

  // 1200 (SF-E22: área útil 920, uma coluna e o h1 de 60) em separação e cancelada; 1100 (área útil 820, h1 de 48) em
  // separação. O tema vem antes da largura no nome, como o 1280 de Solicitações.
  states[`separacao-admin-${look.suffix}-1200`] = page(
    "separacao",
    "admin",
    look,
    { sizes: [1200], ...expanded },
  );
  states[`cancelada-admin-${look.suffix}-1200`] = page(
    "cancelada",
    "admin",
    look,
    { sizes: [1200] },
  );
  states[`separacao-admin-${look.suffix}-1100`] = page(
    "separacao",
    "admin",
    look,
    { sizes: [1100], ...expanded },
  );
}

// A sidebar recolhida: a área útil cresce e a página muda de corte; o botão tem um nome em cada lado, e o protótipo
// também expande os comentários (os dois lados clicam: sem equivalência).
states["sidebar-recolhida-separacao-escuro"] = page(
  "separacao",
  "admin",
  /** @type {Look} */ (LOOKS[0]),
  {
    sizes: [1440],
    steps: {
      app: [click({ role: "button", name: "Alternar menu" }), wait(900)],
      proto: [
        ...EARLIER,
        click({ role: "button", name: "Alternar barra lateral" }),
        wait(900),
      ],
    },
  },
);

/** @type {import("../screen.mjs").ScreenConfig} */
const solicitacaoDetalhe = {
  name: "solicitacao-detalhe",
  ready: "main",
  masks: `(${masks})()`,
  states,
};

export default solicitacaoDetalhe;
