import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { TransitionStartFunction } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { TransitionScope, useScopedTransition } from "./TransitionScope";

function deferred() {
  let release: () => void = () => {};
  const promise = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { promise, release };
}

function Consumer({
  name,
  wait,
  seen,
}: {
  name: string;
  wait?: Promise<void>;
  seen?: TransitionStartFunction[];
}) {
  const [pending, startTransition] = useScopedTransition();
  seen?.push(startTransition);
  return (
    <div>
      <span data-testid={`${name}-pending`}>{String(pending)}</span>
      <button
        type="button"
        onClick={() =>
          startTransition(async () => {
            await wait;
          })
        }
      >
        {name}
      </button>
    </div>
  );
}

describe("TransitionScope", () => {
  it("dentro do escopo, dois consumidores dividem a mesma transição", async () => {
    const gate = deferred();
    render(
      <TransitionScope>
        <Consumer name="a" wait={gate.promise} />
        <Consumer name="b" />
      </TransitionScope>,
    );
    expect(screen.getByTestId("a-pending")).toHaveTextContent("false");
    expect(screen.getByTestId("b-pending")).toHaveTextContent("false");

    await userEvent.click(screen.getByRole("button", { name: "a" }));
    expect(screen.getByTestId("a-pending")).toHaveTextContent("true");
    expect(screen.getByTestId("b-pending")).toHaveTextContent("true");

    await act(async () => gate.release());
    await waitFor(() =>
      expect(screen.getByTestId("b-pending")).toHaveTextContent("false"),
    );
    expect(screen.getByTestId("a-pending")).toHaveTextContent("false");
  });

  it("fora do escopo, cada consumidor tem a transição dele (o comportamento de hoje)", async () => {
    const gate = deferred();
    render(
      <>
        <Consumer name="a" wait={gate.promise} />
        <Consumer name="b" />
      </>,
    );
    await userEvent.click(screen.getByRole("button", { name: "a" }));
    expect(screen.getByTestId("a-pending")).toHaveTextContent("true");
    expect(screen.getByTestId("b-pending")).toHaveTextContent("false");
    await act(async () => gate.release());
    await waitFor(() =>
      expect(screen.getByTestId("a-pending")).toHaveTextContent("false"),
    );
  });

  it("dois escopos não se misturam", async () => {
    const gate = deferred();
    render(
      <>
        <TransitionScope>
          <Consumer name="a" wait={gate.promise} />
        </TransitionScope>
        <TransitionScope>
          <Consumer name="b" />
        </TransitionScope>
      </>,
    );
    await userEvent.click(screen.getByRole("button", { name: "a" }));
    expect(screen.getByTestId("a-pending")).toHaveTextContent("true");
    expect(screen.getByTestId("b-pending")).toHaveTextContent("false");
    await act(async () => gate.release());
  });

  it("o startTransition devolvido é o mesmo entre renders do escopo", async () => {
    const seen: TransitionStartFunction[] = [];
    const gate = deferred();
    render(
      <TransitionScope>
        <Consumer name="a" wait={gate.promise} seen={seen} />
      </TransitionScope>,
    );
    await userEvent.click(screen.getByRole("button", { name: "a" }));
    await act(async () => gate.release());
    await waitFor(() =>
      expect(screen.getByTestId("a-pending")).toHaveTextContent("false"),
    );
    expect(seen.length).toBeGreaterThan(1);
    expect(new Set(seen).size).toBe(1);
  });

  it("não desenha nada além dos filhos: nenhum elemento nem script (hidratação)", () => {
    expect(
      renderToString(
        <TransitionScope>
          <p>oi</p>
        </TransitionScope>,
      ),
    ).toBe("<p>oi</p>");
  });
});
