// Constantes do modo demo (instalação pública separada da produção). Sem `server-only`: texto, caminho e nome de
// cookie também servem aos testes e ao client. O que decide se o modo está LIGADO fica em `demoMode.ts`.

// A variável (só no servidor, só no projeto da demo) que liga tudo. Sem ela o app é o de produção.
export const DEMO_ENV_FLAG = "CLOSERY_DEMO";
export const DEMO_VISITOR_PASSWORD_ENV = "DEMO_VISITOR_PASSWORD";
export const CRON_SECRET_ENV = "CRON_SECRET";

// Um domínio reservado (RFC 2606, nunca resolve) identifica as contas do mundo inventado: os funcionários
// inventados e o visitante. É o critério de "conta protegida", e o cadastro aberto da demo recusa e-mails dele.
export const DEMO_EMAIL_DOMAIN = "closery-demo.example";
export const DEMO_VISITOR_EMAIL = `visitante@${DEMO_EMAIL_DOMAIN}`;
export const DEMO_VISITOR_NAME = "Visitante";

// O cadastro aberto da demo recusa a conta nova quando já existem tantas contas FORA do domínio reservado
// (os funcionários inventados e o visitante não contam). Teto brando: a checagem e a criação não são uma
// transação só (`signup.ts`).
export const DEMO_MAX_ACCOUNTS = 300;

// O tour do Onboarding roda a cada login de administrador: o cookie guarda o id da SESSÃO em que a pessoa já
// concluiu ou pulou o tour. Login novo = sessão nova = o tour volta.
export const DEMO_TOUR_COOKIE = "closery-demo-tour";

// Para onde a pessoa vai depois de entrar como visitante e depois de concluir ou pular o tour.
export const DEMO_HOME_PATH = "/";

// A rota que o cron da Vercel chama (GET, `Authorization: Bearer <CRON_SECRET>`). Fora do modo demo: 404.
export const DEMO_RESET_PATH = "/api/demo/reset";

export function isDemoEmail(email: string): boolean {
  return email.trim().toLowerCase().endsWith(`@${DEMO_EMAIL_DOMAIN}`);
}
