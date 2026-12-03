import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { AuthCard } from "./AuthCard";
import { AuthColumns, AuthSingleColumn } from "./AuthColumns";
import { AuthHero } from "./AuthHero";

describe("AuthColumns", () => {
  it("o texto vem antes do cartão: a ordem do DOM é a ordem de leitura e de foco", () => {
    render(
      <AuthColumns>
        <AuthHero title="Entrar no Closery" lead="O acesso é só por convite." />
        <AuthCard label="Entrar">
          <input aria-label="E-mail" />
        </AuthCard>
      </AuthColumns>,
    );
    const heading = screen.getByRole("heading", { level: 1 });
    const card = screen.getByRole("region", { name: "Entrar" });
    expect(
      heading.compareDocumentPosition(card) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("não cria landmark: o <main> é só do layout", () => {
    render(
      <AuthColumns>
        <AuthHero title="Entrar no Closery" />
        <AuthCard label="Entrar">
          <p>formulário</p>
        </AuthCard>
      </AuthColumns>,
    );
    expect(screen.queryByRole("main")).toBeNull();
    expect(screen.queryByRole("banner")).toBeNull();
  });
});

describe("AuthSingleColumn", () => {
  it("guarda os blocos na ordem recebida e sem landmark próprio", () => {
    render(
      <AuthSingleColumn>
        <AuthHero title="Convite indisponível" />
        <AuthCard label="Já tem conta">
          <a href="/entrar">Entrar</a>
        </AuthCard>
      </AuthSingleColumn>,
    );
    const heading = screen.getByRole("heading", { level: 1 });
    const card = screen.getByRole("region", { name: "Já tem conta" });
    expect(
      heading.compareDocumentPosition(card) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(screen.queryByRole("main")).toBeNull();
  });
});
