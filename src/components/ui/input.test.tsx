import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { Input } from "@/components/ui/input";
import {
  heightUnit,
  MIN_DESKTOP_UNIT,
  TOUCH_UNIT,
} from "../../../test/touchTargets";

function renderedClassName(): string {
  render(<Input aria-label="Campo" />);
  return screen.getByRole("textbox", { name: "Campo" }).className;
}

describe("Input — alvos de toque (ui-rules §1.4)", () => {
  it("tem pelo menos 36px (h-9) no desktop e 44px (h-11) abaixo de md", () => {
    const className = renderedClassName();
    expect(heightUnit(className, "")).toBeGreaterThanOrEqual(MIN_DESKTOP_UNIT);
    expect(heightUnit(className, "max-md:")).toBe(TOUCH_UNIT);
  });

  it("mantém o texto de 16px no celular (evita zoom do iOS)", () => {
    const classes = renderedClassName().split(" ");
    expect(classes).toContain("text-base");
    expect(classes).toContain("md:text-sm");
  });

  it("override de altura em className não remove o alvo de toque do celular", () => {
    render(<Input aria-label="Campo" className="h-6" />);
    const className = screen.getByRole("textbox", { name: "Campo" }).className;
    expect(heightUnit(className, "max-md:")).toBe(TOUCH_UNIT);
  });

  it("o variant padrão não muda com a variante nova: continua transparente, com md:text-sm", () => {
    render(<Input aria-label="Campo" />);
    const field = screen.getByRole("textbox", { name: "Campo" });
    expect(field).toHaveClass("bg-transparent", "md:text-sm", "rounded-lg");
    expect(field).toHaveAttribute("data-variant", "default");
    expect(field).not.toHaveAttribute("data-tone");
  });
});

describe("Input variant=surface (handoff #3, PD-E12)", () => {
  function surfaceField(
    tone?: "accent" | "card" | "on-danger" | "on-pastel",
  ): HTMLInputElement {
    render(<Input aria-label="Campo" variant="surface" tone={tone} />);
    return screen.getByRole("textbox", { name: "Campo" }) as HTMLInputElement;
  }

  it("tem 44px e 16px em toda largura: h-11 sem o max-md, text-base sem o md:text-sm", () => {
    const field = surfaceField();
    expect(field).toHaveClass(
      "h-11",
      "text-base",
      "rounded-[16px]",
      "border-0",
      "px-4",
      "w-full",
    );
    for (const name of [
      "h-9",
      "max-md:h-11",
      "md:text-sm",
      "border",
      "bg-transparent",
      "dark:bg-input/30",
    ]) {
      expect(field, name).not.toHaveClass(name);
    }
    expect(heightUnit(field.className, "")).toBe(TOUCH_UNIT);
  });

  it("o tom padrão é accent: fundo accent e anel de 2px na tinta no foco", () => {
    const field = surfaceField();
    expect(field).toHaveAttribute("data-variant", "surface");
    expect(field).toHaveAttribute("data-tone", "accent");
    expect(field).toHaveClass(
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
    const field = surfaceField(tone);
    expect(field).toHaveAttribute("data-tone", tone);
    expect(field).toHaveClass(background, ring, "focus-visible:ring-2");
  });

  it("on-danger ganha a borda danger-foreground/60 só no escuro (o tom é o mesmo do Textarea)", () => {
    const field = surfaceField("on-danger");
    expect(field).toHaveClass(
      "border-0",
      "dark:border",
      "dark:border-danger-foreground/60",
    );
    const names = field.className.split(/\s+/);
    expect(
      names.filter(
        (name) =>
          name === "border" ||
          (name.startsWith("border-") && name !== "border-0"),
      ),
      "nenhuma borda sem o dark:",
    ).toEqual([]);
  });

  it("os tons não vazam um para o outro (nenhum fundo ou anel de sobra)", () => {
    const backgrounds = ["bg-accent", "bg-card", "bg-on-pastel-soft"];
    const field = surfaceField("card");
    expect(
      backgrounds.filter((name) => field.classList.contains(name)),
    ).toEqual(["bg-card"]);
  });

  it("on-pastel escreve em tinta fixa, com o placeholder do par medido sobre o amarelo", () => {
    const field = surfaceField("on-pastel");
    expect(field).toHaveClass(
      "text-on-pastel",
      "placeholder:text-on-highlight-muted",
    );
  });

  it("o foco é um anel de 2px: sem o anel ring-3 do padrão, sem a borda de foco e sem outline-offset", () => {
    const names = surfaceField().className.split(/\s+/);
    expect(names).not.toContain("focus-visible:ring-3");
    expect(names).not.toContain("focus-visible:ring-ring/50");
    expect(names).not.toContain("focus-visible:border-ring");
    expect(names.filter((name) => name.includes("outline-offset"))).toEqual([]);
  });

  it("className de quem usa vence a base (altura e raio)", () => {
    render(
      <Input
        aria-label="Campo"
        variant="surface"
        className="h-12 rounded-[18px]"
      />,
    );
    const field = screen.getByRole("textbox", { name: "Campo" });
    expect(field).toHaveClass("h-12", "rounded-[18px]");
    expect(field).not.toHaveClass("h-11");
    expect(field).not.toHaveClass("rounded-[16px]");
  });

  it("aceita texto, respeita o maxLength e repassa os atributos", async () => {
    const user = userEvent.setup();
    render(
      <Input aria-label="Campo" variant="surface" maxLength={5} name="nota" />,
    );
    const field = screen.getByRole("textbox", { name: "Campo" });
    await user.type(field, "abcdefgh");
    expect(field).toHaveValue("abcde");
    expect(field).toHaveAttribute("maxlength", "5");
    expect(field).toHaveAttribute("name", "nota");
  });

  it("desabilitado não recebe digitação e fica a 50%", async () => {
    const user = userEvent.setup();
    render(<Input aria-label="Campo" variant="surface" disabled />);
    const field = screen.getByRole("textbox", { name: "Campo" });
    await user.type(field, "x");
    expect(field).toBeDisabled();
    expect(field).toHaveValue("");
    expect(field).toHaveClass("disabled:opacity-50");
  });

  it("tone sem variant=surface é erro de tipo e não muda o campo padrão", () => {
    const toneSemSurface = () => (
      // @ts-expect-error `tone` só vale com variant="surface"
      <Input aria-label="Campo" tone="card" />
    );
    render(toneSemSurface());
    const field = screen.getByRole("textbox", { name: "Campo" });
    expect(field).toHaveClass("bg-transparent");
    expect(field).not.toHaveClass("bg-card");
    expect(field).not.toHaveAttribute("data-tone");
  });
});
