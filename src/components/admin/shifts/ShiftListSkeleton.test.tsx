import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ShiftListSkeleton } from "./ShiftListSkeleton";

describe("ShiftListSkeleton", () => {
  it("mostra 4 linhas por padrão e avisa que está ocupado", () => {
    render(<ShiftListSkeleton />);

    expect(screen.getByRole("list", { name: "Carregando" })).toHaveAttribute(
      "aria-busy",
      "true",
    );
    expect(screen.getAllByRole("listitem")).toHaveLength(4);
  });

  it("respeita a quantidade pedida, aceita zero e não tem controle nenhum", () => {
    const { unmount } = render(<ShiftListSkeleton rows={2} />);
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    unmount();

    render(<ShiftListSkeleton rows={0} />);
    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
  });
});
