import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  type MockInstance,
  vi,
} from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { VisualTweaks } from "@/components/visual/VisualTweaks";
import { THEME_INIT_SCRIPT, THEME_STORAGE_KEY } from "@/lib/theme";
import { guardConsoleError } from "../../../test/consoleErrorGuard";
import {
  MotionTree,
  scaleOf,
  stubReducedMotion,
  styleOnInsert,
} from "../../../test/motion";

const mocks = vi.hoisted(() => ({
  assign: vi.fn(),
  reload: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock("sonner", () => ({
  toast: { success: mocks.toastSuccess, error: mocks.toastError },
}));

const URL_BASE = "http://127.0.0.1:3203";
const APP_ORIGIN = "http://localhost:3202";
const TOKEN = "0123456789abcdef0123456789abcdef";
const OFFLINE =
  "O processo de tweaks não responde. Rode bun run visual:tweaks.";

const MANIFEST = {
  groups: [
    {
      id: "cadastros",
      label: "Cadastros",
      screens: [
        {
          id: "destinos",
          label: "Destinos",
          states: [
            {
              id: "destinos:vazio",
              label: "Vazio",
              seed: "destinos:vazio",
              path: "/admin/destinos",
            },
            {
              id: "destinos:cheio",
              label: "Cheio",
              seed: "destinos:cheio",
              path: "/admin/destinos",
            },
          ],
        },
        {
          id: "setores",
          label: "Setores",
          states: [
            {
              id: "setores:cheio",
              label: "Cheio",
              seed: "setores:cheio",
              path: "/admin/setores",
            },
          ],
        },
      ],
    },
    {
      id: "publicas",
      label: "Públicas",
      screens: [],
      links: [
        {
          label: "Entrar",
          path: "/entrar",
          note: "abra numa janela anônima",
        },
        {
          label: "Redefinir senha",
          path: "/redefinir-senha#token=visual-token",
          note: "abra numa janela anônima",
        },
      ],
    },
  ],
};

type Reply = { status?: number; body?: unknown } | "offline";

function reply(entry: Reply): Response {
  if (entry === "offline") throw new TypeError("Failed to fetch");
  return new Response(JSON.stringify(entry.body ?? null), {
    status: entry.status ?? 200,
    headers: { "content-type": "application/json" },
  });
}

type Fetch = ReturnType<typeof vi.fn<typeof fetch>>;

// O processo local falso: o manifesto e o apply respondem o que o teste mandar.
function stubServer(
  options: { manifest?: Reply; apply?: Reply | (() => Promise<Response>) } = {},
): Fetch {
  const fetchMock: Fetch = vi.fn<typeof fetch>(async (input) => {
    const target = String(input);
    if (target === `${URL_BASE}/manifest`) {
      return reply(options.manifest ?? { body: MANIFEST });
    }
    if (target === `${URL_BASE}/apply`) {
      const apply = options.apply ?? {
        body: { ok: true, path: "/admin/destinos" },
      };
      return typeof apply === "function" ? apply() : reply(apply);
    }
    throw new Error(`rota inesperada: ${target}`);
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function callsTo(fetchMock: Fetch, route: string) {
  return fetchMock.mock.calls.filter(
    ([input]) => String(input) === `${URL_BASE}${route}`,
  );
}

function headersOf(call: Parameters<typeof fetch>): Record<string, string> {
  return Object.fromEntries(new Headers(call[1]?.headers).entries());
}

function tree() {
  return (
    <MotionTree>
      <TooltipProvider>
        <VisualTweaks url={URL_BASE} token={TOKEN} />
      </TooltipProvider>
    </MotionTree>
  );
}

const getTrigger = () => screen.getByRole("button", { name: "Tweaks" });
const getPanel = () => screen.getByRole("dialog", { name: "Tweaks" });
const queryPanel = () => screen.queryByRole("dialog");

async function openPanel() {
  render(tree());
  await userEvent.click(getTrigger());
  return getPanel();
}

// Abre a pasta pelo resumo (o clique nativo do <details>).
async function openFolder(name: string) {
  await userEvent.click(await screen.findByText(name, { selector: "summary" }));
}

function stateButton(screenName: string, label: string): HTMLElement {
  return within(screen.getByRole("group", { name: screenName })).getByRole(
    "button",
    { name: label },
  );
}

// O jsdom não deixa trocar `location.assign` nem `location.reload`: o painel navega por documento,
// então o teste põe um `location` falso e confere as chamadas.
function stubLocation(pathname = "/", search = "") {
  vi.stubGlobal("location", {
    origin: APP_ORIGIN,
    pathname,
    search,
    hash: "",
    assign: mocks.assign,
    reload: mocks.reload,
  });
}

function boot(stored?: string) {
  localStorage.clear();
  if (stored) localStorage.setItem(THEME_STORAGE_KEY, stored);
  new Function(THEME_INIT_SCRIPT)();
}

let guard: ReturnType<typeof guardConsoleError>;

beforeEach(() => {
  guard = guardConsoleError();
  mocks.assign.mockReset();
  mocks.reload.mockReset();
  mocks.toastSuccess.mockReset();
  mocks.toastError.mockReset();
  document.documentElement.className = "";
  document.documentElement.removeAttribute("style");
  boot();
  stubLocation();
});

afterEach(() => {
  vi.unstubAllGlobals();
  expect(guard.unexpected).toEqual([]);
  guard.restore();
});

describe("VisualTweaks — abrir o painel", () => {
  it("fechado: só o botão 'Tweaks'; nada é pedido ao processo local", () => {
    const fetchMock = stubServer();
    render(tree());

    expect(getTrigger()).toHaveAttribute("aria-expanded", "false");
    expect(queryPanel()).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("abrir busca o manifesto com o token (sem cookie, sem cache) e mostra as pastas", async () => {
    const fetchMock = stubServer();
    await openPanel();

    expect(await screen.findByText("Cadastros")).toBeInTheDocument();
    expect(screen.getByText("Públicas")).toBeInTheDocument();

    const [call] = callsTo(fetchMock, "/manifest");
    expect(call).toBeDefined();
    expect(call[1]?.method ?? "GET").toBe("GET");
    expect(headersOf(call)["x-tweaks-token"]).toBe(TOKEN);
    expect(call[1]?.credentials).toBe("omit");
    expect(call[1]?.cache).toBe("no-store");
    expect(getTrigger()).toHaveAttribute("aria-expanded", "true");
  });

  it("enquanto o manifesto não chega, avisa que está carregando", async () => {
    let release: (value: Response) => void = () => {};
    vi.stubGlobal(
      "fetch",
      vi.fn(
        () =>
          new Promise<Response>((resolve) => {
            release = resolve;
          }),
      ),
    );
    await openPanel();

    expect(screen.getByText("Carregando as telas…")).toBeInTheDocument();

    await act(async () => {
      release(reply({ body: MANIFEST }));
    });
    expect(await screen.findByText("Cadastros")).toBeInTheDocument();
    expect(screen.queryByText("Carregando as telas…")).toBeNull();
  });

  it("a cada abertura busca o manifesto de novo", async () => {
    const fetchMock = stubServer();
    await openPanel();
    await screen.findByText("Cadastros");

    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(queryPanel()).toBeNull());
    await userEvent.click(getTrigger());
    await screen.findByText("Cadastros");

    expect(callsTo(fetchMock, "/manifest")).toHaveLength(2);
  });

  it("Esc fecha o painel e devolve o foco ao botão", async () => {
    stubServer();
    await openPanel();
    await screen.findByText("Cadastros");

    await userEvent.keyboard("{Escape}");

    await waitFor(() => expect(queryPanel()).toBeNull());
    expect(getTrigger()).toHaveFocus();
  });

  it("as pastas começam fechadas e abrir uma mostra as telas com os estados", async () => {
    stubServer();
    await openPanel();
    await openFolder("Cadastros");

    expect(
      within(screen.getByRole("group", { name: "Destinos" }))
        .getAllByRole("button")
        .map((button) => button.textContent),
    ).toEqual(["Vazio", "Cheio"]);
    expect(
      within(screen.getByRole("group", { name: "Setores" })).getAllByRole(
        "button",
      ),
    ).toHaveLength(1);
  });

  it("uma pasta aberta por vez: abrir outra fecha a anterior", async () => {
    stubServer();
    await openPanel();
    await openFolder("Cadastros");
    expect(screen.getByRole("group", { name: "Destinos" })).toBeVisible();

    await openFolder("Públicas");

    await waitFor(() =>
      expect(
        screen
          .getByText("Cadastros", { selector: "summary" })
          .closest("details"),
      ).not.toHaveAttribute("open"),
    );
    expect(
      screen.getByText("Públicas", { selector: "summary" }).closest("details"),
    ).toHaveAttribute("open");
  });
});

describe("VisualTweaks — escolher um estado", () => {
  it("aplica o estado (POST /apply com o token e só o seed) e navega para o caminho devolvido", async () => {
    const fetchMock = stubServer({
      apply: { body: { ok: true, path: "/admin/destinos" } },
    });
    await openPanel();
    await openFolder("Cadastros");

    await userEvent.click(stateButton("Destinos", "Cheio"));

    await waitFor(() => expect(mocks.assign).toHaveBeenCalledTimes(1));
    expect(mocks.assign).toHaveBeenCalledWith("/admin/destinos");
    const [call] = callsTo(fetchMock, "/apply");
    expect(call[1]?.method).toBe("POST");
    expect(JSON.parse(String(call[1]?.body))).toEqual({
      seed: "destinos:cheio",
    });
    const headers = headersOf(call);
    expect(headers["x-tweaks-token"]).toBe(TOKEN);
    expect(headers["content-type"]).toBe("application/json");
    expect(call[1]?.credentials).toBe("omit");
    // o painel fecha para a tela aparecer inteira
    await waitFor(() => expect(queryPanel()).toBeNull());
  });

  it("navega para o caminho que o servidor devolveu já resolvido, não o do manifesto", async () => {
    stubServer({
      apply: {
        body: { ok: true, path: "/passagens/ho-visual-1" },
      },
    });
    await openPanel();
    await openFolder("Cadastros");

    await userEvent.click(stateButton("Setores", "Cheio"));

    await waitFor(() =>
      expect(mocks.assign).toHaveBeenCalledWith("/passagens/ho-visual-1"),
    );
  });

  it("o estado da tela em que a pessoa já está recarrega o documento (reload) em vez de navegar", async () => {
    stubLocation("/admin/destinos");
    stubServer({ apply: { body: { ok: true, path: "/admin/destinos" } } });
    await openPanel();
    await openFolder("Cadastros");

    await userEvent.click(stateButton("Destinos", "Vazio"));

    await waitFor(() => expect(mocks.reload).toHaveBeenCalledTimes(1));
    expect(mocks.assign).not.toHaveBeenCalled();
  });

  it("o mesmo caminho com outra busca (?filtro) é outro endereço: navega, não recarrega", async () => {
    stubLocation("/admin/destinos", "?pagina=2");
    stubServer({ apply: { body: { ok: true, path: "/admin/destinos" } } });
    await openPanel();
    await openFolder("Cadastros");

    await userEvent.click(stateButton("Destinos", "Vazio"));

    await waitFor(() =>
      expect(mocks.assign).toHaveBeenCalledWith("/admin/destinos"),
    );
    expect(mocks.reload).not.toHaveBeenCalled();
  });

  it("nunca usa a navegação do Next (a rota interceptada abriria o Sheet em vez da página)", async () => {
    stubServer({
      apply: { body: { ok: true, path: "/solicitacoes/rq-visual-1" } },
    });
    await openPanel();
    await openFolder("Cadastros");

    await userEvent.click(stateButton("Destinos", "Cheio"));

    await waitFor(() =>
      expect(mocks.assign).toHaveBeenCalledWith("/solicitacoes/rq-visual-1"),
    );
  });

  it("enquanto aplica: o botão mostra 'Aplicando…' com aria-disabled e os outros ficam inertes", async () => {
    let finish: (value: Response) => void = () => {};
    const fetchMock = stubServer({
      apply: () =>
        new Promise<Response>((resolve) => {
          finish = resolve;
        }),
    });
    await openPanel();
    await openFolder("Cadastros");

    await userEvent.click(stateButton("Destinos", "Cheio"));

    const busy = await screen.findByRole("button", { name: "Aplicando…" });
    expect(busy).toHaveAttribute("aria-disabled", "true");
    expect(stateButton("Destinos", "Vazio")).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    expect(stateButton("Setores", "Cheio")).toHaveAttribute(
      "aria-disabled",
      "true",
    );

    // duplo clique no mesmo estado e clique em outro: nada vai ao servidor
    await userEvent.click(busy);
    await userEvent.click(stateButton("Destinos", "Vazio"));
    await userEvent.click(stateButton("Setores", "Cheio"));
    expect(callsTo(fetchMock, "/apply")).toHaveLength(1);
    expect(mocks.assign).not.toHaveBeenCalled();

    await act(async () => {
      finish(reply({ body: { ok: true, path: "/admin/destinos" } }));
    });
    await waitFor(() => expect(mocks.assign).toHaveBeenCalledTimes(1));
  });

  it("dois cliques no mesmo instante aplicam uma vez só", async () => {
    let finish: (value: Response) => void = () => {};
    const fetchMock = stubServer({
      apply: () =>
        new Promise<Response>((resolve) => {
          finish = resolve;
        }),
    });
    await openPanel();
    await openFolder("Cadastros");
    const button = stateButton("Destinos", "Cheio");

    fireEvent.click(button);
    fireEvent.click(button);
    fireEvent.click(stateButton("Setores", "Cheio"));

    expect(callsTo(fetchMock, "/apply")).toHaveLength(1);
    await act(async () => {
      finish(reply({ body: { ok: true, path: "/admin/destinos" } }));
    });
    await waitFor(() => expect(mocks.assign).toHaveBeenCalledTimes(1));
  });

  it("erro do servidor: mostra a mensagem curta dele, não navega e deixa tentar de novo", async () => {
    const fetchMock = stubServer({
      apply: {
        status: 400,
        body: { ok: false, error: "Estado desconhecido." },
      },
    });
    await openPanel();
    await openFolder("Cadastros");

    await userEvent.click(stateButton("Destinos", "Cheio"));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Estado desconhecido.",
    );
    expect(mocks.toastError).toHaveBeenCalledWith("Estado desconhecido.");
    expect(mocks.assign).not.toHaveBeenCalled();
    expect(mocks.reload).not.toHaveBeenCalled();
    // o painel segue aberto e o botão voltou ao rótulo e ao uso
    expect(getPanel()).toBeInTheDocument();
    const again = stateButton("Destinos", "Cheio");
    expect(again).not.toHaveAttribute("aria-disabled");

    await userEvent.click(again);
    await waitFor(() => expect(callsTo(fetchMock, "/apply")).toHaveLength(2));
  });

  it("token recusado (401): mostra o erro do servidor e não navega", async () => {
    stubServer({
      apply: { status: 401, body: { ok: false, error: "Token inválido." } },
    });
    await openPanel();
    await openFolder("Cadastros");

    await userEvent.click(stateButton("Destinos", "Vazio"));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Token inválido.",
    );
    expect(mocks.assign).not.toHaveBeenCalled();
  });

  it("mensagem de erro enorme do servidor é cortada (nada de parede de texto)", async () => {
    stubServer({
      apply: { status: 400, body: { ok: false, error: "x".repeat(5000) } },
    });
    await openPanel();
    await openFolder("Cadastros");

    await userEvent.click(stateButton("Destinos", "Vazio"));

    const alert = await screen.findByRole("alert");
    expect(alert.textContent?.length ?? 0).toBeLessThanOrEqual(200);
  });

  it("servidor fora do ar: o alerta manda rodar `bun run visual:tweaks`, sem navegar", async () => {
    const fetchMock = stubServer({ apply: "offline" });
    await openPanel();
    await openFolder("Cadastros");

    await userEvent.click(stateButton("Destinos", "Cheio"));

    expect(await screen.findByRole("alert")).toHaveTextContent(OFFLINE);
    expect(mocks.toastError).toHaveBeenCalledWith(OFFLINE);
    expect(mocks.assign).not.toHaveBeenCalled();
    expect(callsTo(fetchMock, "/apply")).toHaveLength(1);
    expect(stateButton("Destinos", "Cheio")).not.toHaveAttribute(
      "aria-disabled",
    );
  });

  it("resposta de sucesso com caminho de outra origem não navega", async () => {
    stubServer({
      apply: { body: { ok: true, path: "//outro.exemplo.com/x" } },
    });
    await openPanel();
    await openFolder("Cadastros");

    await userEvent.click(stateButton("Destinos", "Cheio"));

    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(mocks.assign).not.toHaveBeenCalled();
  });

  it.each([
    ["sem caminho", { ok: true }],
    ["ok falso com 200", { ok: false, path: "/admin/destinos" }],
    ["caminho que não começa com barra", { ok: true, path: "admin" }],
    [
      "URL absoluta",
      { ok: true, path: "https://outro.exemplo.com/admin/destinos" },
    ],
    ["caminho com barra invertida", { ok: true, path: "/\\outro.exemplo.com" }],
    ["caminho com espaço", { ok: true, path: "/admin destinos" }],
    ["corpo que não é um objeto", "texto"],
  ])("resposta estranha (%s): alerta e nenhuma navegação", async (_name, body) => {
    stubServer({ apply: { body } });
    await openPanel();
    await openFolder("Cadastros");

    await userEvent.click(stateButton("Destinos", "Cheio"));

    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(mocks.assign).not.toHaveBeenCalled();
  });
});

describe("VisualTweaks — o manifesto com problema", () => {
  it("servidor fora do ar ao abrir: alerta com o comando e nenhuma pasta", async () => {
    stubServer({ manifest: "offline" });
    await openPanel();

    expect(await screen.findByRole("alert")).toHaveTextContent(OFFLINE);
    expect(mocks.toastError).toHaveBeenCalledWith(OFFLINE);
    expect(screen.queryByText("Cadastros")).toBeNull();
    expect(screen.queryByText("Carregando as telas…")).toBeNull();
  });

  it("token recusado no manifesto: mostra o erro curto do servidor", async () => {
    stubServer({
      manifest: { status: 401, body: { ok: false, error: "Token inválido." } },
    });
    await openPanel();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Token inválido.",
    );
  });

  it("manifesto com forma errada: alerta, sem quebrar", async () => {
    stubServer({ manifest: { body: { groups: "nada" } } });
    await openPanel();

    expect(await screen.findByRole("alert")).toBeInTheDocument();
  });

  it("entradas malformadas do manifesto ficam de fora; as boas aparecem", async () => {
    stubServer({
      manifest: {
        body: {
          groups: [
            { id: 7, label: "sem id de texto", screens: [] },
            null,
            {
              id: "inicio",
              label: "Início",
              screens: [
                { id: "x", label: "Sem estados válidos", states: [{ id: 1 }] },
              ],
              links: [
                { label: "Fora do app", path: "https://exemplo.com" },
                { label: "Duplo", path: "//exemplo.com" },
              ],
            },
          ],
        },
      },
    });
    await openPanel();

    expect(await screen.findByText("Início")).toBeInTheDocument();
    expect(screen.queryByText("sem id de texto")).toBeNull();
    await openFolder("Início");
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("depois de um erro, abrir de novo com o servidor de volta mostra as pastas", async () => {
    const fetchMock = stubServer({ manifest: "offline" });
    await openPanel();
    expect(await screen.findByRole("alert")).toBeInTheDocument();

    fetchMock.mockImplementation(async () => reply({ body: MANIFEST }));
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(queryPanel()).toBeNull());
    await userEvent.click(getTrigger());

    expect(await screen.findByText("Cadastros")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

// O servidor travado: o `fetch` só termina quando o sinal aborta, como o de verdade.
function hangUntilAborted(init: RequestInit | undefined): Promise<Response> {
  return new Promise<Response>((_resolve, reject) => {
    const signal = init?.signal;
    if (!signal) return;
    const abort = () => reject(signal.reason);
    if (signal.aborted) abort();
    else signal.addEventListener("abort", abort);
  });
}

// `AbortSignal.timeout(ms)` que estoura na hora quando `ms` é o prazo pedido (os outros nunca estouram).
let timeoutSpy: MockInstance<typeof AbortSignal.timeout> | undefined;

function expireTimeout(deadline: number) {
  timeoutSpy = vi
    .spyOn(AbortSignal, "timeout")
    .mockImplementation((ms: number) => {
      const controller = new AbortController();
      if (ms === deadline) {
        controller.abort(new DOMException("tempo esgotado", "TimeoutError"));
      }
      return controller.signal;
    });
}

describe("VisualTweaks — o prazo dos pedidos", () => {
  afterEach(() => {
    timeoutSpy?.mockRestore();
    timeoutSpy = undefined;
  });

  it("o manifesto leva um prazo de 15 s e o apply, de 60 s", async () => {
    timeoutSpy = vi.spyOn(AbortSignal, "timeout");
    const fetchMock = stubServer();
    await openPanel();
    await openFolder("Cadastros");

    await userEvent.click(stateButton("Destinos", "Cheio"));

    await waitFor(() => expect(mocks.assign).toHaveBeenCalledTimes(1));
    expect(timeoutSpy).toHaveBeenCalledWith(15_000);
    expect(timeoutSpy).toHaveBeenCalledWith(60_000);
    for (const route of ["/manifest", "/apply"]) {
      const [call] = callsTo(fetchMock, route);
      expect(call[1]?.signal).toBeInstanceOf(AbortSignal);
      expect(call[1]?.signal?.aborted).toBe(false);
    }
  });

  it("apply que estoura o prazo vira 'não responde', libera os botões e não navega", async () => {
    expireTimeout(60_000);
    const fetchMock = stubServer();
    fetchMock.mockImplementation(async (input, init) => {
      if (String(input) === `${URL_BASE}/manifest`) {
        return reply({ body: MANIFEST });
      }
      return hangUntilAborted(init);
    });
    await openPanel();
    await openFolder("Cadastros");

    await userEvent.click(stateButton("Destinos", "Cheio"));

    expect(await screen.findByRole("alert")).toHaveTextContent(OFFLINE);
    expect(mocks.toastError).toHaveBeenCalledWith(OFFLINE);
    expect(mocks.assign).not.toHaveBeenCalled();
    expect(mocks.reload).not.toHaveBeenCalled();
    // nada ficou preso em "Aplicando…" e dá para tentar de novo
    expect(
      screen.queryByRole("button", { name: "Aplicando…" }),
    ).not.toBeInTheDocument();
    expect(stateButton("Destinos", "Cheio")).not.toHaveAttribute(
      "aria-disabled",
    );
  });

  it("manifesto que estoura o prazo vira 'não responde' e some o 'Carregando'", async () => {
    expireTimeout(15_000);
    const fetchMock = stubServer();
    fetchMock.mockImplementation(async (_input, init) =>
      hangUntilAborted(init),
    );
    await openPanel();

    expect(await screen.findByRole("alert")).toHaveTextContent(OFFLINE);
    expect(mocks.toastError).toHaveBeenCalledWith(OFFLINE);
    expect(screen.queryByText("Carregando as telas…")).toBeNull();
  });

  it("abrir de novo antes do manifesto chegar cancela o pedido anterior sem mostrar erro", async () => {
    const fetchMock = stubServer();
    fetchMock.mockImplementation(async (_input, init) =>
      hangUntilAborted(init),
    );
    await openPanel();
    const [first] = callsTo(fetchMock, "/manifest");

    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(queryPanel()).toBeNull());
    fetchMock.mockImplementation(async () => reply({ body: MANIFEST }));
    await userEvent.click(getTrigger());

    expect(await screen.findByText("Cadastros")).toBeInTheDocument();
    expect(first[1]?.signal?.aborted).toBe(true);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(mocks.toastError).not.toHaveBeenCalled();
  });
});

describe("VisualTweaks — as telas sem sessão (Públicas)", () => {
  async function openPublicas() {
    await openPanel();
    await openFolder("Públicas");
  }

  it("cada link abre em outra aba, com a nota 'abra numa janela anônima'", async () => {
    stubServer();
    await openPublicas();

    const link = await screen.findByRole("link", { name: /^Entrar/ });
    expect(link).toHaveAttribute("href", "/entrar");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link.getAttribute("rel")).toContain("noopener");
    expect(link).toHaveTextContent("abra numa janela anônima");
    expect(screen.getAllByRole("link")).toHaveLength(2);
  });

  it("'Copiar endereço' copia o endereço completo (origem + caminho) e avisa", async () => {
    stubServer();
    const writeText = vi.fn(async () => {});
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });
    await openPublicas();

    fireEvent.click(
      await screen.findByRole("button", {
        name: "Copiar endereço de Redefinir senha",
      }),
    );

    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
    expect(writeText).toHaveBeenCalledWith(
      `${APP_ORIGIN}/redefinir-senha#token=visual-token`,
    );
    await waitFor(() =>
      expect(mocks.toastSuccess).toHaveBeenCalledWith("Endereço copiado."),
    );
    expect(mocks.toastError).not.toHaveBeenCalled();
  });

  it("o botão de copiar mostra o tooltip 'Copiar endereço'", async () => {
    stubServer();
    await openPublicas();

    const button = await screen.findByRole("button", {
      name: "Copiar endereço de Entrar",
    });
    fireEvent.pointerEnter(button, { pointerType: "mouse" });
    fireEvent.mouseEnter(button);
    fireEvent.pointerMove(button, { pointerType: "mouse" });
    fireEvent.mouseMove(button);
    fireEvent.focus(button);

    expect(await screen.findByText("Copiar endereço")).toBeInTheDocument();
  });

  it("sem área de transferência (ou recusada): avisa que não copiou, sem lançar", async () => {
    stubServer();
    Object.defineProperty(navigator, "clipboard", {
      value: undefined,
      configurable: true,
    });
    await openPublicas();

    fireEvent.click(
      await screen.findByRole("button", { name: "Copiar endereço de Entrar" }),
    );

    await waitFor(() =>
      expect(mocks.toastError).toHaveBeenCalledWith(
        "Não foi possível copiar o endereço.",
      ),
    );
    expect(mocks.toastSuccess).not.toHaveBeenCalled();
  });
});

describe("VisualTweaks — o tema", () => {
  it("o seletor mostra o tema de agora e troca para o claro e de volta ao escuro", async () => {
    stubServer();
    await openPanel();
    const claro = screen.getByRole("radio", { name: "Tema claro" });
    const escuro = screen.getByRole("radio", { name: "Tema escuro" });
    expect(escuro).toBeChecked();
    expect(document.documentElement).toHaveClass("dark");

    await userEvent.click(claro);
    expect(claro).toBeChecked();
    expect(document.documentElement).not.toHaveClass("dark");
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");

    await userEvent.click(escuro);
    expect(escuro).toBeChecked();
    expect(document.documentElement).toHaveClass("dark");
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
  });

  it("começa no claro quando é a escolha guardada", async () => {
    boot("light");
    stubServer();
    await openPanel();

    expect(screen.getByRole("radio", { name: "Tema claro" })).toBeChecked();
  });
});

describe("VisualTweaks — o movimento do painel", () => {
  const PANEL = '[data-visual-tweaks="panel"]';
  let restoreMedia: () => void = () => {};

  afterEach(() => {
    restoreMedia();
    restoreMedia = () => {};
  });

  it("o painel entra crescendo de 0,96 com fade e para no lugar", async () => {
    restoreMedia = stubReducedMotion(false);
    stubServer();
    render(tree());
    const first = styleOnInsert(PANEL, ["transform", "opacity"]);

    await userEvent.click(getTrigger());

    const start = await first;
    expect(start.opacity).toBe("0");
    expect(scaleOf(start.transform ?? "")).toBe(0.96);
    await waitFor(() => {
      expect(document.querySelector<HTMLElement>(PANEL)?.style.opacity).toBe(
        "1",
      );
    });
  });

  it("com movimento reduzido o painel só faz fade (sem escala)", async () => {
    restoreMedia = stubReducedMotion(true);
    stubServer();
    render(tree());
    const first = styleOnInsert(PANEL, ["transform", "opacity"]);

    await userEvent.click(getTrigger());

    expect(await first).toEqual({ transform: "", opacity: "0" });
    await waitFor(() => {
      expect(document.querySelector<HTMLElement>(PANEL)?.style.opacity).toBe(
        "1",
      );
    });
    expect(document.querySelector<HTMLElement>(PANEL)?.style.transform).toBe(
      "",
    );
  });
});
