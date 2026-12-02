import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { REQUEST_STATUS_ORDER } from "@/features/requests/status";
import { StatusCircle } from "./StatusCircle";
import { REQUEST_STATUS_STYLE } from "./statusStyle";

describe("StatusCircle", () => {
  it.each([
    ...REQUEST_STATUS_ORDER,
  ])("%s: círculo de 24 com a cor e o ícone do status", (status) => {
    const { container } = render(<StatusCircle status={status} />);

    const circle = container.firstElementChild;
    expect(circle?.tagName).toBe("SPAN");
    expect(circle).toHaveClass(
      "flex",
      "size-6",
      "items-center",
      "justify-center",
      "rounded-full",
    );
    for (const token of REQUEST_STATUS_STYLE[status].badgeClass.split(" ")) {
      expect(circle).toHaveClass(token);
    }
    const { icon: Icon } = REQUEST_STATUS_STYLE[status];
    const expected = render(<Icon className="size-3.5" aria-hidden="true" />)
      .container.innerHTML;
    expect(circle?.innerHTML).toBe(expected);
  });

  it("o neutro da Solicitada é bg-accent (o de hoje)", () => {
    const { container } = render(<StatusCircle status="requested" />);

    expect(container.firstElementChild).toHaveClass("bg-accent");
  });

  it("é decorativo: o ícone é aria-hidden e o círculo não tem texto nem papel", () => {
    const { container } = render(<StatusCircle status="delivered" />);

    const circle = container.firstElementChild;
    expect(circle?.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(circle?.textContent).toBe("");
    expect(circle?.getAttribute("role")).toBeNull();
  });

  it("cada status tem um ícone próprio (nunca só a cor)", () => {
    const icons = REQUEST_STATUS_ORDER.map(
      (status) =>
        render(<StatusCircle status={status} />).container.querySelector("svg")
          ?.outerHTML,
    );

    expect(new Set(icons).size).toBe(REQUEST_STATUS_ORDER.length);
  });

  it("className soma à base sem tirar o tamanho nem a cor", () => {
    const { container } = render(
      <StatusCircle status="in_transit" className="mt-0.5 shrink-0" />,
    );

    expect(container.firstElementChild).toHaveClass(
      "mt-0.5",
      "shrink-0",
      "size-6",
      "rounded-full",
      "bg-info",
    );
  });

  it("sem className não escreve a palavra undefined", () => {
    const { container } = render(<StatusCircle status="cancelled" />);

    expect(container.firstElementChild?.className).not.toContain("undefined");
  });
});
