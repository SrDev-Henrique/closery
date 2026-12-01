import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { spDate } from "../../../test/clock";
import { AutosaveIndicator } from "./AutosaveIndicator";

const LAST = {
  at: spDate("2026-11-20", "09:10"),
  byName: "Bia Teste",
  byId: "u-bia",
};

describe("AutosaveIndicator — visual do handoff", () => {
  it("a região é 14px com gap 8 e, no erro, toda em --destructive", () => {
    render(
      <AutosaveIndicator
        status={{ kind: "error", message: "Sem conexão." }}
        lastSaved={null}
        onRetry={vi.fn()}
      />,
    );
    expect(screen.getByRole("status")).toHaveClass(
      "gap-2",
      "text-[14px]",
      "text-destructive",
    );
    expect(screen.getByText("Não salvo.")).toHaveClass("font-bold");
  });

  it("fora do erro a região fica em --muted-foreground", () => {
    render(
      <AutosaveIndicator
        status={{ kind: "idle" }}
        lastSaved={null}
        onRetry={vi.fn()}
      />,
    );
    expect(screen.getByRole("status")).toHaveClass("text-muted-foreground");
    expect(screen.getByRole("status")).not.toHaveClass("text-destructive");
  });

  it("o 'Tentar de novo' é o danger-soft de 40px (44 no celular), fora do <output>", () => {
    render(
      <AutosaveIndicator
        status={{ kind: "error", message: "Sem conexão." }}
        lastSaved={null}
        onRetry={vi.fn()}
      />,
    );
    const retry = screen.getByRole("button", { name: "Tentar de novo" });
    expect(retry).toHaveClass(
      "bg-danger",
      "text-danger-foreground",
      "h-10",
      "max-md:h-11",
      "rounded-full",
      "font-heading",
      "font-bold",
    );
    expect(retry).not.toHaveClass("bg-destructive/15");
    expect(screen.getByRole("status")).not.toContainElement(retry);
  });
});

const LONG_NAME = "Carla Teste da Silva Albuquerque Nogueira de Oliveira";

