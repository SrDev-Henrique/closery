import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ProfilePreview } from "./ProfilePreview";

const BASE = {
  name: "Carla Teste",
  fallbackName: "Carla Teste",
  email: "carla@example.test",
  role: "operator" as const,
  sector: { name: "ULD", color: "lilac" as const },
  avatarSrc: null,
  avatarLoading: false,
};

describe("ProfilePreview", () => {
  it("mostra nome, e-mail, o papel e o setor do operador", () => {
    const { container } = render(<ProfilePreview {...BASE} />);

    expect(
      screen.getByRole("region", { name: "Prévia do perfil" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Carla Teste")).toBeInTheDocument();
    expect(screen.getByText("carla@example.test")).toBeInTheDocument();
    expect(
      container.querySelector('[data-slot="profile-role-chip"]'),
    ).not.toBeNull();
    expect(screen.getByText("ULD")).toBeInTheDocument();
  });

  it("administrador: o chip de papel muda e não há setor", () => {
    // `role` é uma prop do componente (o papel da pessoa), não um papel ARIA.
    const admin = { role: "admin" as const, sector: null };
    const { container, rerender } = render(<ProfilePreview {...BASE} />);
    const operatorChip = container.querySelector(
      '[data-slot="profile-role-chip"]',
    )?.textContent;

    rerender(<ProfilePreview {...BASE} {...admin} />);

    const adminChip = container.querySelector(
      '[data-slot="profile-role-chip"]',
    )?.textContent;
    expect(adminChip).toBeTruthy();
    expect(adminChip).not.toBe(operatorChip);
    expect(screen.queryByText("ULD")).not.toBeInTheDocument();
  });

  it("sem avatar: as iniciais do nome (até duas) no lugar da imagem", () => {
    const { container } = render(
      <ProfilePreview {...BASE} name="Maria da Silva Souza" />,
    );

    expect(screen.getByText("MD")).toBeInTheDocument();
    expect(container.querySelector("img")).toBeNull();
  });

  it("com avatar: a imagem desenhada, com texto alternativo", () => {
    render(<ProfilePreview {...BASE} avatarSrc="data:image/svg+xml;x" />);

    const image = screen.getByRole("img", { name: "Seu avatar" });
    expect(image).toHaveAttribute("src", "data:image/svg+xml;x");
    expect(screen.queryByText("CT")).not.toBeInTheDocument();
  });

  it("avatar ainda sem desenho: nem a imagem nem as iniciais, só o esqueleto do projeto em espera", () => {
    const { container } = render(<ProfilePreview {...BASE} avatarLoading />);

    expect(container.querySelector("img")).toBeNull();
    expect(screen.queryByText("CT")).not.toBeInTheDocument();
    expect(container.querySelectorAll('[data-slot="skeleton"]')).toHaveLength(
      1,
    );
  });

  it("com o desenho pronto ou sem avatar, não há esqueleto", () => {
    const { container, rerender } = render(<ProfilePreview {...BASE} />);
    expect(container.querySelector('[data-slot="skeleton"]')).toBeNull();

    rerender(<ProfilePreview {...BASE} avatarSrc="data:image/svg+xml;x" />);
    expect(container.querySelector('[data-slot="skeleton"]')).toBeNull();
  });

  it("nome apagado: 'Seu nome' no lugar e as iniciais do nome que a pessoa tem", () => {
    render(<ProfilePreview {...BASE} name="   " fallbackName="Bruno Teste" />);

    expect(screen.getByText("Seu nome")).toBeInTheDocument();
    expect(screen.getByText("BT")).toBeInTheDocument();
  });

  it("nome apagado: o 'Seu nome' fica na tinta apagada do token, sem opacidade (que o tirava do AA)", () => {
    const { rerender } = render(
      <ProfilePreview {...BASE} name="" fallbackName="Bruno Teste" />,
    );

    const empty = screen.getByText("Seu nome");
    expect(empty).toHaveClass("text-muted-foreground");
    expect(empty.className).not.toMatch(/opacity-/);

    rerender(<ProfilePreview {...BASE} name="Bruno Teste" />);
    const filled = screen.getByText("Bruno Teste");
    expect(filled).not.toHaveClass("text-muted-foreground");
  });

  it("espaços repetidos do rascunho saem normalizados na prévia", () => {
    render(<ProfilePreview {...BASE} name="  Ana    Teste " />);

    expect(screen.getByText("Ana Teste")).toBeInTheDocument();
  });
});
