import type {
  Answered,
  Condition,
  Reading,
  Revisit,
} from "../../../../../socle/index.ts";
import { given } from "../../question.ts";
import type { Inconnu } from "../../question.types.ts";
import { RolesDesLieux } from "./roles-des-lieux.service.ts";
import type { Entrees, Lues, Orientation } from "./roles-des-lieux.types.ts";
import { SituationsDesLieux } from "./situations-des-lieux.service.ts";

type LuesJusquIci = { readonly [Nom in keyof Lues]?: Answered };

export class ConflitDeLieux {
  static readonly MESSAGE =
    "Les réponses indiquent des lieux incompatibles pour ce trajet. Revenez aux réponses précédentes pour préciser le déplacement à évaluer.";

  static incoherence(
    propre: keyof Lues,
    lues: LuesJusquIci,
  ): readonly [Condition, string, { revisit: Reading<readonly Revisit[]> }] {
    const reponses = reponsesDe(lues);
    const apparu = reponses.compute(
      (entrees) =>
        unConflitCertain(entrees) && !unConflitCertain(sans(entrees, propre)),
    );
    const revisit = reponses.compute((entrees) =>
      aRevoir(entrees, propre, lues),
    );
    return [apparu, ConflitDeLieux.MESSAGE, { revisit }];
  }

  static unSensQuiChangeLesLieux(lues: LuesJusquIci): Condition {
    return reponsesDe(lues).compute((reponses) => {
      const entrees = { ...SANS_REPONSES, ...reponses };
      if (orientationAcquise(entrees) !== undefined) return false;
      const enConflit = ORIENTATIONS.filter((orientation) =>
        RolesDesLieux.desRolesContradictoires(entrees, orientation),
      );
      return enConflit.length === 1;
    });
  }

  static optionCompatible(option: string, lues: LuesJusquIci): Condition {
    return reponsesDe(lues).compute((reponses) => {
      const entrees = {
        ...SANS_REPONSES,
        ...reponses,
        situations: reponseOption(option),
      };
      return (
        !unConflitCertain(entrees) ||
        unConflitCertain(sans(entrees, "situations"))
      );
    });
  }
}

const REVOIR_LA_SITUATION = "Revoir la situation particulière";
const REVOIR_LE_DEPLACEMENT = "Revoir la nature du déplacement";

const ORIENTATIONS: readonly Orientation[] = ["aller", "retour"];

const ORIENTATION_DU_SENS: Readonly<Record<string, Orientation>> = {
  "1_ALLER": "aller",
  "2_RETOUR": "retour",
  "3_ALLER_RETOUR_EQUIVALENT": "aller",
};

const SANS_REPONSE = {
  value: undefined,
  is: () => false,
  checked: () => false,
};
const SANS_REPONSES: Entrees = {
  soins: SANS_REPONSE,
  sousType: SANS_REPONSE,
  situations: SANS_REPONSE,
  couple: SANS_REPONSE,
  sejour: SANS_REPONSE,
  enPermission: SANS_REPONSE,
  transfert: SANS_REPONSE,
  contexte: SANS_REPONSE,
  departDeLEntree: SANS_REPONSE,
  trajetEvalue: SANS_REPONSE,
};

function unConflitCertain(lues: Partial<Entrees>): boolean {
  const entrees = { ...SANS_REPONSES, ...lues };
  const acquise = orientationAcquise(entrees);
  const possibles = acquise === undefined ? ORIENTATIONS : [acquise];
  return possibles.every((orientation) =>
    RolesDesLieux.desRolesContradictoires(entrees, orientation),
  );
}

function orientationAcquise({ trajetEvalue }: Entrees): Orientation | Inconnu {
  const sens = trajetEvalue.value;
  return sens === undefined ? undefined : ORIENTATION_DU_SENS[sens];
}

function sans(entrees: Partial<Entrees>, nom: keyof Lues): Partial<Entrees> {
  return { ...entrees, [nom]: SANS_REPONSE };
}

function aRevoir(
  entrees: Partial<Entrees>,
  propre: keyof Lues,
  lues: LuesJusquIci,
): readonly Revisit[] {
  const liens = (Object.keys(lues) as (keyof Lues)[])
    .filter((nom) => nom !== propre && entrees[nom]?.value !== undefined)
    .filter((nom) => !unConflitCertain(sans(entrees, nom)))
    .map((nom) => ({
      label: nom === "soins" ? REVOIR_LA_SITUATION : REVOIR_LE_DEPLACEMENT,
      question: (lues[nom] as Answered).id,
    }));
  return liens.filter(
    (lien, rang) =>
      liens.findIndex(({ label }) => label === lien.label) === rang,
  );
}

function reponsesDe(lues: LuesJusquIci): Reading<Partial<Entrees>> {
  return given.all(
    Object.fromEntries(
      Object.entries(lues).map(([nom, lue]) => [
        nom,
        nom === "situations"
          ? SituationsDesLieux.lectureDesSituations(lue as Lues["situations"])
          : given.question(lue).answer(),
      ]),
    ),
  ) as unknown as Reading<Partial<Entrees>>;
}

function reponseOption(option: string): Entrees["situations"] {
  return {
    value: [option],
    is: () => false,
    checked: (box: string) => box === option,
  } as unknown as Entrees["situations"];
}
