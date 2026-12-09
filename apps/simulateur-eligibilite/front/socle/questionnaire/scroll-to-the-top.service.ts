export type HostOptions = {
  parent?: Window;
};

export class ScrollToTheTopService {
  static scroll(
    document: Document,
    { parent = window.parent }: HostOptions = {},
  ): void {
    document.documentElement.scrollIntoView({
      block: "start",
      behavior: "instant",
    });
    if (parent !== window) {
      parent.postMessage({ type: ScrollToTheTopService.#DEMANDE }, "*");
    }
  }

  static readonly #DEMANDE = "defilement-simulateur:haut";
}
