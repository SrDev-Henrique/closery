// O mundo visual inventado (spec §5.4): as pessoas, a senha de teste e os textos que o seed grava e
// que as cópias do protótipo recebem no lugar dos originais. É a única fonte: com o mesmo texto dos
// dois lados, o pixel compara igual com igual. Nada aqui vem de protótipo nem de screenshot.

/** @typedef {"ana" | "bruno" | "carla" | "diego"} VisualPersonKey */
/** @typedef {{ name: string, email: string, role: "admin" | "operator" }} VisualPerson */
/** @typedef {"lilac" | "peach" | "sky" | "green" | "pink"} VisualSectorColor */
/** @typedef {{ name: string, color: VisualSectorColor }} VisualSector */
/** @typedef {{ name: string, startsAt: string, endsAt: string }} VisualShift */
/** @typedef {{ destination: string, description: string }} VisualRequestText */
/** @typedef {{ destination: string, description: string, status: "delivered" | "cancelled" | "in_transit" }} VisualHistoryRequest */
/**
 * @typedef {Object} VisualTexts
 * @property {string} pendingNextShift
 * @property {readonly VisualRequestText[]} staleRequests
 * @property {{ destination: string, descriptionPrefix: string }} recentRequests
 * @property {{ occurrences: string, nextShift: string, note: string, correctionOld: string, correctionReason: string, receiptNote: string, countReason: string }} history
 * @property {readonly VisualHistoryRequest[]} historyRequests
 * @property {string} cancelReason
 */

/**
 * Congela o objeto e tudo dentro dele.
 * @template T
 * @param {T} value
 * @returns {T}
 */
function freeze(value) {
  if (value && typeof value === "object") {
    for (const inner of Object.values(value)) freeze(inner);
    Object.freeze(value);
  }
  return value;
}

/** @type {Readonly<Record<VisualPersonKey, Readonly<VisualPerson>>>} */
export const VISUAL_PEOPLE = freeze({
  ana: { name: "Ana Teste", email: "ana.teste@example.com", role: "admin" },
  bruno: {
    name: "Bruno Teste",
    email: "bruno.teste@example.com",
    role: "operator",
  },
  carla: {
    name: "Carla Teste",
    email: "carla.teste@example.com",
    role: "operator",
  },
  diego: {
    name: "Diego Teste",
    email: "diego.teste@example.com",
    role: "operator",
  },
});

/** A senha das quatro pessoas: a mesma do E2E (e2e/helpers.ts). */
export const VISUAL_PASSWORD = "senha-de-teste-123";

/** @type {readonly Readonly<VisualSector>[]} */
export const VISUAL_SECTORS = freeze([
  { name: "ULD", color: "lilac" },
  { name: "Carga", color: "peach" },
  { name: "Operações", color: "sky" },
  { name: "Rampa", color: "green" },
]);

/** Os mesmos três turnos em cada setor. @type {readonly Readonly<VisualShift>[]} */
export const VISUAL_SHIFTS = freeze([
  { name: "Turno 1", startsAt: "06:00", endsAt: "14:00" },
  { name: "Turno 2", startsAt: "14:00", endsAt: "22:00" },
  { name: "Turno 3", startsAt: "22:00", endsAt: "06:00" },
]);

/** Itens por setor: todos `control`, unidade `unidade` (no estado rico o Stretch vira `stock` em `rolo`). @type {Readonly<Record<string, readonly string[]>>} */
export const VISUAL_ITEMS = freeze({
  ULD: ["Rede de proteção", "Stretch", "Cinta azul"],
  Carga: ["Palete", "Capa plástica"],
  Operações: ["Cone", "Rádio"],
  Rampa: ["Calço", "Etiqueta"],
});

/** @type {readonly string[]} */
export const VISUAL_DESTINATIONS = freeze([
  "Doca Norte",
  "Doca Sul",
  "Armazém 3",
  "Terminal B",
  "Box 7",
]);

