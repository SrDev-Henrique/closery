import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { fail, INTERNAL_ERROR_MESSAGE, ok } from "@/features/admin/result";

import { useSetupRunner } from "./useSetupRunner";

const mocks = vi.hoisted(() => ({
  refresh: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock("sonner", () => ({
  toast: { success: mocks.toastSuccess, error: mocks.toastError },
}));
// O mesmo roteador a cada render (como o do Next); o `unstable_rethrow` é o de verdade.
vi.mock("next/navigation", async (importOriginal) => {
  const router = { refresh: mocks.refresh };
  return {
    ...(await importOriginal<typeof import("next/navigation")>()),
    useRouter: () => router,
  };
});

function redirectError(): Error {
  return Object.assign(new Error("NEXT_REDIRECT"), {
    digest: "NEXT_REDIRECT;replace;/;307;",
  });
}

beforeEach(() => {
  vi.resetAllMocks();
});

describe("useSetupRunner", () => {
  it("sucesso: devolve o resultado, mostra o toast do texto e pede os dados de novo", async () => {
    const { result } = renderHook(() => useSetupRunner());

    let returned: unknown;
    await act(async () => {
      returned = await result.current.run(async () => ok({ id: "x" }), {
        success: "Salvo.",
      });
    });

    expect(returned).toEqual({ ok: true, id: "x" });
    expect(mocks.toastSuccess).toHaveBeenCalledWith("Salvo.");
    expect(mocks.refresh).toHaveBeenCalledTimes(1);
  });

  it("o texto do toast pode sair do resultado", async () => {
    const { result } = renderHook(() => useSetupRunner());

    await act(async () => {
      await result.current.run(async () => ok({ count: 3 }), {
        success: (data) => `${data.count} copiados.`,
      });
    });

    expect(mocks.toastSuccess).toHaveBeenCalledWith("3 copiados.");
  });

  it("sucesso sem texto é silencioso (a lista já mostra), mas ainda pede os dados de novo", async () => {
    const { result } = renderHook(() => useSetupRunner());

    await act(async () => {
      await result.current.run(async () => ok());
    });

    expect(mocks.toastSuccess).not.toHaveBeenCalled();
    expect(mocks.refresh).toHaveBeenCalledTimes(1);
  });

  it("recusa: o erro vira toast, devolve a falha e NÃO pede os dados de novo", async () => {
    const { result } = renderHook(() => useSetupRunner());

    let returned: unknown;
    await act(async () => {
      returned = await result.current.run(async () =>
        fail("NAME_TAKEN", "Já existe."),
      );
    });

    expect(returned).toMatchObject({ ok: false, code: "NAME_TAKEN" });
    expect(mocks.toastError).toHaveBeenCalledWith("Já existe.");
    expect(mocks.refresh).not.toHaveBeenCalled();
  });

  it("showError=false deixa o erro para o formulário: nenhum toast", async () => {
    const { result } = renderHook(() => useSetupRunner());

    await act(async () => {
      await result.current.run(async () => fail("NAME_TAKEN", "Já existe."), {
        showError: false,
      });
    });

    expect(mocks.toastError).not.toHaveBeenCalled();
  });

  it("exceção (rede, servidor) vira a falha genérica, sem vazar a mensagem do erro", async () => {
    const { result } = renderHook(() => useSetupRunner());

    let returned: unknown;
    await act(async () => {
      returned = await result.current.run(async () => {
        throw new Error("boom");
      });
    });

    expect(returned).toMatchObject({ ok: false, code: "INTERNAL" });
    expect(mocks.toastError).toHaveBeenCalledWith(INTERNAL_ERROR_MESSAGE);
    expect(mocks.toastError).not.toHaveBeenCalledWith("boom");
    expect(mocks.refresh).not.toHaveBeenCalled();
  });

  it("um redirect do Next sobe de novo, não é engolido como falha", async () => {
    const { result } = renderHook(() => useSetupRunner());

    await act(async () => {
      await expect(
        result.current.run(async () => {
          throw redirectError();
        }),
      ).rejects.toMatchObject({ digest: "NEXT_REDIRECT;replace;/;307;" });
    });

    expect(mocks.toastError).not.toHaveBeenCalled();
  });

  it("busy vale enquanto a ação roda e até os dados novos chegarem, e depois volta a falso", async () => {
    let finishAction: (value: ReturnType<typeof ok>) => void = () => {};
    let finishRefresh: () => void = () => {};
    mocks.refresh.mockReturnValue(
      new Promise<void>((resolve) => {
        finishRefresh = resolve;
      }),
    );
    const { result } = renderHook(() => useSetupRunner());
    expect(result.current.busy).toBe(false);

    let running: Promise<unknown> = Promise.resolve();
    act(() => {
      running = result.current.run(
        () =>
          new Promise<ReturnType<typeof ok>>((resolve) => {
            finishAction = resolve;
          }),
      );
    });
    expect(result.current.busy).toBe(true);

    await act(async () => {
      finishAction(ok());
      await running;
    });
    // A ação voltou, mas os dados novos ainda não: continua ocupado.
    expect(result.current.busy).toBe(true);

    await act(async () => {
      finishRefresh();
    });
    await waitFor(() => expect(result.current.busy).toBe(false));
  });

  it("duas ações em andamento: busy só cai quando as duas terminam", async () => {
    const finishers: Array<(value: ReturnType<typeof ok>) => void> = [];
    const pending = () =>
      new Promise<ReturnType<typeof ok>>((resolve) => {
        finishers.push(resolve);
      });
    const { result } = renderHook(() => useSetupRunner());

    let first: Promise<unknown> = Promise.resolve();
    let second: Promise<unknown> = Promise.resolve();
    act(() => {
      first = result.current.run(pending);
      second = result.current.run(pending);
    });
    await act(async () => {
      finishers[0]?.(ok());
      await first;
    });
    expect(result.current.busy).toBe(true);

    await act(async () => {
      finishers[1]?.(ok());
      await second;
    });
    await waitFor(() => expect(result.current.busy).toBe(false));
  });

  it("a ação que falha também solta o busy", async () => {
    const { result } = renderHook(() => useSetupRunner());

    await act(async () => {
      await result.current.run(async () => fail("INTERNAL", "x"), {
        showError: false,
      });
    });

    expect(result.current.busy).toBe(false);
  });

  it("failures conta as ações que falharam (recusa e exceção) e não as que deram certo", async () => {
    const { result } = renderHook(() => useSetupRunner());
    expect(result.current.failures.current).toBe(0);

    await act(async () => {
      await result.current.run(async () => ok());
    });
    expect(result.current.failures.current).toBe(0);

    await act(async () => {
      await result.current.run(async () => fail("NAME_TAKEN", "Já existe."), {
        showError: false,
      });
    });
    expect(result.current.failures.current).toBe(1);

    await act(async () => {
      await result.current.run(
        async () => {
          throw new Error("boom");
        },
        { showError: false },
      );
    });
    expect(result.current.failures.current).toBe(2);
  });

  it("a falha já está contada quando o busy cai (quem espera por ele lê o número certo)", async () => {
    let finishAction: (value: ReturnType<typeof fail>) => void = () => {};
    const { result } = renderHook(() => useSetupRunner());

    let running: Promise<unknown> = Promise.resolve();
    act(() => {
      running = result.current.run(
        () =>
          new Promise<ReturnType<typeof fail>>((resolve) => {
            finishAction = resolve;
          }),
        { showError: false },
      );
    });
    expect(result.current.busy).toBe(true);

    await act(async () => {
      finishAction(fail("INTERNAL", "x"));
      await running;
    });
    await waitFor(() => expect(result.current.busy).toBe(false));

    expect(result.current.failures.current).toBe(1);
  });
});
