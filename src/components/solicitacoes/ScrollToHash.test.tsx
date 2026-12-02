import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ScrollToHash } from "./ScrollToHash";

describe("ScrollToHash", () => {
  const scrollIntoView = vi.fn();

  beforeEach(() => {
    scrollIntoView.mockReset();
    Element.prototype.scrollIntoView = scrollIntoView;
    document.body.innerHTML = '<section id="comentarios"></section>';
  });

  afterEach(() => {
    cleanup();
    window.location.hash = "";
  });

  it("leva a tela ao alvo quando a URL pede a âncora", () => {
    window.location.hash = "#comentarios";
    render(<ScrollToHash id="comentarios" />);
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(scrollIntoView).toHaveBeenCalledWith({ block: "start" });
  });

  it("não rola sem a âncora na URL nem com outra âncora", () => {
    render(<ScrollToHash id="comentarios" />);
    cleanup();
    window.location.hash = "#outra";
    render(<ScrollToHash id="comentarios" />);
    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it("não quebra quando o alvo não existe", () => {
    document.body.innerHTML = "";
    window.location.hash = "#comentarios";
    expect(() => render(<ScrollToHash id="comentarios" />)).not.toThrow();
  });

  it("não desenha nada", () => {
    window.location.hash = "#comentarios";
    const { container } = render(<ScrollToHash id="comentarios" />);
    expect(container).toBeEmptyDOMElement();
  });
});
