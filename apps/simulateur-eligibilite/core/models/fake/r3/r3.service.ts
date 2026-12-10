import { Commande } from "../cibles/commande.service.ts";
import { given } from "../questions/reponses.ts";
import { Adresse } from "./adresse.service.ts";
import { VERS_LE_BON_DE_COMMANDE } from "./bon-de-commande.ts";

const COMMANDE = given.cible("commande");

const LU_PAR_LA_COMMANDE_COMPLETEE = given.all({
  commande: COMMANDE,
  quantite: given
    .question("quantite")
    .answer()
    .compute(({ value }) => String(value)),
  adresse: given
    .question("adresse")
    .answer()
    .compute((adresse) =>
      adresse.hasAnswer() ? Adresse.enUneLigne(adresse.value) : null,
    ),
});

export class R3 {
  static readonly lit = LU_PAR_LA_COMMANDE_COMPLETEE;

  static readonly valeurs = { "bon-de-commande": VERS_LE_BON_DE_COMMANDE };

  static readonly document = COMMANDE.compute(
    (commande): "bon-de-commande" | null =>
      commande.is(Commande.AUCUNE) ? null : "bon-de-commande",
  );

  static readonly titre = COMMANDE.compute(
    ({ value }) => `Commande complétée : ${value}`,
  );

  static readonly boutonDeDepart = COMMANDE.compute((commande) =>
    commande.is(Commande.AUCUNE) ? null : "Compléter la commande",
  );
}
