export interface OffcanvasInstance {
  show(): void;
  hide(): void;
  dispose(): void;
}

interface BootstrapWindow {
  bootstrap?: { Offcanvas: { getOrCreateInstance(element: Element): OffcanvasInstance } };
}

/** Bootstrap يُحمَّل كسكربت عام من BasaltShellService. */
export function offcanvas(element: Element | null | undefined): OffcanvasInstance | null {
  const { bootstrap } = window as BootstrapWindow;
  return element && bootstrap ? bootstrap.Offcanvas.getOrCreateInstance(element) : null;
}
