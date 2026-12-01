// Le cas d'usage du PDF de la feuille, sur un faux PDF : il mesure la feuille,
// la photographie, la coupe en pages comme l'impression, et les fait assembler.
// Le navigateur de test ne met pas en page : la feuille y mesure zéro, sauf ici
// où la mesure est donnée, et son canevas est un faux.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { sheetUseCases } from "../../../front/socle/simulateur";
import type { SheetPdf } from "../../../front/socle/simulateur/sheet/sheet-pdf.port";
import type { PageImage } from "../../../front/socle/simulateur/sheet/sheet-pdf.types";

describe("la préparation du PDF de la feuille", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    document.body.replaceChildren();
  });

  it("échoue sans rien photographier quand la feuille ne se mesure pas", async () => {
    const { pdf, appels } = unPdfEspion();

    await expect(
      sheetUseCases(pdf).makeTheSheetPdf.execute(uneFeuille()),
    ).rejects.toThrow("La feuille ne se mesure pas.");

    expect(appels).toEqual([]);
  });

  describe("sur une feuille de 200 mm", () => {
    beforeEach(() => {
      mesurerLaFeuilleA(200);
      dessinerSansNavigateur();
    });

    it("photographie la copie en papier, puis assemble une page", async () => {
      const { pdf, appels, pages } = unPdfEspion();

      const resultat = await sheetUseCases(pdf).makeTheSheetPdf.execute(
        uneFeuille(),
      );

      expect(appels).toEqual(["photograph", "assemble"]);
      expect(pages).toHaveLength(1);
      expect(pages[0]?.height).toBeCloseTo(200, 0);
      expect(resultat.type).toBe("application/pdf");
    });
  });
});

// ---- implémentation ----

// Un PDF qui note ses appels et garde les pages qu'on lui donne à assembler.
function unPdfEspion() {
  const appels: string[] = [];
  const pages: PageImage[] = [];
  const pdf: SheetPdf = {
    async photograph() {
      appels.push("photograph");
      const photo = document.createElement("canvas");
      photo.width = 570;
      photo.height = 600;
      return photo;
    },
    async assemble(images) {
      appels.push("assemble");
      pages.push(...images);
      return new Blob(["%PDF"], { type: "application/pdf" });
    },
  };
  return { pdf, appels, pages };
}

function uneFeuille() {
  const feuille = document.createElement("article");
  document.body.append(feuille);
  return feuille;
}

const PIXELS_PAR_MM = 96 / 25.4;

// Toute copie en papier mesure `hauteur` mm.
function mesurerLaFeuilleA(hauteur: number) {
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue({
    top: 0,
    height: hauteur * PIXELS_PAR_MM,
  } as DOMRect);
}

// Le navigateur de test ne dessine ni n'encode : un contexte qui ne fait rien,
// et un JPEG d'un octet.
function dessinerSansNavigateur() {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    fillRect: () => undefined,
    drawImage: () => undefined,
  } as unknown as CanvasRenderingContext2D);
  vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation((rappel) =>
    rappel(new Blob([new Uint8Array([1])])),
  );
}
