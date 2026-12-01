import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import {
  Sidebar,
  SidebarContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  useSidebar,
} from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import {
  heightUnit,
  MIN_DESKTOP_UNIT,
  TOUCH_UNIT,
} from "../../../test/touchTargets";

describe("SidebarMenuButton — alvos de toque (ui-rules §1.4)", () => {
  it("o tamanho default tem h-9 no desktop e h-11 abaixo de md", () => {
    render(
      <TooltipProvider>
        <SidebarProvider>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton>Início</SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarProvider>
      </TooltipProvider>,
    );
    const className = screen.getByRole("button", { name: "Início" }).className;
    expect(heightUnit(className, "")).toBeGreaterThanOrEqual(MIN_DESKTOP_UNIT);
    expect(heightUnit(className, "max-md:")).toBe(TOUCH_UNIT);
  });
});

describe("Sidebar — visual novo (280px, sem borda)", () => {
  function renderDesktop() {
    return render(
      <TooltipProvider>
        <SidebarProvider>
          <Sidebar>
            <SidebarContent>conteúdo</SidebarContent>
          </Sidebar>
        </SidebarProvider>
      </TooltipProvider>,
    );
  }

  it("a largura da barra é 17.5rem (280px)", () => {
    const { container } = renderDesktop();
    const wrapper = container.querySelector<HTMLElement>(
      '[data-slot="sidebar-wrapper"]',
    );
    expect(wrapper?.style.getPropertyValue("--sidebar-width")).toBe("17.5rem");
  });

  it("no desktop a barra não tem borda lateral", () => {
    const { container } = renderDesktop();
    const panel = container.querySelector<HTMLElement>(
      '[data-slot="sidebar-container"]',
    );
    expect(panel).not.toBeNull();
    expect(panel?.className).not.toMatch(/(^|[\s:])border-[rl]($|\s)/);
  });

  it("o corpo da barra usa o token bg-sidebar", () => {
    const { container } = renderDesktop();
    const inner = container.querySelector<HTMLElement>(
      '[data-slot="sidebar-inner"]',
    );
    expect(inner?.className).toContain("bg-sidebar");
  });
});

describe("SidebarProvider — largura lida na hora (P125)", () => {
  const originalMatchMedia = window.matchMedia;
  let mobile = false;
  const listeners = new Set<() => void>();

  function stubViewport(initialMobile: boolean) {
    mobile = initialMobile;
    listeners.clear();
    window.matchMedia = (query: string): MediaQueryList =>
      ({
        get matches() {
          return mobile;
        },
        media: query,
        onchange: null,
        addEventListener: (_type: string, listener: () => void) =>
          listeners.add(listener),
        removeEventListener: (_type: string, listener: () => void) =>
          listeners.delete(listener),
        addListener: () => {},
        removeListener: () => {},
        dispatchEvent: () => false,
      }) as unknown as MediaQueryList;
  }

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
  });

  function State() {
    const { open, openMobile, toggleSidebar } = useSidebar();
    return (
      <button type="button" onClick={toggleSidebar}>
        {`open=${open} openMobile=${openMobile}`}
      </button>
    );
  }

  it("o toggleSidebar abre a gaveta no celular e recolhe a barra no desktop", () => {
    stubViewport(true);
    render(
      <SidebarProvider>
        <State />
      </SidebarProvider>,
    );
    const button = screen.getByRole("button");
    expect(button).toHaveTextContent("open=true openMobile=false");
    act(() => button.click());
    expect(button).toHaveTextContent("open=true openMobile=true");

    // A largura muda sem nenhum render no meio: o clique lê o valor na hora.
    mobile = false;
    act(() => button.click());
    expect(button).toHaveTextContent("open=false openMobile=true");
  });

  it("a troca de largura não troca nenhuma referência vinda do contexto", () => {
    stubViewport(false);
    const seen: Array<ReturnType<typeof useSidebar>> = [];
    function Probe() {
      seen.push(useSidebar());
      return null;
    }
    render(
      <SidebarProvider>
        <Probe />
      </SidebarProvider>,
    );
    const before = seen[seen.length - 1];
    expect(before.isMobile).toBe(false);
    act(() => {
      mobile = true;
      for (const listener of listeners) listener();
    });
    const after = seen[seen.length - 1];
    // o isMobile mudou (o consumidor re-renderizou) ...
    expect(after.isMobile).toBe(true);
    // ... mas tudo que vem do valor memoizado do contexto é a mesma referência
    expect(after.toggleSidebar).toBe(before.toggleSidebar);
    expect(after.setOpen).toBe(before.setOpen);
    expect(after.setOpenMobile).toBe(before.setOpenMobile);
    expect(after.state).toBe(before.state);
    expect(after.open).toBe(before.open);
    expect(after.openMobile).toBe(before.openMobile);
  });
});
