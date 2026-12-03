// As grades da Equipe. A ÁREA ÚTIL (o `@container/main` do layout do app, que inclui o padding) decide as duas:
// com 1000px ou mais os convites pendentes ficam em duas colunas e a tabela de pessoas em três (PESSOA, PAPEL E
// SETOR, AÇÕES); abaixo disso, uma coluna de convites e a linha da pessoa empilha, com o papel e as ações recuados
// até o texto ao lado do avatar. A linha real, o cabeçalho e o esqueleto usam as mesmas classes para a página não
// pular quando a lista chega.
export const INVITE_GRID_CLASS =
  "grid grid-cols-1 gap-3 @min-[1000px]/main:grid-cols-2";

// A coluna das ações tem largura fixa (a de "Editar", "Nova senha" e "Desativar" lado a lado, e a nota da própria
// conta): com `auto` cada linha mediria a sua e o papel e o setor sairiam desalinhados de uma linha para a outra.
export const PEOPLE_COLUMNS_CLASS =
  "@min-[1000px]/main:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_300px] @min-[1000px]/main:gap-x-5";

// O recuo do papel e das ações empilhados: o avatar de 44 mais o gap de 14, para ficarem sob o nome.
export const PERSON_INDENT_CLASS = "pl-[58px] @min-[1000px]/main:pl-0";
