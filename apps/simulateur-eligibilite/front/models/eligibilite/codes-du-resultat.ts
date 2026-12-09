import {
  type Composition,
  CompositionDuTransport,
} from "../../../core/models/eligibilite/cibles/composition-du-transport.vo";
import type { ModeId } from "../../../core/models/eligibilite/cibles/noms.constants";
import { given } from "../../../core/models/eligibilite/questions/reponses";
import type { Cible } from "../../../core/socle";
import type {
  MissingFactInJournal,
  Mode,
  NotApplicableInJournal,
  ResultCodes,
  TransportComposition,
} from "../../socle";

export const CODES_DU_RESULTAT = given
  .all({
    issue: given.cible("cible_issue_id"),
    mode: given.cible("cible_mode_id"),
    raison: given.cible("cible_reason_code"),
    support: given.cible("cible_support_id"),
    ligneReguliere: given.fait("fait_avion_bateau_ligne"),
    partieTerrestre: given
      .question("Q2.3.2.terrestre")
      .answer()
      .compute(CompositionDuTransport.partieTerrestreDe),
  })
  .compute(({ issue, raison, ...preuves }): ResultCodes => {
    const composition = CompositionDuTransport.of(preuves);
    return {
      issue: valeurDe(issue),
      mode: modeDuJournal(composition.modeTerrestre),
      transportComposition: COMPOSITION_AU_JOURNAL[composition.composition],
      reasonCodes: codesDe(raison),
      support: valeurDe(preuves.support),
    };
  });

const COMPOSITION_AU_JOURNAL = {
  "sans objet": "not_applicable",
  inconnue: "unknown",
  "ligne régulière seule": "regular_line_only",
  "terrestre seule": "terrestrial_only",
  mixte: "mixed",
} as const satisfies Record<Composition, TransportComposition>;

type Identiques<Regles, Journal> = [Regles] extends [Journal]
  ? [Journal] extends [Regles]
    ? Regles
    : never
  : never;

function modeDuJournal(
  mode: Identiques<ModeId, Mode> | NotApplicableInJournal,
): Mode | NotApplicableInJournal {
  return mode;
}

function valeurDe<Value extends string>(
  cible: Cible<Value>,
): Value | NotApplicableInJournal {
  return cible.value ?? null;
}

function codesDe(
  raison: Cible<string>,
): readonly string[] | MissingFactInJournal {
  if (raison.isInconnue()) return null;
  const code = raison.value ?? null;
  return code === null ? [] : [code];
}