/** @type {Readonly<VisualTexts>} */
export const VISUAL_TEXTS = freeze({
  pendingNextShift:
    "Conferir as duas ULDs da doca norte no começo do turno.\nCapa da posição 6 separada para troca.",
  // Na ordem do seed: solicitada há 4 dias e 2 h; em trânsito (criada há 5 dias, mudou há 3 dias e
  // 5 h); solicitada há 3 dias e 1 h.
  staleRequests: [
    { destination: "Doca Norte", description: "Capas novas para a doca norte" },
    { destination: "Doca Sul", description: "Reposição de cintas azuis" },
    { destination: "Armazém 3", description: "Calços de borracha, 2 caixas" },
  ],
  // "Pedido recente 1" a "Pedido recente 4", criadas há 1 a 4 h.
  recentRequests: {
    destination: "Terminal B",
    descriptionPrefix: "Pedido recente",
  },
  history: {
    occurrences: "Rampa parada por 40 minutos por causa do vento.",
    nextShift: "Conferir as capas da posição 6.\nRepor stretch no box 2.",
    note: "Uma com defeito",
    correctionOld: "Rampa parada.",
    correctionReason: "Faltou o tempo de parada",
    receiptNote: "Conferido com a doca norte.",
    countReason: "Contagem refeita com a doca",
  },
  historyRequests: [
    {
      destination: "Doca Norte",
      description: "Cintas azuis, 3 caixas",
      status: "delivered",
    },
    {
      destination: "Doca Sul",
      description: "Capas novas para o box 1",
      status: "delivered",
    },
    {
      destination: "Box 7",
      description: "Calços extras (duplicado)",
      status: "cancelled",
    },
    {
      destination: "Armazém 3",
      description: "Etiquetas de teste",
      status: "in_transit",
    },
    {
      destination: "Terminal B",
      description: "Sacos de teste, 1 fardo",
      status: "delivered",
    },
  ],
  cancelReason: "Aberta por engano, sem necessidade",
});

/**
 * As 18 descrições do gerador das solicitações de Solicitações (handoff #4): `(i * 7) % 18`. A ordem é a
 * das cópias do protótipo; trocar uma frase aqui obriga a regerar as cópias.
 * @type {readonly string[]}
 */
export const REQUEST_DESCRIPTIONS = freeze([
  "Repor capas plásticas da doca norte",
  "Levar cintas azuis para o terminal B",
  "Separar 20 calços para o turno da noite",
  "Trocar a rede de proteção da posição 6",
  "Etiquetas novas para os paletes do box 7",
  "Buscar ULDs vazias no armazém 3",
  "Luvas novas para a equipe da rampa",
  "Devolver o stretch emprestado pela doca sul",
  "Rádios carregados para o início do turno",
  "Produtos de limpeza para a doca sul",
  "Cones extras para a área de manobra",
  "Recolher capas usadas do terminal B",
  "Conferir o estoque de cintas antes do fechamento",
  "Enviar 12 redes de proteção para o box 2",
  "Recolher stretch solto perto da doca norte",
  "Substituir etiquetas rasgadas dos contêineres",
  "Separar material para a vistoria de sexta",
  "Levar calços extras para o armazém 3",
]);

/**
 * Os 6 comentários do gerador (`(i + j) % 6`).
 * @type {readonly string[]}
 */
export const REQUEST_COMMENTS = freeze([
  "Separado, esperando o carrinho.",
  "Pode deixar no box 2, por favor.",
  "Faltou uma unidade, completo amanhã.",
  "Chegou tudo certo, obrigado.",
  "Alguém confere a quantidade?",
  "Passo na doca às 15h para buscar.",
]);

/**
 * O texto livre do "Outro" destino (`i % 2`): nunca repete um destino da lista.
 * @type {readonly string[]}
 */
export const REQUEST_OTHER_DESTINATIONS = freeze(["Hangar 9", "Portão 4"]);

/**
 * Os motivos do cancelamento (`i % 2`); o primeiro é o do mundo (`VISUAL_TEXTS.cancelReason`).
 * @type {readonly string[]}
 */
export const REQUEST_REASONS = freeze([
  VISUAL_TEXTS.cancelReason,
  "O material apareceu no próprio setor.",
]);

/** @typedef {"requested" | "in_transit" | "delivered" | "cancelled"} VisualRequestStatus */
/** @typedef {"separacao" | "parada" | "entregue" | "cancelada"} VisualDetailKey */
/** @typedef {{ name: string, quantity: number, unit: string }} VisualDetailItem */
/** @typedef {{ to: VisualRequestStatus, by: VisualPersonKey, at: string, reason?: string }} VisualDetailEvent */
/** @typedef {{ by: VisualPersonKey, at: string, body: string }} VisualDetailComment */
/**
 * @typedef {Object} VisualDetailRequest
 * @property {VisualRequestStatus} status
 * @property {number} daysInStatus          os "N dias neste status" que o protótipo mostra (`dis`)
 * @property {string} sector
 * @property {string | null} destination    o destino da lista, ou null quando é o "Outro"
 * @property {string | null} destinationOther
 * @property {VisualPersonKey} createdBy
 * @property {string} createdAt             "AAAA-MM-DD HH:MM", hora de São Paulo
 * @property {string} description
 * @property {{ shift: string, date: string } | null} origin   a passagem em que foi criada (turno do setor e dia operacional)
 * @property {readonly VisualDetailItem[]} items     na ordem do cadastro do setor (a que o app lista)
 * @property {readonly VisualDetailEvent[]} events   depois da criação (a criação é implícita: `createdBy` em `createdAt`)
 * @property {readonly VisualDetailComment[]} comments  comentários comuns; o motivo do cancelamento nasce do `reason` do evento
 */

