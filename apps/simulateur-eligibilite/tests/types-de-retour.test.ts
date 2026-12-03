// Le type de retour des fonctions nommées, rendu exécutable (QUAL-021).
//
// Une fonction nommée : une déclaration `function`, une méthode, un accesseur,
// ou une fonction affectée à une `const`. Un callback passé en argument ne
// l'est pas : son contexte le type.

import ts from "typescript";
import { describe, expect, it } from "vitest";
import { astDe, sources } from "./inspection-des-sources";

const RACINES = ["front", "core", "server", "shared"];

// Une fabrique de questions rend la question même qu'elle déclare : son type
// porte chaque réponse possible, chaque cible et chaque fait du modèle, sur
// des milliers de caractères. L'écrire ne dirait rien de plus que le corps.
const FABRIQUES_DE_QUESTIONS: readonly string[] = [
  "core/models/eligibilite/questions/p3/questions/champs-du-lieu.factory.ts › categorie",
  "core/models/eligibilite/questions/p3/questions/champs-du-lieu.factory.ts › nature",
  "core/models/eligibilite/questions/p3/questions/champs-du-lieu.factory.ts › precision",
  "core/models/eligibilite/questions/p3/questions/champs-du-lieu.factory.ts › nom",
  "core/models/eligibilite/questions/p3/questions/champs-du-lieu.factory.ts › natureDUnAutreLieu",
  "core/models/eligibilite/questions/p3/questions/champs-du-lieu.factory.ts › service",
  "core/models/eligibilite/questions/p3/questions/champs-du-lieu.factory.ts › adresse",
  "core/models/eligibilite/questions/p3/questions/cotes-du-lieu.factory.ts › cotesDesStructures",
  "core/models/eligibilite/questions/p3/questions/cotes-du-lieu.factory.ts › coteDeLUsld",
  "core/models/eligibilite/questions/p3/questions/cotes-du-lieu.factory.ts › coteDeLEhpad",
  "core/models/eligibilite/questions/p3/questions/cotes-du-lieu.factory.ts › coteDe",
  "core/models/eligibilite/questions/p3/questions/lieu.factory.ts › deDepart",
  "core/models/eligibilite/questions/p3/questions/lieu.factory.ts › dArrivee",
  "core/models/eligibilite/questions/p3/questions/lieu.factory.ts › cotesDeLArrivee",
  "core/models/eligibilite/questions/p3/questions/lieu.factory.ts › champsDuLieu",
  "core/models/eligibilite/questions/p3/questions/lieu.factory.ts › nomEtService",
  "core/models/fake/questions/p1/questions/mignardise.question.ts › mignardise",
];

describe("une fonction nommée dit ce qu'elle rend", () => {
  const sansType = sources(...RACINES).flatMap(fonctionsSansTypeDeRetour);

  it("chaque fonction nommée déclare son type de retour", () => {
    expect(
      sansType
        .filter(({ nom }) => !FABRIQUES_DE_QUESTIONS.includes(nom))
        .map(({ nom, ligne }) => `${nom} (ligne ${ligne})`),
      "Une fonction nommée déclare son type de retour (QUAL-021) : le " +
        "lecteur sait ce qu'elle rend sans lire son corps, et une erreur se " +
        "signale dans la fonction, pas chez ses appelants. Un type trop long " +
        "pour se lire prend un nom. Un composant rend `ReactElement`. Seule " +
        "une fabrique de questions s'en passe, nommée dans " +
        "`FABRIQUES_DE_QUESTIONS`.",
    ).toEqual([]);
  });

  it("chaque exception sert encore", () => {
    const noms = sansType.map(({ nom }) => nom);
    expect(
      FABRIQUES_DE_QUESTIONS.filter((exception) => !noms.includes(exception)),
      "Cette fonction déclare son type de retour, ou n'existe plus : retire-la " +
        "de `FABRIQUES_DE_QUESTIONS`.",
    ).toEqual([]);
  });
});

// ---- implémentation ----

type SansType = { nom: string; ligne: number };

// Les fonctions nommées d'un fichier qui laissent TypeScript déduire leur
// retour : « fichier › nom », et leur ligne.
function fonctionsSansTypeDeRetour(fichier: string): SansType[] {
  const source = astDe(fichier);
  const trouvees: SansType[] = [];
  const visiter = (noeud: ts.Node): void => {
    const nom = nomSiSansType(noeud);
    if (nom !== undefined) {
      const { line } = source.getLineAndCharacterOfPosition(noeud.getStart());
      trouvees.push({ nom: `${fichier} › ${nom}`, ligne: line + 1 });
    }
    ts.forEachChild(noeud, visiter);
  };
  visiter(source);
  return trouvees;
}

/** Le nœud n'est pas une fonction nommée, ou elle déclare son retour. */
type Conforme = undefined;

function nomSiSansType(noeud: ts.Node): string | Conforme {
  if (estUneFonctionDeclaree(noeud))
    return noeud.body && !noeud.type ? noeud.name?.getText() : undefined;
  if (!ts.isVariableDeclaration(noeud) || noeud.type) return undefined;
  const { initializer } = noeud;
  if (!initializer || !estUneFonctionAffectee(initializer)) return undefined;
  return initializer.type ? undefined : noeud.name.getText();
}

function estUneFonctionDeclaree(
  noeud: ts.Node,
): noeud is
  | ts.FunctionDeclaration
  | ts.MethodDeclaration
  | ts.GetAccessorDeclaration {
  return (
    ts.isFunctionDeclaration(noeud) ||
    ts.isMethodDeclaration(noeud) ||
    ts.isGetAccessorDeclaration(noeud)
  );
}

function estUneFonctionAffectee(
  noeud: ts.Node,
): noeud is ts.ArrowFunction | ts.FunctionExpression {
  return ts.isArrowFunction(noeud) || ts.isFunctionExpression(noeud);
}
