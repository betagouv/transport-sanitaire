import { domToCanvas } from "modern-screenshot";

export class PhotographAPageService {
  static readonly #SCALE = 3;

  static async photograph(element: HTMLElement): Promise<HTMLCanvasElement> {
    return domToCanvas(element, {
      scale: PhotographAPageService.#SCALE,
      backgroundColor: "#fff",
      onCloneEachNode: PhotographAPageService.#marginsPassingThrough(),
    });
  }

  static #marginsPassingThrough() {
    const passing = new WeakSet<Node>();
    return (copy: Node) => {
      if (!(copy instanceof HTMLElement)) return;
      const last = copy.lastElementChild;
      if (
        !(last instanceof HTMLElement) ||
        !PhotographAPageService.#letsThrough(copy.style)
      )
        return;
      if (!passing.has(last) && !(parseFloat(last.style.marginBottom) > 0))
        return;
      copy.style.removeProperty("height");
      copy.style.removeProperty("block-size");
      passing.add(copy);
    };
  }

  static #letsThrough(style: CSSStyleDeclaration): boolean {
    return (
      ["", "block", "list-item"].includes(style.display) &&
      ["", "visible"].includes(style.overflowY) &&
      !(parseFloat(style.paddingBottom) > 0) &&
      !(parseFloat(style.borderBottomWidth) > 0)
    );
  }
}