describe("AutosaveIndicator — variante compact (barra fixa)", () => {
  const compact = (
    status: Parameters<typeof AutosaveIndicator>[0]["status"],
    lastSaved: Parameters<typeof AutosaveIndicator>[0]["lastSaved"] = null,
    onRetry = vi.fn(),
  ) =>
    render(
      <AutosaveIndicator
        variant="compact"
        status={status}
        lastSaved={lastSaved}
        onRetry={onRetry}
      />,
    );

  it("é uma região de status educada de 13.5px que ocupa o espaço que sobra", () => {
    compact({ kind: "idle" });
    const region = screen.getByRole("status");
    expect(region).toHaveAttribute("aria-live", "polite");
    expect(region).toHaveClass("min-w-0", "flex-1", "text-[13.5px]");
  });

  it("salvando: spinner decorativo e 'Salvando…'", () => {
    compact({ kind: "saving" });
    expect(screen.getByText("Salvando…")).toBeInTheDocument();
    const icon = screen.getByRole("status").querySelector("svg");
    expect(icon).toHaveAttribute("aria-hidden", "true");
    expect(icon).toHaveClass("animate-spin");
  });

  it("salvo: check decorativo e 'Salvo às HH:mm' no fuso de São Paulo", () => {
    compact({ kind: "saved", at: spDate("2026-11-20", "23:59") });
    expect(screen.getByText("Salvo às 23:59")).toBeInTheDocument();
    expect(screen.getByRole("status").querySelector("svg")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });

  it("parado com rascunho do servidor: 'Salvo às HH:mm por {nome}', sem ícone", () => {
    compact({ kind: "idle" }, LAST);
    expect(
      screen.getByText("Salvo às 09:10 por Bia Teste"),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Último salvamento/)).not.toBeInTheDocument();
    expect(screen.getByRole("status").querySelector("svg")).toBeNull();
  });

  it("parado sem nada salvo: 'Nada salvo ainda.'", () => {
    compact({ kind: "idle" });
    expect(screen.getByText("Nada salvo ainda.")).toBeInTheDocument();
  });

  it("nome longo: o texto fica inteiro no DOM e leva o ellipsis do CSS (truncate)", () => {
    compact({ kind: "idle" }, { ...LAST, byName: LONG_NAME });
    const text = screen.getByText(`Salvo às 09:10 por ${LONG_NAME}`);
    expect(text).toHaveClass("truncate");
  });

  it("erro: o status vira o botão 'Não salvo · Tentar de novo' e a mensagem real fica para o leitor de tela", async () => {
    const onRetry = vi.fn();
    compact({ kind: "error", message: "Sem conexão." }, null, onRetry);

    const retry = screen.getByRole("button", {
      name: "Não salvo · Tentar de novo",
    });
    expect(retry).toHaveClass(
      "bg-danger",
      "text-danger-foreground",
      "h-[34px]",
    );
    expect(screen.getByText("Sem conexão.")).toHaveClass("sr-only");
    expect(screen.getByRole("status")).toContainElement(retry);

    await userEvent.click(retry);
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it.each([
    [{ kind: "idle" }],
    [{ kind: "saving" }],
    [{ kind: "saved", at: spDate("2026-11-20", "09:10") }],
  ] as const)("fora do erro não há botão: %o", (status) => {
    compact(status);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});

describe("AutosaveIndicator", () => {
  it("é uma região de status educada (leitor de tela)", () => {
    render(
      <AutosaveIndicator
        status={{ kind: "idle" }}
        lastSaved={null}
        onRetry={vi.fn()}
      />,
    );

    expect(screen.getByRole("status")).toHaveAttribute("aria-live", "polite");
  });

  it("sem nada salvo e sem rascunho: 'Nada salvo ainda.'", () => {
    render(
      <AutosaveIndicator
        status={{ kind: "idle" }}
        lastSaved={null}
        onRetry={vi.fn()}
      />,
    );

    expect(screen.getByText("Nada salvo ainda.")).toBeInTheDocument();
  });

  it("parado, com rascunho do servidor: último salvamento e quem salvou", () => {
    render(
      <AutosaveIndicator
        status={{ kind: "idle" }}
        lastSaved={LAST}
        onRetry={vi.fn()}
      />,
    );

    expect(
      screen.getByText("Último salvamento às 09:10 por Bia Teste"),
    ).toBeInTheDocument();
  });

  it("salvando: 'Salvando…'", () => {
    render(
      <AutosaveIndicator
        status={{ kind: "saving" }}
        lastSaved={LAST}
        onRetry={vi.fn()}
      />,
    );

    expect(screen.getByText("Salvando…")).toBeInTheDocument();
    expect(screen.queryByText(/Último salvamento/)).not.toBeInTheDocument();
  });

  it("salvo: 'Salvo às HH:mm' no fuso de São Paulo", () => {
    render(
      <AutosaveIndicator
        status={{ kind: "saved", at: spDate("2026-11-20", "23:59") }}
        lastSaved={LAST}
        onRetry={vi.fn()}
      />,
    );

    expect(screen.getByText("Salvo às 23:59")).toBeInTheDocument();
  });

  it("erro: 'Não salvo.', a mensagem e o botão 'Tentar de novo'", async () => {
    const onRetry = vi.fn();
    render(
      <AutosaveIndicator
        status={{ kind: "error", message: "Sem conexão." }}
        lastSaved={LAST}
        onRetry={onRetry}
      />,
    );

    expect(screen.getByText("Não salvo.")).toBeInTheDocument();
    expect(screen.getByText("Sem conexão.")).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", { name: "Tentar de novo" }),
    );
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("fora do erro não há botão de tentar de novo", () => {
    render(
      <AutosaveIndicator
        status={{ kind: "saving" }}
        lastSaved={null}
        onRetry={vi.fn()}
      />,
    );

    expect(
      screen.queryByRole("button", { name: "Tentar de novo" }),
    ).not.toBeInTheDocument();
  });

  it.each([
    [{ kind: "idle" }],
    [{ kind: "saving" }],
    [{ kind: "saved", at: spDate("2026-11-20", "09:10") }],
    [{ kind: "error", message: "Sem rede." }],
  ] as const)("todo estado leva um ícone decorativo ao lado do texto: %o", (status) => {
    render(
      <AutosaveIndicator status={status} lastSaved={null} onRetry={vi.fn()} />,
    );

    const icon = screen.getByRole("status").querySelector("svg");
    expect(icon).not.toBeNull();
    expect(icon).toHaveAttribute("aria-hidden", "true");
  });
});
