export type Theme = "light" | "dark";

export type HostOptions = {
  parent?: Window;
  delaiMs?: number;
};

export class HostThemeService {
  static follow(
    apply: (theme: Theme) => void,
    {
      parent = window.parent,
      delaiMs = HostThemeService.#DELAI_MS,
    }: HostOptions = {},
  ): void {
    if (parent === window) {
      apply("light");
      return;
    }
    let repondu = false;
    window.addEventListener("message", (e) => {
      const theme =
        e.source === parent ? HostThemeService.#lireTheme(e.data) : null;
      if (!theme) return;
      repondu = true;
      apply(theme);
    });
    parent.postMessage({ type: HostThemeService.#DEMANDE }, "*");
    setTimeout(() => {
      if (!repondu) apply("light");
    }, delaiMs);
  }

  static readonly #DEMANDE = "theme-simulateur:demande";
  static readonly #CHOIX = "theme-simulateur:choix";

  static readonly #DELAI_MS = 1000;

  static #lireTheme(data: unknown): Theme | null {
    if (typeof data !== "object" || data === null) return null;
    const message = data as { type?: unknown; theme?: unknown };
    if (message.type !== HostThemeService.#CHOIX) return null;
    return message.theme === "dark" || message.theme === "light"
      ? message.theme
      : null;
  }
}
