// A grade dos cartões do hub de /admin: 1 coluna no celular (abaixo de 860), 2 acima e 3 quando a ÁREA ÚTIL (o
// `@container/main` do layout do app, que inclui o padding) tem 1060px ou mais. O cartão da Equipe ocupa 2 colunas
// (a linha toda na grade de 2). O cartão real e o esqueleto usam as mesmas classes para a página não pular quando
// ela chega.
export const HUB_GRID_CLASS =
  "grid grid-cols-1 gap-4 md:grid-cols-2 @min-[1060px]/main:grid-cols-3";

export const HUB_WIDE_CLASS = "md:col-span-2";
