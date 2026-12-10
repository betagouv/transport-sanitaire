import type { Theme } from "./host-theme.service";

export class ApplyThemeService {
  static apply(
    theme: Theme,
    root: HTMLElement = document.documentElement,
  ): void {
    root.setAttribute("data-fr-scheme", theme);
    root.setAttribute("data-fr-theme", theme);
  }
}