/**
 * As quatro solicitações do detalhe (handoff #5): o seed `solicitacao-detalhe:*` as grava e as cópias do protótipo mostram
 * as mesmas, em textos inventados. Os instantes são absolutos (a página mostra "25/11/2026 às 09:56"); o relógio visual
 * parte de 27/11/2026 18:00. O `inativo` é a de separação com o setor ULD desligado e não tem linha aqui.
 * @type {Readonly<Record<VisualDetailKey, Readonly<VisualDetailRequest>>>}
 */
export const DETAIL_REQUESTS = freeze({
  separacao: {
    status: "in_transit",
    daysInStatus: 2,
    sector: "ULD",
    destination: "Doca Norte",
    destinationOther: null,
    createdBy: "bruno",
    createdAt: "2026-11-25 09:56",
    description:
      "Separar as redes de proteção recolhidas na doca norte para conferência.\nDuas estão rasgadas na borda e precisam de troca antes do voo da noite; as outras voltam para o estoque.",
    origin: { shift: "Turno 3", date: "2026-11-25" },
    items: [
      { name: "Rede de proteção", quantity: 12, unit: "unidade" },
      { name: "Stretch", quantity: 2, unit: "rolo" },
      { name: "Cinta azul", quantity: 4, unit: "unidade" },
    ],
    events: [{ to: "in_transit", by: "diego", at: "2026-11-25 14:20" }],
    comments: [
      {
        by: "bruno",
        at: "2026-11-25 10:02",
        body: "Separei as redes no box 2; falta conferir as duas da posição 6.",
      },
      {
        by: "diego",
        at: "2026-11-25 14:18",
        body: "Peguei as redes, sigo para a doca norte.",
      },
      {
        by: "carla",
        at: "2026-11-25 16:40",
        body: "Confirmem a quantidade de cintas, por favor.",
      },
      { by: "bruno", at: "2026-11-26 07:15", body: "Cintas conferidas." },
      {
        by: "carla",
        at: "2026-11-26 09:30",
        body: "O stretch chegou molhado; separei um rolo para secar hoje.",
      },
      {
        by: "diego",
        at: "2026-11-26 10:05",
        body: "Levo o restante no fim do Turno 1.",
      },
      {
        by: "ana",
        at: "2026-11-26 11:48",
        body: "Combinado. Aviso a doca norte quando chegar.",
      },
    ],
  },
  parada: {
    status: "requested",
    daysInStatus: 4,
    sector: "ULD",
    destination: "Armazém 3",
    destinationOther: null,
    createdBy: "carla",
    createdAt: "2026-11-23 08:10",
    description: "Repor stretch para o fechamento das ULDs.",
    origin: null,
    items: [{ name: "Stretch", quantity: 6, unit: "rolo" }],
    events: [],
    comments: [],
  },
  entregue: {
    status: "delivered",
    daysInStatus: 4,
    sector: "ULD",
    destination: null,
    destinationOther: REQUEST_OTHER_DESTINATIONS[0],
    createdBy: "bruno",
    createdAt: "2026-11-19 11:35",
    description: "Levar redes de proteção extras para o hangar.",
    origin: null,
    items: [
      { name: "Rede de proteção", quantity: 10, unit: "unidade" },
      { name: "Cinta azul", quantity: 5, unit: "unidade" },
    ],
    events: [
      { to: "in_transit", by: "carla", at: "2026-11-21 16:22" },
      { to: "delivered", by: "ana", at: "2026-11-23 21:45" },
    ],
    comments: [
      {
        by: "bruno",
        at: "2026-11-19 12:08",
        body: "Deixar com a equipe da noite, por favor.",
      },
    ],
  },
  cancelada: {
    status: "cancelled",
    daysInStatus: 6,
    sector: "Carga",
    destination: "Terminal B",
    destinationOther: null,
    createdBy: "carla",
    createdAt: "2026-11-20 07:40",
    description: "Capas plásticas para os paletes da manhã.",
    origin: { shift: "Turno 1", date: "2026-11-20" },
    items: [],
    events: [
      {
        to: "cancelled",
        by: "ana",
        at: "2026-11-21 10:12",
        reason: REQUEST_REASONS[1],
      },
    ],
    comments: [],
  },
});
