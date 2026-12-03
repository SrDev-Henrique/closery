// Ações de linha dos cadastros (Editar, Desativar, Reativar): pílula de 40px no desktop e 44px abaixo de 860
// (alvo de toque), padding 16, Satoshi 14/700. Soma-se ao `size="pill-sm"` do `Button`: o `h-10` e o `px-4`
// trocam a altura e o padding dele, e o `max-md:h-11` devolve os 44px no celular.
export const ROW_ACTION_CLASS = "h-10 px-4 max-md:h-11";

// A tinta da ação que desativa ou cancela, sobre o `variant="accent"`: `danger-foreground` e, no hover, o fundo
// `danger` sem o brilho do `accent` (que clareia também o texto). É a mesma do "Desativar" do
// `ActiveToggleButton appearance="row"`, para os botões que abrem uma confirmação (Desativar pessoa, Cancelar
// convite) ficarem iguais a ele.
export const ROW_ACTION_DANGER_CLASS =
  "text-danger-foreground hover:bg-danger hover:brightness-100";
