"use client";

import { useState } from "react";

/** What had focus when a dialog opened. A menu item is gone by the time it closes, so its menu's button counts. */
function currentOpener(): HTMLElement | null {
  const active = document.activeElement;
  if (!(active instanceof HTMLElement) || active === document.body) return null;
  const menuButton = active.closest("[role=menu]")?.getAttribute("aria-labelledby");
  return menuButton ? document.getElementById(menuButton) : active;
}

/**
 * Handles `onCloseAutoFocus` for dialogs opened from state, which Radix can't return focus from.
 * Goes to the page itself if the opener is gone, as after deleting the row it was in.
 */
export function useReturnFocus(open: boolean) {
  const [wasOpen, setWasOpen] = useState(open);
  const [opener, setOpener] = useState<HTMLElement | null>(null);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setOpener(currentOpener());
  }

  return (event: Event) => {
    if (!opener) return;
    event.preventDefault();
    // Already somewhere else, such as a menu opened while the dialog was closing.
    if (document.activeElement && document.activeElement !== document.body) return;
    const target = opener.isConnected ? opener : document.querySelector("main");
    target?.focus({ preventScroll: true });
  };
}
