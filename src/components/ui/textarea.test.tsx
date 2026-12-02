import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { Textarea } from "@/components/ui/textarea";

function field(): HTMLTextAreaElement {
  return screen.getByRole("textbox", {
    name: "Campo",
  }) as HTMLTextAreaElement;
}

describe("Textarea — o padrão não muda", () => {
  it("variant padrão: cresce com o texto, mínimo de 64px, 14px a partir de md e transparente", () => {
    render(<Textarea aria-label="Campo" />);
    expect(field()).toHaveClass(
      "field-sizing-content",
      "min-h-16",
      "md:text-sm",
      "rounded-lg",
      "bg-transparent",
    );
    expect(field()).toHaveAttribute("data-variant", "default");
    expect(field()).not.toHaveAttribute("data-tone");
  });
});

describe("Textarea variant=surface (handoff #3, PD-E12)", () => {
  it("raio 20, padding 14/16, 16px com linha de 24 em toda largura e alça de redimensionar", () => {
    render(<Textarea aria-label="Campo" variant="surface" rows={4} />);
    expect(field()).toHaveClass(
      "rounded-[20px]",
      "px-4",
      "py-3.5",
      "text-base",
      "leading-6",
      "resize-y",
      "border-0",
      "w-full",
    );
    expect(field()).toHaveAttribute("rows", "4");
    for (const name of [
      "field-sizing-content",
      "min-h-16",
      "md:text-sm",
      "border",
      "bg-transparent",
      "rounded-lg",
    ]) {
      expect(field(), name).not.toHaveClass(name);
    }
  });

  it("o leading-6 vem depois do text-base (o twMerge descartaria o leading que vem antes de um text-*)", () => {
    render(<Textarea aria-label="Campo" variant="surface" />);
    const names = field().className.split(/\s+/);
    expect(names.indexOf("leading-6")).toBeGreaterThan(
      names.indexOf("text-base"),
    );
  });

  it("o tom padrão é accent: fundo accent e anel de 2px na tinta no foco", () => {
    render(<Textarea aria-label="Campo" variant="surface" />);
    expect(field()).toHaveAttribute("data-variant", "surface");
    expect(field()).toHaveAttribute("data-tone", "accent");
    expect(field()).toHaveClass(
      "bg-accent",
      "focus-visible:ring-2",
      "focus-visible:ring-foreground",
    );
  });

  it.each([
    ["accent", "bg-accent", "focus-visible:ring-foreground"],
    ["card", "bg-card", "focus-visible:ring-foreground"],
    ["on-danger", "bg-card", "focus-visible:ring-foreground"],
    ["on-pastel", "bg-on-pastel-soft", "focus-visible:ring-on-pastel"],
  ] as const)("tone=%s usa %s e %s", (tone, background, ring) => {
    render(<Textarea aria-label="Campo" variant="surface" tone={tone} />);
    expect(field()).toHaveAttribute("data-tone", tone);
    expect(field()).toHaveClass(background, ring, "focus-visible:ring-2");
  });

  it("on-danger ganha a borda danger-foreground/60 só no escuro (no claro segue sem borda, como o card)", () => {
    render(<Textarea aria-label="Campo" variant="surface" tone="on-danger" />);
    expect(field()).toHaveClass(
      "border-0",
      "dark:border",
      "dark:border-danger-foreground/60",
    );
    const names = field().className.split(/\s+/);
    expect(
      names.filter(
        (name) =>
          name === "border" ||
          (name.startsWith("border-") && name !== "border-0"),
      ),
      "nenhuma borda sem o dark:",
    ).toEqual([]);
  });

  it("o card (dentro de bloco accent) não ganha a borda do on-danger", () => {
    render(<Textarea aria-label="Campo" variant="surface" tone="card" />);
    const names = field().className.split(/\s+/);
    expect(names.filter((name) => name.startsWith("dark:border"))).toEqual([]);
  });

  it("on-pastel escreve em tinta fixa, com o placeholder do par medido sobre o amarelo", () => {
    render(<Textarea aria-label="Campo" variant="surface" tone="on-pastel" />);
    expect(field()).toHaveClass(
      "text-on-pastel",
      "placeholder:text-on-highlight-muted",
    );
  });

  it("o foco é só o anel de 2px: sem ring-3, sem borda de foco e sem outline-offset", () => {
    render(<Textarea aria-label="Campo" variant="surface" />);
    const names = field().className.split(/\s+/);
    expect(names).not.toContain("focus-visible:ring-3");
    expect(names).not.toContain("focus-visible:ring-ring/50");
    expect(names).not.toContain("focus-visible:border-ring");
    expect(names.filter((name) => name.includes("outline-offset"))).toEqual([]);
  });

  it("o mínimo de cada uso vem do className: 120 nas ocorrências, 96 no motivo", () => {
    render(
      <Textarea
        aria-label="Campo"
        variant="surface"
        rows={4}
        className="min-h-[120px]"
      />,
    );
    expect(field()).toHaveClass("min-h-[120px]", "rounded-[20px]");
  });

  it("o recebimento troca raio e padding pelo className (84, 18, 12/14) sem somar dois", () => {
    render(
      <Textarea
        aria-label="Campo"
        variant="surface"
        rows={3}
        className="min-h-[84px] rounded-[18px] px-3.5 py-3"
      />,
    );
    expect(field()).toHaveClass(
      "min-h-[84px]",
      "rounded-[18px]",
      "px-3.5",
      "py-3",
    );
    for (const name of ["rounded-[20px]", "px-4", "py-3.5"]) {
      expect(field(), name).not.toHaveClass(name);
    }
  });

  it("aceita texto, respeita o maxLength e repassa os atributos", async () => {
    const user = userEvent.setup();
    render(
      <Textarea
        aria-label="Campo"
        variant="surface"
        maxLength={6}
        name="motivo"
        placeholder="Conte o motivo"
      />,
    );
    await user.type(field(), "abcdefghij");
    expect(field()).toHaveValue("abcdef");
    expect(field()).toHaveAttribute("name", "motivo");
    expect(field()).toHaveAttribute("placeholder", "Conte o motivo");
  });

  it("vazio e limite: campo novo começa vazio e aceita exatamente o maxLength", async () => {
    const user = userEvent.setup();
    render(<Textarea aria-label="Campo" variant="surface" maxLength={3} />);
    expect(field()).toHaveValue("");
    await user.type(field(), "abc");
    expect(field()).toHaveValue("abc");
    await user.type(field(), "d");
    expect(field()).toHaveValue("abc");
  });

  it("desabilitado não recebe digitação e fica a 50%", async () => {
    const user = userEvent.setup();
    render(<Textarea aria-label="Campo" variant="surface" disabled />);
    await user.type(field(), "x");
    expect(field()).toBeDisabled();
    expect(field()).toHaveValue("");
    expect(field()).toHaveClass("disabled:opacity-50");
  });

  it("tone sem variant=surface é erro de tipo e não muda o campo padrão", () => {
    const toneSemSurface = () => (
      // @ts-expect-error `tone` só vale com variant="surface"
      <Textarea aria-label="Campo" tone="card" />
    );
    render(toneSemSurface());
    expect(field()).toHaveClass("bg-transparent");
    expect(field()).not.toHaveClass("bg-card");
    expect(field()).not.toHaveAttribute("data-tone");
  });
});
