import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { SectorChoice } from "@/features/admin/sectors";
import type { Role } from "@/lib/roles";
import { MotionTree } from "../../../../test/motion";
import { pickOption } from "../../../../test/pickOption";
import { RoleSectorFields } from "./RoleSectorFields";

const SECTORS: readonly SectorChoice[] = [
  { id: "s1", name: "Doca", color: "lilac" },
  { id: "s2", name: "Pátio", color: "sky" },
];

function renderFields(
  props: Partial<Parameters<typeof RoleSectorFields>[0]> = {},
  role: Role = "operator",
) {
  const handlers = { onRoleChange: vi.fn(), onSectorChange: vi.fn() };
  const view = render(
    <MotionTree>
      <RoleSectorFields
        role={role}
        sectors={SECTORS}
        sectorId="s1"
        {...handlers}
        {...props}
      />
    </MotionTree>,
  );
  return { ...handlers, ...view };
}

describe("RoleSectorFields: o controle do setor", () => {
  it("por padrão o setor é o <select> nativo (as opções já estão na tela)", () => {
    renderFields();

    expect(screen.getByRole("combobox", { name: "Setor" })).toHaveValue("s1");
    expect(screen.getAllByRole("option")).toHaveLength(2);
  });

  it('com sectorPicker="popup" o setor é o Select do app: a lista só abre no clique e a escolha avisa com o id', async () => {
    const { onSectorChange } = renderFields({ sectorPicker: "popup" });

    const field = screen.getByRole("combobox", { name: "Setor" });
    expect(field).toHaveTextContent("Doca");
    expect(screen.queryByRole("option")).not.toBeInTheDocument();

    await pickOption(field, "Pátio");

    expect(onSectorChange).toHaveBeenCalledExactlyOnceWith("s2");
  });

  it("popup: o erro do setor liga ao campo", () => {
    renderFields({
      sectorPicker: "popup",
      sectorError: "Escolha o setor do operador.",
    });

    const field = screen.getByRole("combobox", { name: "Setor" });
    expect(field).toBeInvalid();
    expect(field).toHaveAccessibleDescription("Escolha o setor do operador.");
  });

  it("popup: bloqueado (disabled) não abre", async () => {
    renderFields({ sectorPicker: "popup", disabled: true });

    const field = screen.getByRole("combobox", { name: "Setor" });
    await userEvent.click(field);

    expect(field).toBeDisabled();
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("administrador não pede setor, com qualquer controle", () => {
    renderFields({ sectorPicker: "popup" }, "admin");

    expect(
      screen.queryByRole("combobox", { name: "Setor" }),
    ).not.toBeInTheDocument();
  });

  it("sem setor ativo, o operador vê o aviso em vez do campo", () => {
    renderFields({
      sectorPicker: "popup",
      sectors: [],
      sectorId: "",
      noSectorSlot: <p>Cadastre um setor antes.</p>,
    });

    expect(screen.getByText("Cadastre um setor antes.")).toBeInTheDocument();
    expect(
      screen.queryByRole("combobox", { name: "Setor" }),
    ).not.toBeInTheDocument();
  });
});
