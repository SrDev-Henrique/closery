// Contrato das "Sessões ativas" da Conta, compartilhado entre o servidor e a tela. Sem `server-only`: o
// cliente só importa tipos daqui.

export type DeviceKind = "desktop" | "mobile";

// Uma sessão da própria pessoa, já pronta para exibir. O `id` é o da linha de `session` (nunca o token, que
// fica no servidor); `lastAccess` já vem formatado no fuso de São Paulo (o servidor e o cliente nunca
// formatam a mesma data por conta própria: sem diferença de hidratação).
export type ActiveSessionRow = {
  id: string;
  // "Chrome no Windows", "Safari no iPhone"; "Aparelho desconhecido" quando o navegador não informou nada.
  label: string;
  kind: DeviceKind;
  // Nulo quando a sessão não guardou o endereço (a conta de visitante da demonstração não o guarda).
  ip: string | null;
  // "Ativa agora" (a sessão atual), "Último acesso hoje às 07:12", "ontem às 22:40" ou a data.
  lastAccess: string;
  current: boolean;
};

export type ActiveSessions = {
  sessions: ActiveSessionRow[];
  // Falso para as contas protegidas da demonstração: a tela esconde os botões e as actions recusam.
  canRevoke: boolean;
};
