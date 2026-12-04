// Os textos da demonstração pública que aparecem nas telas de acesso. Sem `server-only`: o client e os testes os
// leem. Só existem na tela quando `CLOSERY_DEMO=1`; sem a variável nenhum destes textos sai.

export const DEMO_SIGNIN_LEAD =
  "Uma demonstração pública, com dados inventados. Entre como visitante ou crie a sua conta.";

export const DEMO_SIGNIN_NOTE =
  "Demonstração pública, com dados inventados. O que você mudar aqui volta ao original todo dia.";

export const DEMO_VISITOR_LABEL = "Entrar como visitante";
export const DEMO_VISITOR_BUSY_LABEL = "Entrando…";

// O link de nova senha fica desligado na demonstração para toda conta: a nota de "esqueci a senha" de hoje
// ("peça ao administrador") não vale aqui.
export const DEMO_FORGOT_NOTE =
  "Esqueceu a senha? Na demonstração não há como redefinir: crie outra conta.";

export const DEMO_SWITCH_TO_SIGNUP_PROMPT = "Ainda não tem conta?";
export const DEMO_SWITCH_TO_SIGNUP_LABEL = "Criar conta";
export const DEMO_SWITCH_TO_SIGNIN_PROMPT = "Já tem conta?";
export const DEMO_SWITCH_TO_SIGNIN_LABEL = "Entrar";

export const DEMO_SIGNUP_NOTE =
  "Demonstração pública: o e-mail não precisa ser real. O nome e o e-mail da conta aparecem para quem usa a demonstração: use um e-mail inventado.";

// A oferta de passkey (`/bem-vindo`) fala de redefinir a senha com o administrador; na demonstração isso não existe.
export const DEMO_PASSKEY_NOTE =
  "A passkey é a forma mais rápida de entrar: você usa a digital, o rosto ou o PIN do aparelho, sem digitar senha. Na demonstração a senha não pode ser redefinida, então a passkey também evita perder o acesso.";
