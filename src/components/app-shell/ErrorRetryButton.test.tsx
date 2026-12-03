import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Suspense, startTransition, use, useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { ErrorRetryButton } from "@/components/app-shell/ErrorRetryButton";

describe("ErrorRetryButton", () => {
  it("é o botão 'Tentar de novo' e chama retry uma vez por clique", async () => {
    const retry = vi.fn();
    render(<ErrorRetryButton retry={retry} />);

    const button = screen.getByRole("button", { name: "Tentar de novo" });
    expect(button).not.toHaveAttribute("aria-disabled");
    await userEvent.click(button);

    expect(retry).toHaveBeenCalledTimes(1);
  });

  it("durante a nova tentativa fica aria-disabled e ignora o clique; ao terminar, volta", async () => {
    // O `retry` do Next monta a tela de novo numa transição; aqui uma transição que suspende até a gente
    // soltar faz o mesmo papel.
    let release: () => void = () => {};
    const retryCalls = vi.fn();

    function Pending({ promise }: { promise: Promise<void> | null }) {
      if (promise) use(promise);
      return null;
    }

    function Harness() {
      const [promise, setPromise] = useState<Promise<void> | null>(null);
      const retry = () => {
        retryCalls();
        startTransition(() =>
          setPromise(
            new Promise<void>((resolve) => {
              release = resolve;
            }),
          ),
        );
      };
      return (
        <>
          <Suspense fallback={null}>
            <Pending promise={promise} />
          </Suspense>
          <ErrorRetryButton retry={retry} />
        </>
      );
    }

    render(<Harness />);
    const button = screen.getByRole("button", { name: "Tentar de novo" });
    // O clique entra num `act` assíncrono: a tela suspende de propósito, e o `userEvent` usa um `act` síncrono.
    const click = () =>
      act(async () => {
        button.click();
      });

    await click();
    expect(button).toHaveAttribute("aria-disabled", "true");

    await click();
    expect(retryCalls).toHaveBeenCalledTimes(1);

    await act(async () => {
      release();
    });
    await waitFor(() => expect(button).not.toHaveAttribute("aria-disabled"));
  });
});
