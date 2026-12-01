export const PAGE_SIZE = 50;
// Telas de operação (o histórico de Passagens): páginas curtas, lidas no celular. O cadastro do admin segue em PAGE_SIZE.
export const OPERATION_PAGE_SIZE = 20;
export const CHOICE_LIST_LIMIT = 200;
export const MAX_PAGE = 10_000;

export type Page<T> = {
  rows: T[];
  total: number;
  page: number;
  pageCount: number;
  pageSize: number;
};

/** Lixo, zero, negativo, decimal, fora do teto ou ausente → 1. */
export function parsePage(raw: string | string[] | undefined): number {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (value === undefined || !/^\d+$/.test(value)) return 1;
  const page = Number(value);
  return page >= 1 && page <= MAX_PAGE ? page : 1;
}

/** Página fora do intervalo é clampada: a lista nunca fica vazia por engano. */
export function resolvePage(
  total: number,
  requested: number,
  pageSize = PAGE_SIZE,
): { page: number; pageCount: number; offset: number } {
  const size = Math.max(1, pageSize);
  const safeTotal = Math.max(0, total);
  const pageCount = Math.max(1, Math.ceil(safeTotal / size));
  const page = Math.min(Math.max(1, Math.floor(requested)), pageCount);
  return { page, pageCount, offset: (page - 1) * size };
}

/** Mantém os outros parâmetros (ex.: setor); a página 1 remove o parâmetro. */
export function buildPageHref(
  pathname: string,
  params: Record<string, string | undefined>,
  param: string,
  page: number,
): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (key !== param && value !== undefined) search.set(key, value);
  }
  if (page > 1) search.set(param, String(Math.floor(page)));
  const query = search.toString();
  return query === "" ? pathname : `${pathname}?${query}`;
}

/** 1, 2, 3, 4, 5 … 20 na primeira página; 1 … 9 10 11 … 20 no meio; 1 … 16…20 no fim. */
export function pageWindow(
  page: number,
  pageCount: number,
): (number | "gap")[] {
  if (pageCount <= 7)
    return Array.from(
      { length: Math.max(0, pageCount) },
      (_, index) => index + 1,
    );
  const from = Math.max(2, Math.min(page - 1, pageCount - 4));
  const to = Math.min(pageCount - 1, Math.max(page + 1, 5));
  const out: (number | "gap")[] = [1];
  if (from > 2) out.push("gap");
  for (let index = from; index <= to; index++) out.push(index);
  if (to < pageCount - 1) out.push("gap");
  out.push(pageCount);
  return out;
}
