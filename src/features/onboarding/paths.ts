// A rota da configuração inicial (o onboarding do primeiro administrador). Fica fora do `session.ts` para
// quem só precisa do caminho (tela, link, action, portão) não puxar o módulo da sessão (`server-only`).
export const SETUP_PATH = "/configuracao";
