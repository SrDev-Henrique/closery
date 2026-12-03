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
    render(<ProfilePreview {...BASE} />);

    expect(
      screen.getByRole("region", { name: "Prévia do perfil" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Carla Teste")).toBeInTheDocument();
    expect(screen.getByText("carla@example.test")).toBeInTheDocument();
    expect(screen.getByText("OPERADOR")).toBeInTheDocument();
    expect(screen.getByText("ULD")).toBeInTheDocument();
    expect(screen.getByText("Assim a equipe vê você.")).toBeInTheDocument();
  });

  it("administrador: chip ADMIN e nenhum setor", () => {
    // `role` é uma prop do componente (o papel da pessoa), não um papel ARIA.
    const admin = { role: "admin" as const, sector: null };
    render(<ProfilePreview {...BASE} {...admin} />);

    expect(screen.getByText("ADMIN")).toBeInTheDocument();
    expect(screen.queryByText("OPERADOR")).not.toBeInTheDocument();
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

  it("avatar ainda sem desenho: nem a imagem nem as iniciais (um bloco em espera)", () => {
    const { container } = render(<ProfilePreview {...BASE} avatarLoading />);

    expect(container.querySelector("img")).toBeNull();
    expect(screen.queryByText("CT")).not.toBeInTheDocument();
  });

  it("nome apagado: 'Seu nome' no lugar e as iniciais do nome que a pessoa tem", () => {
    render(<ProfilePreview {...BASE} name="   " fallbackName="Bruno Teste" />);

    expect(screen.getByText("Seu nome")).toBeInTheDocument();
    expect(screen.getByText("BT")).toBeInTheDocument();
  });

  it("espaços repetidos do rascunho saem normalizados na prévia", () => {
    render(<ProfilePreview {...BASE} name="  Ana    Teste " />);

    expect(screen.getByText("Ana Teste")).toBeInTheDocument();
  });
});
