import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { AvatarTile } from "./AvatarTile";

const SRC = "data:image/svg+xml;x=1";

describe("AvatarTile", () => {
  it("com o desenho pronto mostra a imagem com texto alternativo e sem iniciais", () => {
    render(<AvatarTile src={SRC} loading={false} initials="CT" />);

    expect(screen.getByRole("img", { name: "Seu avatar" })).toHaveAttribute(
      "src",
      SRC,
    );
    expect(screen.queryByText("CT")).not.toBeInTheDocument();
  });

  it("o texto alternativo é de quem usa o tile", () => {
    render(
      <AvatarTile
        src={SRC}
        loading={false}
        initials="CT"
        alt="Prévia do avatar"
      />,
    );

    expect(
      screen.getByRole("img", { name: "Prévia do avatar" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("img", { name: "Seu avatar" })).toBeNull();
  });

  it("sem avatar mostra as iniciais e nenhuma imagem nem esqueleto", () => {
    const { container } = render(
      <AvatarTile src={null} loading={false} initials="CT" />,
    );

    expect(screen.getByText("CT")).toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(container.querySelector('[data-slot="skeleton"]')).toBeNull();
  });

  it("com avatar mas sem o desenho ainda: só o esqueleto, escondido do leitor de tela", () => {
    const { container } = render(
      <AvatarTile src={null} loading initials="CT" />,
    );

    expect(screen.queryByText("CT")).not.toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    const skeletons = container.querySelectorAll('[data-slot="skeleton"]');
    expect(skeletons).toHaveLength(1);
    expect(skeletons[0]).toHaveAttribute("aria-hidden", "true");
  });

  it("o desenho vence o esqueleto: se a imagem chegou, `loading` não a esconde", () => {
    const { container } = render(
      <AvatarTile src={SRC} loading initials="CT" />,
    );

    expect(screen.getByRole("img")).toBeInTheDocument();
    expect(container.querySelector('[data-slot="skeleton"]')).toBeNull();
  });

  it("a moldura leva as classes de quem usa, sem perder as da base", () => {
    const { container } = render(
      <AvatarTile
        src={SRC}
        loading={false}
        initials="CT"
        className="size-28"
        innerClassName="rounded-3xl"
      />,
    );

    const frame = container.firstElementChild as HTMLElement;
    expect(frame).toHaveAttribute("data-slot", "avatar-tile");
    expect(frame).toHaveClass("size-28", "flex-none");
    expect(screen.getByRole("img")).toHaveClass("rounded-3xl");
  });
});
