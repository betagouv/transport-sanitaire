// La photo d'un élément de la page, dessinée par le navigateur lui-même, avec
// les CSS de la page, ses polices et ses images. C'est la seule pièce qui
// importe modern-screenshot, chargée à la demande : le remplacer ne touche que
// elle.

import { domToCanvas } from "modern-screenshot";

export class PhotographAPageService {
  // Trois pixels d'image par pixel CSS : près de 290 points par pouce, de quoi
  // garder le texte net à l'impression du PDF.
  static readonly #SCALE = 3;

  /** L'élément en image, à trois pixels d'image par pixel CSS, sur du blanc. */
  static async photograph(element: HTMLElement): Promise<HTMLCanvasElement> {
    return domToCanvas(element, {
      scale: PhotographAPageService.#SCALE,
      backgroundColor: "#fff",
      onCloneEachNode: PhotographAPageService.#marginsPassingThrough(),
    });
  }

  // modern-screenshot fige la hauteur de chaque élément qu'il copie. Une marge
  // basse qui traversait son parent, fusionnée avec la sienne, reste alors
  // dedans, et tout ce qui suit remonte d'autant : la photo ne tombe plus sur
  // les coupes mesurées. Les marges des cartes décalaient ainsi la seconde page
  // de 5 mm. Sans hauteur, ces parents laissent de nouveau passer la marge. Les
  // copies arrivent des feuilles vers la racine : un parent qui laisse passer la
  // marge la transmet au sien.
  static #marginsPassingThrough(): (copy: Node) => void {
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

  // Un bloc sans bordure ni marge intérieure en bas, qui ne contient pas ses
  // marges : la marge basse de son dernier enfant le traverse.
  static #letsThrough(style: CSSStyleDeclaration): boolean {
    return (
      ["", "block", "list-item"].includes(style.display) &&
      ["", "visible"].includes(style.overflowY) &&
      !(parseFloat(style.paddingBottom) > 0) &&
      !(parseFloat(style.borderBottomWidth) > 0)
    );
  }
}
