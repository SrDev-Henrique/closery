// A rota da tela "Configurar perfil" (primeiro acesso e edição). Fica fora do `session.ts` para quem
// só precisa do caminho (tela, link, action) não puxar o módulo da sessão (`server-only`).
export const PROFILE_SETUP_PATH = "/perfil/configurar";
