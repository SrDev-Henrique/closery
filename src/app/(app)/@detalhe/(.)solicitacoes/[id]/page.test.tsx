import { render, screen, within } from "@testing-library/react";
import {
  Children,
  isValidElement,
  type ReactElement,
  type ReactNode,
} from "react";
import { describe, expect, it, vi } from "vitest";

import { RequestDetailSkeleton } from "@/components/solicitacoes/RequestDetailSkeleton";
import { RequestSheet } from "@/components/solicitacoes/RequestSheet";
import InterceptedRequestPage from "./page";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ back: vi.fn() }),
  useParams: () => ({ id: "00000000-0000-4000-8000-000000000000" }),
}));
vi.mock("@/components/solicitacoes/RequestDetail", () => ({
  RequestDetail: () => null,
}));

// O conteúdo do Suspense é um componente assíncrono de servidor: o jsdom não o
// renderiza. O que o teste cobre é o fallback de carregamento, que é o que a
// pessoa vê (e o leitor de tela anuncia) enquanto o detalhe chega.
function loadingFallback(): ReactNode {
  const page = InterceptedRequestPage({ params: new Promise(() => {}) });
  const sheet = page as ReactElement<{ children: ReactElement }>;
  expect(sheet.type).toBe(RequestSheet);
  const suspense = sheet.props.children as ReactElement<{
    fallback: ReactNode;
  }>;
  expect(isValidElement(suspense)).toBe(true);
  return suspense.props.fallback;
}

describe("detalhe interceptado: fallback de carregamento", () => {
  it("o diálogo tem nome acessível enquanto o detalhe carrega", () => {
    render(<RequestSheet>{loadingFallback()}</RequestSheet>);

    expect(
      screen.getByRole("dialog", { name: "Carregando solicitação" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Carregando solicitação")).toHaveClass("sr-only");
  });

  it("o esqueleto do fallback é o do preview (uma coluna, com a barra de selos), não o da página", () => {
    const fallback = loadingFallback() as ReactElement<{
      children: ReactNode;
    }>;
    const skeleton = Children.toArray(fallback.props.children).find(
      (child): child is ReactElement<{ layout?: string }> =>
        isValidElement(child) && child.type === RequestDetailSkeleton,
    );

    expect(skeleton).toBeDefined();
    expect(skeleton?.props.layout).toBe("sheet");
  });

  it("dentro do painel o esqueleto põe os selos na barra, ao lado do Fechar, e os blocos no corpo", () => {
    render(<RequestSheet>{loadingFallback()}</RequestSheet>);

    const dialog = screen.getByRole("dialog");
    expect(dialog.querySelector('[aria-busy="true"]')).not.toBeNull();
    expect(
      within(dialog).getByRole("button", { name: "Fechar" }),
    ).toBeInTheDocument();
    const bar = dialog.querySelector('[data-slot="request-sheet-status"]');
    expect(bar?.querySelectorAll('[data-slot="skeleton"]').length).toBe(2);
    const body = dialog.querySelector('[data-slot="request-sheet-body"]');
    expect(
      body?.querySelectorAll('[data-slot="skeleton"]').length,
    ).toBeGreaterThanOrEqual(3);
  });
});
