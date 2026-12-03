// Un test d'écran qui ne porte pas sur le PDF ne charge jamais `pdf-lib`. Le
// vrai PDF du cerfa (`PdfLibCerfaAdapter`) et celui de la feuille
// (`PaperPdfAdapter`) se chargent par `import()` : un test
// qui s'arrête avant la fin de ce chargement laisse un module à moitié chargé
// aux fichiers suivants du même worker (`isolate: false`), et la CI échoue au
// hasard (`EnvironmentTeardownError`). Les aides qui montent l'écran donnent
// donc un PDF factice (`socle/cerfa/pdf-factice.ts`, `socle/simulateur/pdf-factice-de-la-feuille.ts`) ; le vrai se demande, et
// seuls les fichiers ci-dessous le demandent.

import { describe, expect, it } from "vitest";
import { sources, texteDe } from "./inspection-des-sources";

// Ce qui donne le vrai PDF : son aide, son adaptateur.
const LE_VRAI_PDF =
  /generer-le-cerfa|PdfLibCerfaAdapter|casDUsageDuCerfa\b|PaperPdfAdapter/;

// Les fichiers qui portent sur le PDF produit, hors `tests/socle/cerfa/`. Un
// ajout ici se justifie : le test attend son PDF jusqu'au bout.
const PORTENT_SUR_LE_PDF = [
  "tests/model/eligibilite/p3/compteur-de-l-urgence.test.tsx",
  "tests/model/eligibilite/p3/relecture-du-texte-medical.test.tsx",
  "tests/model/eligibilite/r3/cellule-medicale.test.ts",
  "tests/model/eligibilite/r3/consigne-du-mineur.test.ts",
  "tests/model/eligibilite/r3/precision-de-l-urgence.test.ts",
  "tests/model/eligibilite/r3/reponses-du-cerfa.ts",
  "tests/model/eligibilite/r3/taille-des-champs.test.ts",
  "tests/socle/simulateur/pdf-de-la-feuille.test.ts",
  "tests/socle/simulateur/telechargement-du-cerfa.test.tsx",
];

describe("le PDF réel dans les tests", () => {
  it("ne se demande que dans les tests qui portent sur le PDF", () => {
    const fautifs = sources("tests")
      .filter((fichier) => !fichier.startsWith("tests/socle/cerfa/"))
      .filter((fichier) => fichier !== "tests/pdf-reel-dans-les-tests.test.ts")
      .filter((fichier) => !PORTENT_SUR_LE_PDF.includes(fichier))
      .filter((fichier) => LE_VRAI_PDF.test(texteDe(fichier)));
    expect(
      fautifs,
      "Ces fichiers demandent le vrai PDF du cerfa sans porter sur lui. Une " +
        "aide qui monte l'écran prend le PDF factice (`casDUsageDuCerfaFactice`) " +
        ": seul un test du PDF demande le vrai, et l'attend jusqu'au bout.",
    ).toEqual([]);
  });
});
