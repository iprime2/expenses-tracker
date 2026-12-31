/**
 * A ref for something inside a sheet. It tells the sheet, as --visible-bottom and --visible-height, which part
 * of the screen the phone's keyboard leaves free. An iPhone doesn't shrink the page for its keyboard, and may
 * push the page up.
 */
export function followVisibleArea(node: HTMLElement | null) {
  const sheet = node?.closest<HTMLElement>("[data-slot=drawer-content]");
  const area = window.visualViewport;
  if (!sheet || !area) return;

  const update = () => {
    // Pinched in to look closer: the sheet stays where it is.
    if (area.scale > 1.01) return;
    sheet.style.setProperty("--visible-bottom", `${area.offsetTop + area.height}px`);
    sheet.style.setProperty("--visible-height", `${area.height}px`);
  };
  update();
  area.addEventListener("resize", update);
  area.addEventListener("scroll", update);
  return () => {
    area.removeEventListener("resize", update);
    area.removeEventListener("scroll", update);
  };
}

/** A ref in place of autoFocus, which makes an iPhone scroll to where the sheet starts sliding in from. */
export function focusOnMount(field: HTMLElement | null) {
  field?.focus({ preventScroll: true });
}
