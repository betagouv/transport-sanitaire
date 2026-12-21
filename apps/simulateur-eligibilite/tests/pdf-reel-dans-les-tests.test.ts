import { describe, expect, it } from "vitest";
import { sources, texteDe } from "./inspection-des-sources";

const LE_VRAI_PDF =
  /generer-le-cerfa|PdfLibCerfaAdapter|casDUsageDuCerfa\b|PaperPdfAdapter/;

const PORTENT_SUR_LE_PDF = [
  "tests/model/eligibilite/p3/compteur-de-l-urgence.test.tsx",
  "tests/model/eligibilite/p3/identite-du-beneficiaire-confidentialite.test.tsx",
  "tests/model/eligibilite/p3/identite-du-beneficiaire-navigation.test.tsx",
  "tests/model/eligibilite/p3/identite-du-beneficiaire.ts",
  "tests/model/eligibilite/p3/relecture-du-texte-bariatrique.test.tsx",
  "tests/model/eligibilite/p3/relecture-du-texte-medical.test.tsx",
  "tests/model/eligibilite/r3/cellule-medicale.test.ts",
  "tests/model/eligibilite/r3/identite-reportee.test.ts",
  "tests/model/eligibilite/r3/consigne-du-mineur.test.ts",
  "tests/model/eligibilite/r3/precision-de-l-urgence.test.ts",
  "tests/model/eligibilite/r3/reponses-du-cerfa.ts",
  "tests/model/eligibilite/r3/taille-des-champs.test.ts",
  "tests/socle/simulateur/pdf-de-la-feuille.test.ts",
  "tests/socle/simulateur/telechargement-du-cerfa.test.tsx",
];

describe("le PDF réel dans les tests", () => {
  it("ne se demande que dans les tests qui portent sur le PDF, un import interrompu laissant un module à moitié chargé au worker", () => {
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
