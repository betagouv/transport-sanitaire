// Le bon de commande du modèle de démonstration : comment la commande se
// traduit en DTO (`bon-de-commande.types.ts`). Où chaque entrée va dans le
// gabarit est dans `front/models/fake/bon-de-commande.ts`.
//
// Les instructions sont suivies de la remarque.

import type { CerfaMapping, GivenAnswer } from "../../../socle/index.ts";
import { given } from "../questions/reponses.ts";
import type { Questions } from "../questions/reponses.types.ts";
import { Adresse } from "./adresse.service.ts";
import type { BonDeCommande } from "./bon-de-commande.types.ts";

export const VERS_LE_BON_DE_COMMANDE: CerfaMapping<BonDeCommande> = {
  fields: {
    commande: given.cible("commande").compute(({ value }) => String(value)),
    nombre_de_tasses: given
      .question("quantite")
      .answer()
      .compute(({ value }) => String(value)),
    date: given.today().compute((jour) => enFrancais(jour.day() ?? "")),
    adresse_de_facturation: given
      .question("adresse")
      .answer()
      .compute((adresse) =>
        adresse.hasAnswer() ? Adresse.enUneLigne(adresse.value) : undefined,
      ),
    avec_lait: given.fait("lait").isOui(),
    avec_sucre: given.question("accompagnements").answer().checked("sucre"),
    avec_citron: given.fait("citron").isOui(),
    instructions: given
      .all({
        lieu: given.question("lieu").answer(),
        retrait: given.question("retrait").answer(),
        jour: given.question("jour").answer(),
        remarque: given.question("remarque").answer(),
      })
      .compute(instructionsDe),
  },
  drawings: {
    au_nom_de: given
      .question("nom")
      .answer()
      .compute(({ value }) => value),
  },
};

// ---- implémentation ----

const LIEUX: Record<Questions["lieu"], string> = {
  salle: "en salle",
  terrasse: "en terrasse",
  comptoir: "au comptoir",
};

const RETRAITS: Record<Questions["retrait"], string> = {
  "sur-place": "sur place",
  "a-emporter": "à emporter",
  livraison: "en livraison",
};

/** Les trois réponses ne sont pas toutes données. */
type Incomplet = undefined;

type Service = {
  readonly [Id in "lieu" | "retrait" | "jour" | "remarque"]: GivenAnswer<
    Questions[Id]
  >;
};

// Le lieu, le retrait et le jour, une fois tous trois donnés, puis la remarque.
function instructionsDe(service: Service): string | Incomplet {
  const { lieu, retrait, jour, remarque } = service;
  if (!lieu.hasAnswer() || !retrait.hasAnswer() || !jour.hasAnswer())
    return undefined;
  const servie = `Servie ${LIEUX[lieu.value]}, ${RETRAITS[retrait.value]}, le ${enFrancais(jour.value)}`;
  return remarque.hasAnswer() ? `${servie}. ${remarque.value}` : servie;
}

// Un jour `AAAA-MM-JJ`, écrit à la française : « 14/10/2026 ».
function enFrancais(jour: string): string {
  const [annee, mois, date] = jour.split("-");
  return `${date}/${mois}/${annee}`;
}
