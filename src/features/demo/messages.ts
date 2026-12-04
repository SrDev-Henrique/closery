// Textos do modo demo que saem do servidor para a tela. Sem `server-only`: a UI e os testes também os leem.

// Toda falha do acesso de visitante diz a mesma coisa (limite, senha ausente, conta sumida, modo desligado):
// nunca o motivo, que seria dica para quem tenta abusar.
export const VISITOR_UNAVAILABLE_MESSAGE =
  "O acesso de visitante está indisponível agora.";

export const TOUR_UNAVAILABLE_MESSAGE =
  "O tour só existe na demonstração e precisa de uma sessão aberta.";
