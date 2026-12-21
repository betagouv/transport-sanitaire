import { Reading } from "../../../../socle/index.ts";
import type { Extremite } from "../../questions/p3/lieux/lieux-du-trajet.types.ts";
import { given } from "../../questions/reponses.ts";
import { LieuxDuCerfa } from "./lieux-du-cerfa.service.ts";
import type { Rubrique } from "./rubrique.types.ts";

type SansDomicile = undefined;
type SansSaisie = undefined;

export type Beneficiaire = {
  readonly beneficiaire_nom_prenom?: string;
  readonly beneficiaire_adresse?: string;
};

export const BENEFICIAIRE: Rubrique<Beneficiaire> = {
  beneficiaire_nom_prenom: Reading.constant<string | SansSaisie>(undefined),
  beneficiaire_adresse: given
    .all({
      depart: adresseDuDomicile("depart"),
      arrivee: adresseDuDomicile("arrivee"),
    })
    .compute(({ depart, arrivee }) => depart ?? arrivee),
};

function adresseDuDomicile(extremite: Extremite) {
  return given
    .all({
      domicile: LieuxDuCerfa.auDomicile(extremite),
      adresse: given
        .question(LieuxDuCerfa.QUESTIONS[extremite].adresse)
        .answer(),
    })
    .compute(({ domicile, adresse }): string | SansDomicile => {
      if (!domicile) return undefined;
      const parties = LieuxDuCerfa.adresseEnParties(adresse.value);
      return parties.length > 0 ? parties.join(", ") : undefined;
    });
}
