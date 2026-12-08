// Textos das "Sessões ativas" da Conta. Sem `server-only`: o servidor devolve as mensagens de recusa e a tela
// mostra o toast e as confirmações com os mesmos textos.

// Sessão que não é da pessoa, que não existe ou que já venceu: a mesma resposta nos três casos, para não
// dizer se um id pertence a outra pessoa.
export const SESSION_NOT_FOUND_MESSAGE =
  "Sessão não encontrada. Ela pode já ter sido encerrada.";

// A sessão do aparelho em uso não se encerra pela lista: para ela existe o "Sair".
export const CURRENT_SESSION_MESSAGE =
  "Este é o aparelho em que você está. Para sair dele, use o botão Sair.";

// Demonstração: a conta do visitante é compartilhada, então quem entra por ela não derruba os outros.
export const PROTECTED_SESSIONS_MESSAGE =
  "Na demonstração, as sessões desta conta não podem ser encerradas.";

export const SESSION_REVOKED_TOAST = "Sessão encerrada.";
export const NO_OTHER_SESSIONS_TOAST = "Não havia outras sessões abertas.";

export function othersRevokedToast(count: number): string {
  if (count <= 0) return NO_OTHER_SESSIONS_TOAST;
  return count === 1 ? SESSION_REVOKED_TOAST : `${count} sessões encerradas.`;
}
