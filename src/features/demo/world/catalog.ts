import type { SectorColor } from "@/features/sectors/colors";
import type { ItemKind } from "@/lib/itemKinds";

// O catálogo do mundo inventado: setores, turnos, itens e destinos. Nomes genéricos do domínio de carga aérea;
// nada vem da planilha original.

export type DemoShift = {
  key: string;
  name: string;
  /** "HH:mm", hora de parede de São Paulo. */
  startsAt: string;
  endsAt: string;
};

export type DemoItem = {
  key: string;
  name: string;
  /** A unidade como o cadastro a guarda (texto: a da lista ou a digitada). */
  unit: string;
  kind: ItemKind;
  /** A faixa em que a contagem costuma ficar: o controle soma no período, o estoque vale a última contagem. */
  range: readonly [min: number, max: number];
};

// Quanto de histórico cada setor tem: nos `dense` turnos mais recentes todos têm passagem; depois, uma a cada
// `stride` turnos, até `reach` turnos para trás. Conta por TURNO ENCERRADO (do mais recente para o mais antigo),
// nunca por dia, para o total de passagens não variar com a hora do dia em que o mundo é restaurado.
export type DemoCoverage = { dense: number; stride: number; reach: number };

// Rascunhos que a demo mostra: um em andamento no turno que está rodando agora e um esquecido, sem nunca ter sido
// entregue (`staleAtRank`: a posição dele entre as passagens do setor, 0 é a mais recente).
export type DemoDrafts = { running: boolean; staleAtRank: number | null };

export type DemoSector = {
  key: string;
  name: string;
  color: SectorColor;
  shifts: readonly DemoShift[];
  items: readonly DemoItem[];
  coverage: DemoCoverage;
  drafts: DemoDrafts;
};

export const DEMO_SECTORS: readonly DemoSector[] = [
  {
    key: "uld",
    name: "ULD",
    color: "lilac",
    shifts: [
      { key: "manha", name: "Manhã", startsAt: "06:00", endsAt: "14:00" },
      { key: "tarde", name: "Tarde", startsAt: "14:00", endsAt: "22:00" },
      { key: "noite", name: "Noite", startsAt: "22:00", endsAt: "06:00" },
    ],
    items: [
      {
        key: "rede",
        name: "Rede danificada",
        unit: "unidade",
        kind: "control",
        range: [0, 4],
      },
      {
        key: "cinta",
        name: "Cinta rompida",
        unit: "unidade",
        kind: "control",
        range: [0, 5],
      },
      {
        key: "capa",
        name: "Capa plástica rasgada",
        unit: "unidade",
        kind: "control",
        range: [0, 3],
      },
      {
        key: "stretch",
        name: "Stretch",
        unit: "rolo",
        kind: "stock",
        range: [8, 40],
      },
      {
        key: "lacre",
        name: "Lacre",
        unit: "pacote",
        kind: "stock",
        range: [4, 20],
      },
    ],
    coverage: { dense: 12, stride: 6, reach: 63 },
    drafts: { running: true, staleAtRank: null },
  },
  {
    key: "doca",
    name: "Doca",
    color: "peach",
    shifts: [
      { key: "dia", name: "Dia", startsAt: "07:00", endsAt: "19:00" },
      { key: "noite", name: "Noite", startsAt: "19:00", endsAt: "07:00" },
    ],
    items: [
      {
        key: "volume",
        name: "Volume avariado",
        unit: "unidade",
        kind: "control",
        range: [0, 4],
      },
      {
        key: "palete-trocado",
        name: "Palete trocado",
        unit: "unidade",
        kind: "control",
        range: [0, 6],
      },
      {
        key: "palete-vazio",
        name: "Palete vazio",
        unit: "unidade",
        kind: "stock",
        range: [10, 45],
      },
      {
        key: "filme",
        name: "Filme plástico",
        unit: "rolo",
        kind: "stock",
        range: [5, 25],
      },
      {
        key: "etiqueta",
        name: "Etiqueta de volume",
        unit: "pacote",
        kind: "stock",
        range: [6, 30],
      },
    ],
    coverage: { dense: 6, stride: 8, reach: 42 },
    drafts: { running: false, staleAtRank: null },
  },
  {
    key: "patio",
    name: "Pátio",
    color: "sky",
    shifts: [
      { key: "manha", name: "Manhã", startsAt: "06:00", endsAt: "14:00" },
      { key: "tarde", name: "Tarde", startsAt: "14:00", endsAt: "22:00" },
    ],
    items: [
      {
        key: "equipamento",
        name: "Equipamento em manutenção",
        unit: "unidade",
        kind: "control",
        range: [0, 3],
      },
      {
        key: "calco-danificado",
        name: "Calço danificado",
        unit: "unidade",
        kind: "control",
        range: [0, 4],
      },
      {
        key: "calco",
        name: "Calço",
        unit: "par",
        kind: "stock",
        range: [6, 24],
      },
      {
        key: "cabo",
        name: "Cabo de reboque",
        unit: "unidade",
        kind: "stock",
        range: [3, 12],
      },
      {
        key: "areia",
        name: "Saco de areia",
        unit: "saco",
        kind: "stock",
        range: [10, 40],
      },
    ],
    coverage: { dense: 2, stride: 8, reach: 42 },
    drafts: { running: false, staleAtRank: 3 },
  },
];

/** Os destinos de pedido de material (valem para todos os setores). */
export const DEMO_DESTINATIONS: readonly { key: string; name: string }[] = [
  { key: "armazem", name: "Armazém Central" },
  { key: "exportacao", name: "Doca de Exportação" },
  { key: "importacao", name: "Doca de Importação" },
  { key: "terminal", name: "Terminal de Cargas" },
  { key: "oficina", name: "Oficina de Apoio" },
];

export function demoSectorByKey(key: string): DemoSector {
  const found = DEMO_SECTORS.find((entry) => entry.key === key);
  if (!found) throw new Error(`setor da demo inexistente: ${key}`);
  return found;
}

export function demoItemByKey(sector: DemoSector, key: string): DemoItem {
  const found = sector.items.find((entry) => entry.key === key);
  if (!found) throw new Error(`item da demo inexistente: ${sector.key}/${key}`);
  return found;
}

export function demoDestinationByKey(key: string): {
  key: string;
  name: string;
} {
  const found = DEMO_DESTINATIONS.find((entry) => entry.key === key);
  if (!found) throw new Error(`destino da demo inexistente: ${key}`);
  return found;
}
