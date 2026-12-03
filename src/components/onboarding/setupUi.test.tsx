import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Pencil } from "lucide-react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import { pluralize } from "@/lib/plural";

import { snapshotOf } from "../../../test/onboardingWorld";
import { RowIconButton, SectorTabs, SetupEmpty } from "./setupUi";

// O tooltip abre com o ponteiro entrando no gatilho (o Base UI escuta estes eventos).
function hover(element: HTMLElement) {
  fireEvent.pointerEnter(element, { pointerType: "mouse" });
  fireEvent.mouseEnter(element);
  fireEvent.pointerMove(element, { pointerType: "mouse" });
  fireEvent.mouseMove(element);
}

describe("RowIconButton", () => {
  it("só com ícone: o nome acessível vem do rótulo, o ícone é decorativo e o tooltip repete o texto", async () => {
    render(
      <TooltipProvider>
        <RowIconButton label="Editar Doca" icon={Pencil} onClick={vi.fn()} />
      </TooltipProvider>,
    );

    const button = screen.getByRole("button", { name: "Editar Doca" });
    expect(button.querySelector("svg")).toHaveAttribute("aria-hidden", "true");

    hover(button);
    expect(await screen.findByText("Editar Doca")).toBeInTheDocument();
  });

  it("clicar chama a ação; desativado, não", async () => {
    const onClick = vi.fn();
    const { rerender } = render(
      <TooltipProvider>
        <RowIconButton label="Editar Doca" icon={Pencil} onClick={onClick} />
      </TooltipProvider>,
    );

    await userEvent.click(screen.getByRole("button", { name: "Editar Doca" }));
    expect(onClick).toHaveBeenCalledTimes(1);

    rerender(
      <TooltipProvider>
        <RowIconButton
          label="Editar Doca"
          icon={Pencil}
          onClick={onClick}
          disabled
        />
      </TooltipProvider>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Editar Doca" }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

describe("SetupEmpty", () => {
  it("mostra o texto e, quando há, a ação", () => {
    render(
      <SetupEmpty action={<button type="button">Copiar</button>}>
        Nada por aqui.
      </SetupEmpty>,
    );

    expect(screen.getByText("Nada por aqui.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Copiar" })).toBeInTheDocument();
  });
});

const SECTORS = snapshotOf({
  sectors: [
    { id: "s1", name: "Doca" },
    { id: "s2", name: "Pátio" },
    { id: "s3", name: "Norte" },
  ],
}).sectors;

function Tabs({ counts = [0, 2, 1] }: { counts?: number[] }) {
  const [selected, setSelected] = useState("s1");
  return (
    <SectorTabs
      sectors={SECTORS}
      selectedId={selected}
      onSelect={setSelected}
      countOf={(sector) => counts[SECTORS.indexOf(sector)] ?? 0}
      countLabel={(count) => pluralize(count, "turno", "turnos")}
      label="Setores"
    >
      <p>Painel de {selected}</p>
    </SectorTabs>
  );
}

const tab = (name: RegExp) => screen.getByRole("tab", { name });

describe("SectorTabs", () => {
  it("abas de verdade: uma por setor, a marcada ligada ao painel", () => {
    render(<Tabs />);

    const tablist = screen.getByRole("tablist", { name: "Setores" });
    expect(within(tablist).getAllByRole("tab")).toHaveLength(3);
    expect(tab(/Doca/)).toHaveAttribute("aria-selected", "true");
    expect(tab(/Pátio/)).toHaveAttribute("aria-selected", "false");
    const panel = screen.getByRole("tabpanel");
    expect(panel).toHaveAttribute("aria-labelledby", tab(/Doca/).id);
    expect(tab(/Doca/)).toHaveAttribute("aria-controls", panel.id);
  });

  it("o contador de cada aba também vai em texto para o leitor de tela", () => {
    render(<Tabs counts={[0, 2, 1]} />);

    expect(tab(/Doca/)).toHaveAccessibleName(/0 turnos/);
    expect(tab(/Pátio/)).toHaveAccessibleName(/2 turnos/);
    expect(tab(/Norte/)).toHaveAccessibleName(/1 turno/);
  });

  it("só a aba marcada entra no Tab (roving tabindex)", () => {
    render(<Tabs />);

    expect(tab(/Doca/)).toHaveAttribute("tabindex", "0");
    expect(tab(/Pátio/)).toHaveAttribute("tabindex", "-1");
    expect(tab(/Norte/)).toHaveAttribute("tabindex", "-1");
  });

  it("clicar numa aba a marca e troca o painel", async () => {
    render(<Tabs />);

    await userEvent.click(tab(/Norte/));

    expect(tab(/Norte/)).toHaveAttribute("aria-selected", "true");
    expect(tab(/Doca/)).toHaveAttribute("aria-selected", "false");
    expect(screen.getByText("Painel de s3")).toBeInTheDocument();
  });

  it("as setas movem a seleção e o foco juntos, dando a volta nas pontas", async () => {
    render(<Tabs />);
    tab(/Doca/).focus();

    await userEvent.keyboard("{ArrowRight}");
    expect(tab(/Pátio/)).toHaveFocus();
    expect(tab(/Pátio/)).toHaveAttribute("aria-selected", "true");

    await userEvent.keyboard("{ArrowLeft}{ArrowLeft}");
    expect(tab(/Norte/)).toHaveFocus();
    expect(tab(/Norte/)).toHaveAttribute("aria-selected", "true");

    await userEvent.keyboard("{ArrowRight}");
    expect(tab(/Doca/)).toHaveFocus();
  });

  it("Home e End vão à primeira e à última aba", async () => {
    render(<Tabs />);
    tab(/Doca/).focus();

    await userEvent.keyboard("{End}");
    expect(tab(/Norte/)).toHaveFocus();
    expect(tab(/Norte/)).toHaveAttribute("aria-selected", "true");

    await userEvent.keyboard("{Home}");
    expect(tab(/Doca/)).toHaveFocus();
    expect(tab(/Doca/)).toHaveAttribute("aria-selected", "true");
  });

  it("uma tecla qualquer não mexe na seleção", async () => {
    render(<Tabs />);
    tab(/Doca/).focus();

    await userEvent.keyboard("a");

    expect(tab(/Doca/)).toHaveAttribute("aria-selected", "true");
  });
});
