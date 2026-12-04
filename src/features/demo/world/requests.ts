import type { RequestStatus } from "@/lib/requestStatuses";

import type { PlannedHandover } from "./handovers";
import { demoUuid } from "./ids";
import { earlier, HOUR_MS } from "./time";

// O plano das solicitações do mundo inventado: 15 pedidos de material em todos os status (solicitada, em trânsito,
// entregue e cancelada), a maioria com comentários, alguns parados há mais de 72 h. Os tempos são "horas atrás" em
// relação a `now`, nada de data fixa, e nenhum evento ou comentário cai no futuro (`planRequests` confere e lança).

export type PlannedRequestItem = { itemKey: string; quantity: number };

export type PlannedRequestEvent = {
  id: string;
  fromStatus: RequestStatus | null;
  toStatus: RequestStatus;
  changedBy: string;
  changedAt: Date;
};

export type PlannedRequestComment = {
  id: string;
  authorSlug: string;
  body: string;
  createdAt: Date;
  /** O motivo de um cancelamento fica ligado ao evento e nunca se apaga. */
  statusEventId: string | null;
};

export type PlannedRequest = {
  id: string;
  sectorKey: string;
  destinationKey: string | null;
  destinationOther: string | null;
  description: string;
  status: RequestStatus;
  createdBy: string;
  createdAt: Date;
  statusChangedAt: Date;
  /** A passagem em cujo formulário a solicitação nasceu (só quando o pedido caiu dentro do turno dela). */
  originHandoverId: string | null;
  items: PlannedRequestItem[];
  events: PlannedRequestEvent[];
  comments: PlannedRequestComment[];
};

type Step = { to: RequestStatus; afterH: number; by: string };
type CommentSpec = { by: string; afterH: number; body: string };

type RequestSpec = {
  n: number;
  sector: string;
  destination: { key: string } | { other: string };
  description: string;
  items: readonly [itemKey: string, quantity: number][];
  createdBy: string;
  createdAgoH: number;
  steps: readonly Step[];
  /** O motivo do cancelamento (obrigatório quando o último passo é `cancelled`). */
  cancelReason?: string;
  comments: readonly CommentSpec[];
};

