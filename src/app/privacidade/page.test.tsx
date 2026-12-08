import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import {
  PRIVACY_DRAFT,
  PRIVACY_INTRO,
  PRIVACY_SECTIONS,
  PRIVACY_UPDATED_AT,
} from "@/features/privacy/privacyContent";
import Page, { metadata } from "./page";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ back: vi.fn(), push: vi.fn() }),
}));

// O cabeçalho público traz o switch de tema (Tooltip), que precisa do provider do RootLayout.
function renderPage() {
  return render(
    <TooltipProvider>
      <Page />
    </TooltipProvider>,
  );
}

// Os textos aprovados da página, literal a literal, escritos aqui de propósito
// (e não lidos de privacyContent): uma frase que mudar sem passar por este
// arquivo reprova. Quando o B12 do runbook mudar o texto, esta tabela muda no
// mesmo PR.
const APPROVED_INTRO =
  "O Closery registra a passagem de turno da operação. Esta página explica, em poucas linhas, quais dados ficam guardados, para quê, quem vê e como pedir ajuda.";

const APPROVED_SECTIONS = [
  {
    title: "O que guardamos",
    paragraphs: [],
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
    title: "Para que usamos",
    paragraphs: [
      "Para você entrar com segurança, para a equipe saber quem passou e quem recebeu cada turno, para acompanhar as solicitações e para corrigir falhas do sistema. Não usamos seus dados para publicidade nem os vendemos.",
    ],
    items: [],
  },
  {
    title: "Quem vê",
    paragraphs: [],
    items: [
      "Operador: vê os dados do próprio setor.",
      "Administrador: vê os dados de todos os setores e cuida das contas.",
      "Fora a equipe, só o responsável pelo sistema (o dono do produto) e os serviços listados abaixo, que guardam os dados apenas para o sistema funcionar.",
    ],
  },
  {
    title: "Onde ficam",
    paragraphs: [],
    items: [
      "Aplicação: Vercel, com o processamento em São Paulo (Brasil); a Vercel guarda por 1 hora registros técnicos de acesso.",
      "Banco de dados: Neon, em São Paulo (Brasil).",
      "Relatórios de erro: Sentry, fora do Brasil, com o endereço de rede descartado.",
      "Cópia de segurança: durante o piloto, o administrador baixa todo dia o resumo das passagens (com os nomes de quem entregou e recebeu, as observações e as ocorrências do turno) e o guarda numa pasta privada.",
    ],
  },
  {
    title: "Por quanto tempo",
    paragraphs: [
      "Enquanto o piloto e o uso do sistema durarem. Quando alguém deixa a equipe, a conta é desativada e não apagada, para que as passagens e solicitações continuem mostrando quem as fez. Quem deixa a equipe perde o acesso na hora.",
    ],
    items: [],
  },
  {
    title: "Seus direitos e contato",
    paragraphs: [
      "Você pode pedir para ver seus dados, corrigir um dado errado ou tirar uma dúvida sobre esta página. Fale com o administrador do sistema: ele atende o pedido ou leva à empresa. Registros de passagens já confirmadas só mudam por correção do administrador, com motivo anotado.",
    ],
    items: [],
  },
];

