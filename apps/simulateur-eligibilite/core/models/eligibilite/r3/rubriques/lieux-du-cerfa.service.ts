import type {
  AddressData,
  Reading,
  Unanswered,
} from "../../../../socle/index.ts";
import type { Extremite } from "../../questions/p3/lieux/lieux-du-trajet.types.ts";
import { Q3_2 } from "../../questions/p3/questions/q3-2.question.ts";
import { Q3_3 } from "../../questions/p3/questions/q3-3.question.ts";

export class LieuxDuCerfa {
  static readonly QUESTIONS = { depart: Q3_2, arrivee: Q3_3 } as const;

  static auDomicile(extremite: Extremite): Reading<boolean> {
    return LieuxDuCerfa.QUESTIONS[extremite].categorieDuLieu.compute(
      (categorie) => categorie === "1_DOMICILE",
    );
  }

  static adresseEnParties(adresse: AddressData | Unanswered): string[] {
    if (adresse === undefined) return [];
    const ville = [adresse.postalCode, adresse.city].filter(Boolean).join(" ");
    return [
      adresse.placeName,
      adresse.street,
      adresse.complement,
      ville,
      adresse.country,
    ].filter((partie): partie is string => Boolean(partie));
  }
}