const SPECS: readonly RequestSpec[] = [
  {
    n: 1,
    sector: "uld",
    destination: { key: "armazem" },
    description: "Reposição de stretch para a bancada 2",
    items: [["stretch", 12]],
    createdBy: "marina.duarte",
    createdAgoH: 6,
    steps: [],
    comments: [
      {
        by: "lucas.farias",
        afterH: 1.5,
        body: "Vi aqui, o stretch da bancada 2 acaba hoje mesmo.",
      },
    ],
  },
  {
    n: 2,
    sector: "uld",
    destination: { key: "exportacao" },
    description: "Lacres para o voo de exportação das 18h",
    items: [["lacre", 5]],
    createdBy: "lucas.farias",
    createdAgoH: 30,
    steps: [{ to: "in_transit", afterH: 3, by: "helena.marques" }],
    comments: [
      {
        by: "helena.marques",
        afterH: 2.5,
        body: "Separei cinco pacotes no armazém, saem no próximo carrinho.",
      },
      {
        by: "lucas.farias",
        afterH: 26,
        body: "Ainda não chegaram na doca de exportação, alguém acompanha?",
      },
      {
        by: "helena.marques",
        afterH: 28,
        body: "Estão no carrinho do turno da tarde, devem chegar em breve.",
      },
    ],
  },
  {
    n: 3,
    sector: "uld",
    destination: { key: "importacao" },
    description: "Stretch e lacres para a doca de importação",
    items: [
      ["stretch", 6],
      ["lacre", 3],
    ],
    createdBy: "marina.duarte",
    createdAgoH: 120,
    steps: [
      { to: "in_transit", afterH: 4, by: "otavio.brandao" },
      { to: "delivered", afterH: 20, by: "marina.duarte" },
    ],
    comments: [
      { by: "otavio.brandao", afterH: 3, body: "Aprovado, sai hoje à tarde." },
      {
        by: "marina.duarte",
        afterH: 25,
        body: "Recebido na doca, quantidade conferida.",
      },
    ],
  },
  {
    n: 4,
    sector: "uld",
    destination: { other: "Almoxarifado do hangar 2" },
    description:
      "Troca das redes danificadas da semana, enviar seis do estoque central",
    items: [],
    createdBy: "lucas.farias",
    createdAgoH: 100,
    steps: [],
    comments: [
      {
        by: "marina.duarte",
        afterH: 20,
        body: "Alguém do almoxarifado já viu este pedido?",
      },
      {
        by: "lucas.farias",
        afterH: 48,
        body: "Perguntei no balcão e ficaram de verificar o estoque.",
      },
      {
        by: "helena.marques",
        afterH: 70,
        body: "Vou cobrar o almoxarifado hoje.",
      },
    ],
  },
  {
    n: 5,
    sector: "uld",
    destination: { key: "armazem" },
    description: "Pedido duplicado de stretch",
    items: [["stretch", 10]],
    createdBy: "marina.duarte",
    createdAgoH: 220,
    steps: [{ to: "cancelled", afterH: 2, by: "marina.duarte" }],
    cancelReason: "Pedido feito duas vezes, mantido o da manhã.",
    comments: [],
  },
  {
    n: 6,
    sector: "uld",
    destination: { key: "terminal" },
    description: "Lacres para o inventário mensal",
    items: [["lacre", 8]],
    createdBy: "lucas.farias",
    createdAgoH: 340,
    steps: [
      { to: "in_transit", afterH: 5, by: "helena.marques" },
      { to: "delivered", afterH: 22, by: "lucas.farias" },
    ],
    comments: [
      {
        by: "helena.marques",
        afterH: 4,
        body: "Inventário marcado para sexta, os lacres entram antes.",
      },
    ],
  },
  {
    n: 7,
    sector: "uld",
    destination: { key: "oficina" },
    description: "Capas plásticas novas para as ULDs da posição 6",
    items: [],
    createdBy: "marina.duarte",
    createdAgoH: 150,
    steps: [{ to: "in_transit", afterH: 48, by: "otavio.brandao" }],
    comments: [
      {
        by: "otavio.brandao",
        afterH: 48,
        body: "Pedi à oficina, o prazo é de três dias úteis.",
      },
      {
        by: "marina.duarte",
        afterH: 120,
        body: "Nenhuma novidade? As capas estão acabando.",
      },
    ],
  },
  {
    n: 8,
    sector: "doca",
    destination: { key: "armazem" },
    description: "Etiquetas de volume para a esteira 3",
    items: [["etiqueta", 10]],
    createdBy: "thiago.pacheco",
    createdAgoH: 84,
    steps: [],
    comments: [
      {
        by: "larissa.moura",
        afterH: 10,
        body: "Na esteira 3 sobraram só duas etiquetas.",
      },
      {
        by: "thiago.pacheco",
        afterH: 60,
        body: "Continua sem etiqueta, estamos usando as da esteira 1.",
      },
    ],
  },
  {
    n: 9,
    sector: "doca",
    destination: { key: "importacao" },
    description: "Paletes vazios para a doca de importação",
    items: [["palete-vazio", 15]],
    createdBy: "larissa.moura",
    createdAgoH: 20,
    steps: [{ to: "in_transit", afterH: 2, by: "otavio.brandao" }],
    comments: [
      {
        by: "otavio.brandao",
        afterH: 1.5,
        body: "Autorizado, saem 15 paletes do pátio.",
      },
      {
        by: "larissa.moura",
        afterH: 12,
        body: "Os paletes chegam por volta das 16h?",
      },
    ],
  },
  {
    n: 10,
    sector: "doca",
    destination: { key: "exportacao" },
    description: "Filme plástico para o turno da noite",
    items: [["filme", 8]],
    createdBy: "thiago.pacheco",
    createdAgoH: 200,
    steps: [
      { to: "in_transit", afterH: 6, by: "helena.marques" },
      { to: "delivered", afterH: 14, by: "larissa.moura" },
    ],
    comments: [],
  },
  {
    n: 11,
    sector: "doca",
    destination: { other: "Área de descarte" },
    description: "Paletes extras para o teste de carga",
    items: [["palete-vazio", 20]],
    createdBy: "larissa.moura",
    createdAgoH: 60,
    steps: [{ to: "cancelled", afterH: 8, by: "helena.marques" }],
    cancelReason:
      "O teste de carga foi adiado e os paletes não serão necessários agora.",
    comments: [],
  },
  {
    n: 12,
    sector: "patio",
    destination: { key: "oficina" },
    description: "Calços novos para a posição 12",
    items: [["calco", 6]],
    createdBy: "gustavo.cardoso",
    createdAgoH: 3,
    steps: [],
    comments: [
      {
        by: "camila.rocha",
        afterH: 1,
        body: "A posição 12 está sem calço desde a manhã.",
      },
    ],
  },
  {
    n: 13,
    sector: "patio",
    destination: { key: "armazem" },
    description: "Cabo de reboque reserva",
    items: [["cabo", 2]],
    createdBy: "camila.rocha",
    createdAgoH: 52,
    steps: [{ to: "in_transit", afterH: 20, by: "otavio.brandao" }],
    comments: [
      {
        by: "otavio.brandao",
        afterH: 19,
        body: "Comprado, aguardando a entrega do fornecedor.",
      },
      {
        by: "camila.rocha",
        afterH: 40,
        body: "Confirmando: o cabo reserva chega amanhã?",
      },
    ],
  },
  {
    n: 14,
    sector: "patio",
    destination: { key: "terminal" },
    description: "Sacos de areia para a área de lavagem",
    items: [["areia", 20]],
    createdBy: "gustavo.cardoso",
    createdAgoH: 270,
    steps: [
      { to: "in_transit", afterH: 8, by: "helena.marques" },
      { to: "delivered", afterH: 30, by: "camila.rocha" },
    ],
    comments: [
      {
        by: "helena.marques",
        afterH: 7,
        body: "Pedido aprovado, entrega em até dois dias.",
      },
    ],
  },
  {
    n: 15,
    sector: "patio",
    destination: { key: "armazem" },
    description: "Reposição mensal de calços",
    items: [["calco", 12]],
    createdBy: "camila.rocha",
    createdAgoH: 410,
    steps: [
      { to: "in_transit", afterH: 24, by: "otavio.brandao" },
      { to: "delivered", afterH: 26, by: "gustavo.cardoso" },
    ],
    comments: [],
  },
];