describe("/privacidade", () => {
  it("o título da aba é Privacidade", () => {
    expect(metadata.title).toBe("Privacidade");
  });

  it("tem um h1 e uma seção (h2, region) para cada assunto", () => {
    renderPage();
    expect(
      screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent),
    ).toEqual(["Privacidade e seus dados"]);
    expect(PRIVACY_SECTIONS.map((section) => section.id)).toEqual([
      "dados",
      "motivo",
      "quem-ve",
      "onde",
      "prazo",
      "direitos",
    ]);
    for (const section of PRIVACY_SECTIONS) {
      expect(
        screen.getByRole("heading", { level: 2, name: section.title }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("region", { name: section.title }),
      ).toBeInTheDocument();
    }
  });

  it("todos os textos aprovados, literal a literal, em cada seção", () => {
    renderPage();
    expect(PRIVACY_INTRO).toBe(APPROVED_INTRO);
    expect(
      screen.getByText(APPROVED_INTRO, { exact: true }),
    ).toBeInTheDocument();
    expect(PRIVACY_SECTIONS.map((section) => section.title)).toEqual(
      APPROVED_SECTIONS.map((section) => section.title),
    );
    for (const approved of APPROVED_SECTIONS) {
      const region = screen.getByRole("region", { name: approved.title });
      const paragraphs = Array.from(region.querySelectorAll("p")).map(
        (p) => p.textContent,
      );
      const items = within(region)
        .queryAllByRole("listitem")
        .map((item) => item.textContent);
      expect(paragraphs).toEqual(approved.paragraphs);
      expect(items).toEqual(approved.items);
    }
  });

  it("o que guardamos diz IP e navegador de cada acesso e não promete ausência de dado pessoal", () => {
    renderPage();
    const stored = screen.getByRole("region", { name: "O que guardamos" });
    expect(
      within(stored).getByText(
        "O endereço de rede (IP) e o navegador de cada acesso, para manter a sessão segura, limitar tentativas em excesso e mostrar a você, na Conta, os aparelhos em que sua conta está aberta.",
      ),
    ).toBeInTheDocument();
    expect(
      within(stored).getByText(
        "Relatórios de erro do sistema, enviados ao Sentry sem e-mail, sem o conteúdo das consultas ao banco e sem links; o responsável pelo sistema os revê todo dia para conferir que nenhum traz dado de pessoa.",
      ),
    ).toBeInTheDocument();
    expect(stored.textContent).not.toMatch(/sem nenhum dado/i);
    expect(stored.textContent).not.toMatch(/sem dados pessoais/i);
  });

  it("o que guardamos diz que o avatar montado fica guardado junto do nome, logo depois do nome e do e-mail", () => {
    renderPage();
    const stored = screen.getByRole("region", { name: "O que guardamos" });
    const items = within(stored)
      .getAllByRole("listitem")
      .map((item) => item.textContent);
    expect(items[0]).toBe("Seu nome e seu e-mail.");
    expect(items[1]).toMatch(/^O avatar que você monta/);
    expect(items[1]).toMatch(/guardado junto do seu nome\.$/);
  });

  it("quem vê cita o responsável pelo sistema e não diz que ninguém de fora da empresa vê", () => {
    renderPage();
    const who = screen.getByRole("region", { name: "Quem vê" });
    expect(
      within(who).getByText(
        "Fora a equipe, só o responsável pelo sistema (o dono do produto) e os serviços listados abaixo, que guardam os dados apenas para o sistema funcionar.",
      ),
    ).toBeInTheDocument();
    expect(who.textContent).not.toMatch(/ninguém de fora/i);
  });

  it("onde ficam: os quatro itens, na ordem, sem prometer mais do que a configuração garante", () => {
    renderPage();
    const where = screen.getByRole("region", { name: "Onde ficam" });
    expect(
      within(where)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual([
      "Aplicação: Vercel, com o processamento em São Paulo (Brasil); a Vercel guarda por 1 hora registros técnicos de acesso.",
      "Banco de dados: Neon, em São Paulo (Brasil).",
      "Relatórios de erro: Sentry, fora do Brasil, com o endereço de rede descartado.",
      "Cópia de segurança: durante o piloto, o administrador baixa todo dia o resumo das passagens (com os nomes de quem entregou e recebeu, as observações e as ocorrências do turno) e o guarda numa pasta privada.",
    ]);
  });

  it("diz que o contato é o administrador do sistema e que a conta é desativada, não apagada", () => {
    renderPage();
    expect(
      screen.getByText(/Fale com o administrador do sistema/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/a conta é desativada e não apagada/),
    ).toBeInTheDocument();
  });

  it("mostra a data da última atualização", () => {
    renderPage();
    expect(screen.getByText(/Última atualização/)).toHaveTextContent(
      PRIVACY_UPDATED_AT,
    );
  });

  it("o aviso de rascunho (role note) aparece se e só se PRIVACY_DRAFT é verdadeiro", () => {
    renderPage();
    const notice = screen.queryByText("Rascunho aguardando aprovação");
    if (PRIVACY_DRAFT) {
      expect(notice).toBeInTheDocument();
      const note = screen.getByRole("note");
      expect(note).toHaveTextContent("Rascunho aguardando aprovação");
      expect(note).toHaveTextContent(
        "Este texto ainda não foi aprovado pelo dono do produto nem pela empresa.",
      );
    } else {
      expect(notice).not.toBeInTheDocument();
      expect(screen.queryByRole("note")).not.toBeInTheDocument();
    }
  });

  it("tem dois controles Voltar (cabeçalho e fim da página), os dois com /entrar como destino sem histórico", () => {
    renderPage();
    const links = screen.getAllByRole("link", { name: "Voltar" });
    expect(links).toHaveLength(2);
    for (const link of links) expect(link).toHaveAttribute("href", "/entrar");
    // O primeiro está no cabeçalho; o segundo, depois do texto, dentro do artigo.
    expect(
      within(screen.getByRole("banner")).getByRole("link", { name: "Voltar" }),
    ).toBe(links[0]);
    expect(screen.getByRole("article")).toContainElement(
      links[1] as HTMLElement,
    );
  });

  it("o cabeçalho público fica fora do main, que é um só", () => {
    renderPage();
    const main = screen.getByRole("main");
    expect(screen.getAllByRole("main")).toHaveLength(1);
    expect(main).not.toContainElement(screen.getByRole("banner"));
    expect(main).toContainElement(
      screen.getByRole("heading", {
        level: 1,
        name: "Privacidade e seus dados",
      }),
    );
  });

  it("o índice 'Nesta página' tem um link por seção, na ordem, para a seção certa", () => {
    renderPage();
    const nav = screen.getByRole("navigation", { name: "Nesta página" });
    const links = within(nav).getAllByRole("link");
    expect(links).toHaveLength(PRIVACY_SECTIONS.length);
    PRIVACY_SECTIONS.forEach((section, index) => {
      // O nome do link é o título: o número do índice é decorativo.
      const link = within(nav).getByRole("link", { name: section.title });
      expect(links.indexOf(link)).toBe(index);
      const target = document.getElementById(
        (link.getAttribute("href") ?? "").replace("#", ""),
      );
      expect(target).toBe(screen.getByRole("region", { name: section.title }));
    });
  });

  it("as seções vêm na ordem do conteúdo, a última é a de direitos e o Voltar do fim vem depois dela", () => {
    renderPage();
    const regions = within(screen.getByRole("article")).getAllByRole("region");
    expect(regions).toEqual(
      PRIVACY_SECTIONS.map((section) =>
        screen.getByRole("region", { name: section.title }),
      ),
    );
    expect(regions.at(-1)).toBe(
      screen.getByRole("region", { name: "Seus direitos e contato" }),
    );
    const endLink = screen.getAllByRole("link", { name: "Voltar" })[1];
    expect(
      (regions.at(-1) as HTMLElement).compareDocumentPosition(
        endLink as HTMLElement,
      ) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("os rótulos de 'Quem vê' e 'Onde ficam' vão em negrito sem mudar o texto do item", () => {
    renderPage();
    const who = screen.getByRole("region", { name: "Quem vê" });
    const labels = Array.from(who.querySelectorAll("strong")).map(
      (label) => label.textContent,
    );
    expect(labels).toEqual(["Operador:", "Administrador:"]);
    const where = screen.getByRole("region", { name: "Onde ficam" });
    expect(
      Array.from(where.querySelectorAll("strong")).map(
        (label) => label.textContent,
      ),
    ).toEqual([
      "Aplicação:",
      "Banco de dados:",
      "Relatórios de erro:",
      "Cópia de segurança:",
    ]);
    // A lista "O que guardamos" não tem rótulo: "Como você entra:" é frase.
    const stored = screen.getByRole("region", { name: "O que guardamos" });
    expect(stored.querySelectorAll("strong")).toHaveLength(0);
  });
});
