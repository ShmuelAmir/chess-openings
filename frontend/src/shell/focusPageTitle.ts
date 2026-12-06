/**
 * Moves focus to the page's title (an element in the main pane carrying
 * `data-page-title`), or to the main pane itself when the page has none.
 */
export function focusPageTitle(): void {
  const main = document.querySelector<HTMLElement>("main");
  const title = main?.querySelector<HTMLElement>("[data-page-title]");
  const target = title ?? main;
  if (!target) return;
  if (!target.hasAttribute("tabindex")) target.tabIndex = -1;
  target.focus();
}
