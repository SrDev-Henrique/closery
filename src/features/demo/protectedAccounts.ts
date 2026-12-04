import { isDemoEmail } from "./constants";
import { isDemoMode } from "./demoMode";

// Conta protegida: na demonstração, as contas do domínio reservado (os funcionários inventados e o visitante)
// fazem parte do mundo que o reset diário restaura. Quem entra como administrador não as desativa, não troca o
// papel nem o setor delas e não gera link de redefinição de senha (o visitante nunca ficaria sem conta, e a
// senha dele nunca mudaria sob o app). Sem `CLOSERY_DEMO=1` nenhuma conta é protegida e nada muda. Sem
// `server-only`: a regra é pura e o domínio do admin a chama por e-mail, antes de qualquer escrita.

export const PROTECTED_DEACTIVATE_MESSAGE =
  "Esta conta faz parte da demonstração e não pode ser desativada.";
export const PROTECTED_CHANGE_MESSAGE =
  "Esta conta faz parte da demonstração e não pode mudar de papel nem de setor.";
export const PROTECTED_RESET_MESSAGE =
  "Esta conta faz parte da demonstração e não pode ter a senha redefinida.";

export function isProtectedAccount(email: string): boolean {
  return isDemoMode() && isDemoEmail(email);
}
