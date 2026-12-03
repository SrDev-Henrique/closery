// A grade dos cartões de setor: 1 coluna no celular (abaixo de 860), 2 acima e 3 quando a ÁREA ÚTIL (o
// `@container/main` do layout do app, que inclui o padding) tem 1100px ou mais. O cartão real e o esqueleto
// usam a mesma classe para a página não pular quando a lista chega.
export const SECTOR_GRID_CLASS =
  "grid grid-cols-1 gap-4 md:grid-cols-2 @min-[1100px]/main:grid-cols-3";
