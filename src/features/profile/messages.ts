// As mensagens da tela "Configurar perfil" (handoff): texto pronto em pt-BR, sem `server-only`, para o
// servidor devolver e o formulário mostrar do mesmo jeito.

export const PROFILE_NAME_REQUIRED_MESSAGE = "Informe seu nome.";

// O 40 é o PROFILE_NAME_MAX_LENGTH (schemas.ts); o teste de mensagens confere os dois.
export const PROFILE_NAME_TOO_LONG_MESSAGE =
  "O nome pode ter no máximo 40 caracteres.";

// Defesa: a tela só monta combinações do catálogo, então isto só aparece com entrada adulterada.
export const AVATAR_INVALID_MESSAGE =
  "Esse avatar não é válido. Monte o avatar de novo.";

// A pré-checagem do servidor: o rosto com este fundo já é de outra pessoa.
export const AVATAR_TAKEN_MESSAGE =
  "Esse rosto já é de outra pessoa com esse fundo. Escolha outro fundo.";

// A corrida: outra pessoa salvou a mesma combinação entre a montagem e o salvar (o índice único recusou).
export const AVATAR_RACE_MESSAGE =
  "Alguém acabou de salvar esse mesmo rosto com esse fundo. Escolha outro fundo e tente de novo.";
