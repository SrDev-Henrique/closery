import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ItemListSkeleton } from "./ItemListSkeleton";

describe("ItemListSkeleton", () => {
  it("mostra 5 linhas por padrão e avisa que está ocupado", () => {
    render(<ItemListSkeleton />);

    expect(screen.getByRole("list", { name: "Carregando" })).toHaveAttribute(
      "aria-busy",
      "true",
    );
    expect(screen.getAllByRole("listitem")).toHaveLength(5);
  });

  it("respeita a quantidade pedida, aceita zero e não tem controle nenhum", () => {
    const { unmount } = render(<ItemListSkeleton rows={2} />);
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    unmount();

    render(<ItemListSkeleton rows={0} />);
    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
  });
});
