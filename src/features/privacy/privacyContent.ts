// Texto da página /privacidade. RASCUNHO: o dono do produto precisa aprovar
// (decisão C6-5) e a empresa também, antes de convidar a primeira pessoa.
// Ao aprovar, troque PRIVACY_DRAFT para false (some o aviso da página) e
// atualize PRIVACY_UPDATED_AT, num PR curto depois da aprovação da empresa.
// Cada frase aqui só diz o que a configuração garante (runbook, passo B12).
export const PRIVACY_DRAFT: boolean = true;
export const PRIVACY_UPDATED_AT = "3 de dezembro de 2026";

// O aviso do topo da página SÓ na demonstração pública (`CLOSERY_DEMO=1`, lido na requisição): na produção a página
// não o mostra. Quem cria conta na demonstração vira administrador e a Equipe lista nome e e-mail de todas as contas,
// então o aviso diz isso.
export const PRIVACY_DEMO_NOTICE =
  "Esta é uma demonstração pública do Closery, com dados inventados. Os dados da operação (passagens, solicitações e cadastros) voltam ao original todo dia. Use um e-mail qualquer: ele não precisa ser real. O nome e o e-mail de quem cria uma conta aparecem para as outras pessoas que usam a demonstração.";

export type PrivacySection = {
  id: string;
  title: string;
  paragraphs?: readonly string[];
  items?: readonly string[];
};

export const PRIVACY_INTRO =
  "O Closery registra a passagem de turno da operação. Esta página explica, em poucas linhas, quais dados ficam guardados, para quê, quem vê e como pedir ajuda.";

export const PRIVACY_SECTIONS: readonly PrivacySection[] = [
  {
    id: "dados",
    title: "O que guardamos",
    items: [
      "Seu nome e seu e-mail.",
      "O avatar que você monta (a combinação das partes que escolher, como cabelo, olhos, roupa e fundo), guardado junto do seu nome.",
      "Como você entra: a senha (guardada de forma que ninguém consegue ler) e as passkeys que você cadastrar.",
      "As passagens de turno, as solicitações e os comentários que você escreve, cada um com o seu nome e o horário.",
      "O endereço de rede (IP) e o navegador de cada acesso, para manter a sessão segura, limitar tentativas em excesso e mostrar a você, na Conta, os aparelhos em que sua conta está aberta.",
      "Relatórios de erro do sistema, enviados ao Sentry sem e-mail, sem o conteúdo das consultas ao banco e sem links; o responsável pelo sistema os revê todo dia para conferir que nenhum traz dado de pessoa.",
    ],
  },
  {
    id: "motivo",
    title: "Para que usamos",
    paragraphs: [
      "Para você entrar com segurança, para a equipe saber quem passou e quem recebeu cada turno, para acompanhar as solicitações e para corrigir falhas do sistema. Não usamos seus dados para publicidade nem os vendemos.",
    ],
  },
  {
    id: "quem-ve",
    title: "Quem vê",
    items: [
      "Operador: vê os dados do próprio setor.",
      "Administrador: vê os dados de todos os setores e cuida das contas.",
      "Fora a equipe, só o responsável pelo sistema (o dono do produto) e os serviços listados abaixo, que guardam os dados apenas para o sistema funcionar.",
    ],
  },
  {
    id: "onde",
    title: "Onde ficam",
    items: [
      "Aplicação: Vercel, com o processamento em São Paulo (Brasil); a Vercel guarda por 1 hora registros técnicos de acesso.",
      "Banco de dados: Neon, em São Paulo (Brasil).",
      "Relatórios de erro: Sentry, fora do Brasil, com o endereço de rede descartado.",
      "Cópia de segurança: durante o piloto, o administrador baixa todo dia o resumo das passagens (com os nomes de quem entregou e recebeu, as observações e as ocorrências do turno) e o guarda numa pasta privada.",
    ],
  },
  {
    id: "prazo",
    title: "Por quanto tempo",
    paragraphs: [
      "Enquanto o piloto e o uso do sistema durarem. Quando alguém deixa a equipe, a conta é desativada e não apagada, para que as passagens e solicitações continuem mostrando quem as fez. Quem deixa a equipe perde o acesso na hora.",
    ],
  },
  {
    id: "direitos",
    title: "Seus direitos e contato",
    paragraphs: [
      "Você pode pedir para ver seus dados, corrigir um dado errado ou tirar uma dúvida sobre esta página. Fale com o administrador do sistema: ele atende o pedido ou leva à empresa. Registros de passagens já confirmadas só mudam por correção do administrador, com motivo anotado.",
    ],
  },
];
