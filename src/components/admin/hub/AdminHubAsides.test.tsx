import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { SectorColor } from "@/features/sectors/colors";
import { HubSectorDots, HubTeamAside } from "./AdminHubAsides";

const IDS = ["p1", "p2", "p3", "p4", "p5", "p6", "p7", "p8"];

function avatarCount(container: HTMLElement): number {
  return container.querySelectorAll('[data-slot="user-avatar"]').length;
}

describe("HubTeamAside", () => {
  it("uma pessoa: um avatar e nenhum selo de convites", () => {
    const { container } = render(
      <HubTeamAside personIds={["p1"]} pendingInvites={0} />,
    );

    expect(avatarCount(container)).toBe(1);
    expect(screen.queryByText(/pendente/)).not.toBeInTheDocument();
  });

  it("até 6 avatares: com mais pessoas que isso a pilha mostra só 6", () => {
    const { container } = render(
      <HubTeamAside personIds={IDS} pendingInvites={0} />,
    );

    expect(avatarCount(container)).toBe(6);
  });

  it("o selo de convites aparece só com pelo menos um, no singular e no plural", () => {
    const { rerender } = render(
      <HubTeamAside personIds={["p1"]} pendingInvites={0} />,
    );
    expect(screen.queryByText(/pendente/)).not.toBeInTheDocument();

    rerender(<HubTeamAside personIds={["p1"]} pendingInvites={1} />);
    expect(screen.getByText("1 convite pendente")).toBeInTheDocument();

    rerender(<HubTeamAside personIds={["p1"]} pendingInvites={2} />);
    expect(screen.getByText("2 convites pendentes")).toBeInTheDocument();
  });

  it("convites sem avatares ainda mostram o selo", () => {
    const { container } = render(
      <HubTeamAside personIds={[]} pendingInvites={3} />,
    );

    expect(avatarCount(container)).toBe(0);
    expect(screen.getByText("3 convites pendentes")).toBeInTheDocument();
  });

  it("sem pessoas e sem convites não desenha nada", () => {
    const { container } = render(
      <HubTeamAside personIds={[]} pendingInvites={0} />,
    );

    expect(container).toBeEmptyDOMElement();
  });

  it("é decorativo: as imagens não entram na árvore de acessibilidade", () => {
    render(<HubTeamAside personIds={["p1", "p2"]} pendingInvites={0} />);

    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });
});

describe("HubSectorDots", () => {
  it("uma bolinha por setor ativo, inclusive de cor repetida", () => {
    const colors: SectorColor[] = ["lilac", "peach", "peach", "green"];
    const { container } = render(<HubSectorDots colors={colors} />);

    expect(
      container.querySelectorAll('[data-slot="hub-sector-dot"]'),
    ).toHaveLength(4);
  });

  it("é decorativo: fica escondido da árvore de acessibilidade", () => {
    const { container } = render(<HubSectorDots colors={["sky"]} />);

    expect(container.firstElementChild).toHaveAttribute("aria-hidden", "true");
  });

  it("sem setores ativos não desenha nada", () => {
    const { container } = render(<HubSectorDots colors={[]} />);

    expect(container).toBeEmptyDOMElement();
  });
});