function atHoursAfter(base: Date, hours: number): Date {
  return new Date(base.getTime() + hours * HOUR_MS);
}

// A passagem do mesmo setor em cujo turno o pedido nasceu: criada antes do pedido e ainda não entregue (ou entregue
// depois dele). É o que o formulário da passagem faz ao criar uma solicitação.
function originOf(
  sectorKey: string,
  createdAt: Date,
  now: Date,
  handovers: readonly PlannedHandover[],
): string | null {
  const match = handovers.find(
    (handover) =>
      handover.sectorKey === sectorKey &&
      handover.createdAt.getTime() <= createdAt.getTime() &&
      createdAt.getTime() <=
        (handover.deliveredAt ?? earlier(handover.shiftEndsAt, now)).getTime(),
  );
  return match?.id ?? null;
}

function plan(
  spec: RequestSpec,
  now: Date,
  handovers: readonly PlannedHandover[],
) {
  const createdAt = atHoursAfter(now, -spec.createdAgoH);
  const requestId = demoUuid("request", String(spec.n));

  const events: PlannedRequestEvent[] = [
    {
      id: demoUuid("request-event", String(spec.n), "0"),
      fromStatus: null,
      toStatus: "requested",
      changedBy: spec.createdBy,
      changedAt: createdAt,
    },
  ];
  let status: RequestStatus = "requested";
  let cursor = createdAt;
  for (const [index, step] of spec.steps.entries()) {
    cursor = atHoursAfter(cursor, step.afterH);
    events.push({
      id: demoUuid("request-event", String(spec.n), String(index + 1)),
      fromStatus: status,
      toStatus: step.to,
      changedBy: step.by,
      changedAt: cursor,
    });
    status = step.to;
  }

  const comments: PlannedRequestComment[] = spec.comments.map(
    (comment, index) => ({
      id: demoUuid("request-comment", String(spec.n), String(index)),
      authorSlug: comment.by,
      body: comment.body,
      createdAt: atHoursAfter(createdAt, comment.afterH),
      statusEventId: null,
    }),
  );
  const last = events[events.length - 1];
  if (!last) throw new Error(`demo: solicitação ${spec.n} sem eventos`);
  if (status === "cancelled") {
    if (!spec.cancelReason) {
      throw new Error(`demo: solicitação ${spec.n} cancelada sem motivo`);
    }
    comments.push({
      id: demoUuid("request-comment", String(spec.n), "motivo"),
      authorSlug: last.changedBy,
      body: spec.cancelReason,
      createdAt: last.changedAt,
      statusEventId: last.id,
    });
  }
  comments.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());

  for (const instant of [
    ...events.map((event) => event.changedAt),
    ...comments.map((comment) => comment.createdAt),
  ]) {
    if (instant.getTime() > now.getTime()) {
      throw new Error(`demo: solicitação ${spec.n} com instante no futuro`);
    }
  }

  const planned: PlannedRequest = {
    id: requestId,
    sectorKey: spec.sector,
    destinationKey: "key" in spec.destination ? spec.destination.key : null,
    destinationOther:
      "other" in spec.destination ? spec.destination.other : null,
    description: spec.description,
    status,
    createdBy: spec.createdBy,
    createdAt,
    statusChangedAt: last.changedAt,
    originHandoverId: originOf(spec.sector, createdAt, now, handovers),
    items: spec.items.map(([itemKey, quantity]) => ({ itemKey, quantity })),
    events,
    comments,
  };
  return planned;
}

/**
 * As solicitações do mundo inventado para o instante `now`, na ordem do cadastro (a mais antiga na lista é a primeira
 * criada). `handovers` é o plano das passagens: serve para ligar alguns pedidos à passagem em cujo turno nasceram.
 */
export function planRequests(
  now: Date,
  handovers: readonly PlannedHandover[],
): PlannedRequest[] {
  return SPECS.map((spec) => plan(spec, now, handovers));
}
