// A grade da tabela de itens. Com a ÁREA ÚTIL (o `@container/main` do layout do app, que inclui o padding) em
// 960px ou mais são cinco colunas, `ord name unit kind act` (a do meio é a que cresce: o nome pode quebrar linha).
// Abaixo disso, e no celular, a linha empilha em `"name kind" "unit unit" "ord act"`: duas colunas, a da direita do
// tamanho das ações, para o tipo se alinhar ao "Editar". A linha real, o cabeçalho e o esqueleto usam as mesmas
// classes para a página não pular quando a lista chega.
export const ITEM_COLUMNS_CLASS =
  "@min-[960px]/main:grid-cols-[112px_minmax(0,1fr)_138px_100px_196px] @min-[960px]/main:gap-x-[18px]";

export const ITEM_ROW_GRID_CLASS = `grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2.5 @min-[960px]/main:gap-y-0 ${ITEM_COLUMNS_CLASS}`;

// Onde cada célula cai: a primeira classe é a posição empilhada, as com `@min-[960px]/main:` a das cinco colunas.
export const ITEM_CELL = {
  name: "col-start-1 row-start-1 @min-[960px]/main:col-start-2",
  kind: "col-start-2 row-start-1 @min-[960px]/main:col-start-4",
  unit: "col-span-2 col-start-1 row-start-2 @min-[960px]/main:col-span-1 @min-[960px]/main:col-start-3 @min-[960px]/main:row-start-1",
  order: "col-start-1 row-start-3 @min-[960px]/main:row-start-1",
  actions:
    "col-start-2 row-start-3 justify-self-end @min-[960px]/main:col-start-5 @min-[960px]/main:row-start-1",
} as const;
