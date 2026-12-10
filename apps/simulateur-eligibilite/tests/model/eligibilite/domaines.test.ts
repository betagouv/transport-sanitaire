import { describe, expect, it } from "vitest";
import { franchissements } from "../../inspection-des-sources";

const METIER = "core/models/eligibilite";
const ECRAN = "front/models/eligibilite";
const P1 = `${METIER}/questions/p1`;
const P2 = `${METIER}/questions/p2`;
const R2 = [`${METIER}/r2`, `${ECRAN}/r2`];
const P3 = `${METIER}/questions/p3`;
const R3 = [`${METIER}/r3`, `${ECRAN}/r3`];
const FAITS = `${METIER}/faits`;
const EVALUATION_DES_FAITS = `${FAITS}/preconisation.service.ts`;
const RUBRIQUES = R3.map((dossier) => `${dossier}/rubriques`);
const CERFA_DE_R3 = ["s3141", "s3138g", "s3139h"].map((cerfa) => ({
  valeurs: `${METIER}/r3/${cerfa}`,
  endroits: `${ECRAN}/r3/${cerfa}`,
}));
const TOUS_LES_CERFA_DE_R3 = CERFA_DE_R3.flatMap((cerfa) => [
  cerfa.valeurs,
  cerfa.endroits,
]);
const CAS_DE_R2 = ["acceptee", "refusee", "orientee"].map((cas) => [
  `${METIER}/r2/${cas}`,
  `${ECRAN}/r2/layouts/${cas}`,
]);
const DOSSIERS_DES_CAS = CAS_DE_R2.flat();
const BLOCS_DE_R2 = [`${METIER}/r2/textes`, `${ECRAN}/r2/components`];
const RACINE_DE_R2 = [`${METIER}/r2/r2.service`, `${METIER}/r2/r2.types`];

const dans =
  (...chemins: string[]) =>
  (cible: string) =>
    chemins.some(
      (chemin) =>
        cible.replace(/\.tsx?$/, "") === chemin ||
        cible.startsWith(`${chemin}/`),
    );

describe("les domaines du modèle de l'éditeur", () => {
  it("une partie ne lit pas celles qui la suivent", () => {
    expect(
      [
        ...franchissements([P1], dans(P2, ...R2, P3, ...R3)),
        ...franchissements([P2], dans(...R2, P3, ...R3)),
        ...franchissements(R2, dans(P3, ...R3)),
        ...franchissements([P3], dans(...R3)),
      ],
      "P1 établit le mode avant P2, P2 l'éligibilité avant R2, et R2 l'issue " +
        "que P3 complète avant R3. Une partie " +
        "qui lit la suivante dépend d'une question qu'on ne lui a pas encore " +
        "posée. Une donnée de l'éditeur qu'elles partagent va dans " +
        "le catalogue de son étape ; une lecture de réponse s'écrit dans chacune.",
    ).toEqual([]);
  });

  it("un fait ne lit aucune partie", () => {
    expect(
      franchissements([FAITS], dans(P1, P2, ...R2, P3, ...R3)).filter(
        (lien) => !lien.startsWith(`${EVALUATION_DES_FAITS} →`),
      ),
      "Les gardes des parties lisent les faits. Un fait qui lirait une " +
        "partie la ferait dépendre de ses propres gardes. Il ne lit que le " +
        "socle, les déclarations et les concepts : une page ne garde que ses " +
        "questions et ses gardes.",
    ).toEqual([]);
  });

  it("les cas de R2 ne s'importent pas entre eux", () => {
    const croisements = CAS_DE_R2.flatMap((cas) =>
      franchissements(
        cas,
        (cible) => dans(...DOSSIERS_DES_CAS)(cible) && !dans(...cas)(cible),
      ),
    );
    expect(
      croisements,
      "Les cas acceptée, refusée et orientée lisent chacun leurs textes " +
        "dans le catalogue. Ce qu'ils partagent (la page de la fiche, le " +
        "texte enrichi, les précisions) est un texte de `r2/textes/` au métier, " +
        "ou un composant de `r2/components/` à l'écran.",
    ).toEqual([]);
  });

  it("rien sous la racine de R2 ne la lit", () => {
    expect(
      franchissements(
        [
          `${METIER}/r2/textes`,
          ...DOSSIERS_DES_CAS.filter((dossier) => dossier.startsWith(METIER)),
        ],
        dans(...RACINE_DE_R2),
      ),
      "`r2.service.ts` choisit le cas et assemble ses textes : un texte ou un " +
        "cas du métier qui l'importerait en dépendrait en retour. Ce qu'ils " +
        "partagent est un texte de `r2/textes/`.",
    ).toEqual([]);
  });

  it("un bloc de R2 ne lit aucun cas", () => {
    expect(
      franchissements(BLOCS_DE_R2, dans(...DOSSIERS_DES_CAS)),
      "Un bloc se lit sur la trace, sans savoir quel cas l'affiche : " +
        "`r2.service.ts` choisit le cas au métier, `r2.tsx` lui donne sa page, le cas " +
        "assemble ses blocs et ses composants.",
    ).toEqual([]);
  });

  it("les rubriques des cerfa ne lisent aucun cerfa", () => {
    expect(
      franchissements(RUBRIQUES, dans(...TOUS_LES_CERFA_DE_R3)),
      "Une rubrique se lit sur les réponses et les cibles, sans savoir quel " +
        "cerfa la reçoit : chaque cerfa assemble celles qu'il porte. Faire " +
        "évoluer ou retirer un cerfa ne touche pas les autres.",
    ).toEqual([]);
  });

  it("les cerfa de R3 ne s'importent pas entre eux", () => {
    const croisements = CERFA_DE_R3.flatMap(({ valeurs, endroits }) =>
      franchissements(
        [`${valeurs}.ts`, endroits],
        (cible) =>
          dans(...TOUS_LES_CERFA_DE_R3)(cible) &&
          !dans(valeurs, endroits)(cible),
      ),
    );
    expect(
      croisements,
      "Ce que deux cerfa partagent est une rubrique, dans `r3/rubriques/` : " +
        "ses valeurs au métier, ses endroits à l'écran.",
    ).toEqual([]);
  });
});
