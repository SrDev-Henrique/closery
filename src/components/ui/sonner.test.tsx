import { act, render, screen } from "@testing-library/react";
import { toast } from "sonner";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Toaster } from "@/components/ui/sonner";

// O Vitest roda no jsdom, sem o CSS do Tailwind nem o do sonner: aqui se prova o que o componente decide
// (deslocamento por variável, duração, ícones, rótulos, tema). Fundo, cor, sombra, altura de 48 e o 24 ou 96
// de distância da borda se provam por estilo calculado no E2E (e2e/passagem.spec.ts).

function toaster(): HTMLElement {
  const element = document.querySelector<HTMLElement>("[data-sonner-toaster]");
  if (!element) throw new Error("Toaster sem toast na tela");
  return element;
}

function toastItem(): HTMLElement {
  const element = document.querySelector<HTMLElement>("[data-sonner-toast]");
  if (!element) throw new Error("nenhum toast na tela");
  return element;
}

async function advance(ms: number) {
  await act(async () => {
    vi.advanceTimersByTime(ms);
  });
}

// O sonner entrega o toast ao Toaster num setTimeout(0): com o relógio falso é preciso andar um tick.
async function show(emit: () => void) {
  act(() => {
    emit();
  });
  await advance(1);
}

beforeEach(() => {
  vi.useFakeTimers();
  document.documentElement.classList.add("dark");
});

afterEach(() => {
  act(() => {
    toast.dismiss();
  });
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
  document.documentElement.classList.remove("dark");
});

describe("Toaster", () => {
  it("fica embaixo no centro e lê o deslocamento de baixo da variável --toast-offset (24px sem a barra)", async () => {
    render(<Toaster />);
    await show(() => toast.success("Turno entregue."));

    const list = toaster();
    expect(list).toHaveAttribute("data-y-position", "bottom");
    expect(list).toHaveAttribute("data-x-position", "center");
    expect(list.style.getPropertyValue("--offset-bottom")).toBe(
      "var(--toast-offset, 24px)",
    );
    expect(list.style.getPropertyValue("--mobile-offset-bottom")).toBe(
      "var(--toast-offset, 24px)",
    );
  });

  it("a região se chama 'Notificações' (leitor de tela em pt-BR)", () => {
    render(<Toaster />);

    expect(
      document.querySelector('section[aria-label^="Notificações"]'),
    ).toBeInTheDocument();
    expect(document.querySelector('[aria-label^="Notifications"]')).toBeNull();
  });

  it("a lista declara z-100: fica acima do véu e do painel do Dialog (z-50), que preso embaixo cobriria o toast", async () => {
    render(<Toaster />);
    await show(() => toast.success("Turno entregue."));

    expect(toaster()).toHaveClass("z-100!");
  });

  it("o sucesso é a pílula: texto e um círculo de 24 com o check de 13", async () => {
    render(<Toaster />);
    await show(() => toast.success("Turno entregue."));

    const item = toastItem();
    expect(screen.getByText("Turno entregue.")).toBeInTheDocument();
    const icon = item.querySelector("[data-icon]");
    const circle = icon?.querySelector("span");
    expect(circle).toHaveClass(
      "size-6",
      "rounded-full",
      "bg-primary-foreground",
    );
    expect(circle?.querySelector("svg")).toHaveClass("size-[13px]");
    expect(icon).toHaveClass("size-6!");
  });

  it("o erro usa --danger e o CircleAlert, não o check", async () => {
    render(<Toaster />);
    await show(() => toast.error("Não foi possível salvar."));

    const item = toastItem();
    expect(item).toHaveClass("bg-danger!", "text-danger-foreground!");
    expect(item.querySelector("svg")).toHaveClass("lucide-circle-alert");
    expect(item.querySelector("[data-icon] span")).toBeNull();
  });

  it("o sucesso não ganha a cor de erro", async () => {
    render(<Toaster />);
    await show(() => toast.success("Recebimento confirmado."));

    expect(toastItem()).not.toHaveClass("bg-danger!");
  });

  it("sem ação some em 2,6s (2599ms ainda está na tela)", async () => {
    render(<Toaster />);
    await show(() => toast.success("Correção registrada."));

    await advance(2598);
    expect(screen.getByText("Correção registrada.")).toBeInTheDocument();

    await advance(1);
    await advance(300);
    expect(screen.queryByText("Correção registrada.")).not.toBeInTheDocument();
  });

  it("a duração do próprio toast vence a do Toaster", async () => {
    render(<Toaster />);
    await show(() => toast.success("Longo.", { duration: 5000 }));

    await advance(4000);
    expect(screen.getByText("Longo.")).toBeInTheDocument();
  });

  it("uma mensagem longa quebra linha e aparece inteira (a altura de 48 é mínima, não fixa)", async () => {
    render(<Toaster />);
    const message = "Não foi possível registrar a correção. ".repeat(8).trim();
    await show(() => toast.error(message));

    expect(screen.getByText(message)).toBeInTheDocument();
    expect(toastItem()).toHaveClass("min-h-12!", "h-auto!");
  });

  it("segue o tema do app (escuro padrão; sem a classe dark do <html>, claro)", async () => {
    const { unmount } = render(<Toaster />);
    await show(() => toast.success("Escuro."));
    expect(toaster()).toHaveAttribute("data-sonner-theme", "dark");
    unmount();

    document.documentElement.classList.remove("dark");
    render(<Toaster />);
    await show(() => toast.success("Claro."));
    expect(toaster()).toHaveAttribute("data-sonner-theme", "light");
  });

  it("as cores da pílula são tokens (sem hex nem rgb)", async () => {
    render(<Toaster />);
    await show(() => toast.success("Turno entregue."));

    const style = toaster().getAttribute("style") ?? "";
    expect(style).toContain("--normal-bg: var(--primary)");
    expect(style).toContain("--normal-text: var(--primary-foreground)");
    expect(style).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(/i);
  });

  it("as props de quem usa vencem os padrões (duration)", async () => {
    render(<Toaster duration={500} />);
    await show(() => toast.success("Rápido."));

    await advance(500);
    await advance(300);
    expect(screen.queryByText("Rápido.")).not.toBeInTheDocument();
  });
});
