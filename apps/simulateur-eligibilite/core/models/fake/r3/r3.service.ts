// Le second résultat du modèle de démonstration (R3) : ce que dit la commande
// complétée. Sans boisson, il n'y a rien à compléter : R2 est le dernier écran.
// Son rendu et son bon de commande sont dans `front/models/fake/`.

import { Commande } from "../cibles/commande.service.ts";
import { given } from "../questions/reponses.ts";
import { Adresse } from "./adresse.service.ts";
import { VERS_LE_BON_DE_COMMANDE } from "./bon-de-commande.ts";

// La boisson commandée, que lisent le choix du bon, son titre et le bouton.
const COMMANDE = given.cible("commande");

// Ce que lit R3 : la commande, la quantité, l'adresse.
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
  /** Ce que lit R3 : la commande, la quantité, l'adresse. */
  static readonly lit = LU_PAR_LA_COMMANDE_COMPLETEE;

  /** Les valeurs du bon de commande. */
  static readonly valeurs = { "bon-de-commande": VERS_LE_BON_DE_COMMANDE };

  /** Le document à compléter : le bon de commande, s'il y a une boisson. */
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
