// La variante d'une fiche patient positive : la portée du trajet, le
// libellé sous lequel le catalogue de l'éditeur range le titre et le modus, et
// le rang du titre du prescripteur. Des fonctions pures de la trace, sans React.
// Chacune déclare ce qu'elle en lit (`ce-que-lit-un-bloc.types.ts`).
//
// Les libellés sont ceux de `titles` dans le catalogue. Chaque mode que les
// règles peuvent donner en a un : un test le vérifie pour toutes les valeurs
// de `cible_mode_id`. Un trajet en avion ou en bateau de ligne régulière prend
// le libellé de la ligne régulière, pas celui du mode.

import { given } from "../../questions/reponses.ts";
import { CeQueLitUnBlocFactory } from "./ce-que-lit-un-bloc.factory.ts";
import type { TraceDe } from "./ce-que-lit-un-bloc.types.ts";

/** Le partage du transport : prouvé, écarté, ou que les réponses ne disent pas. */
export type Partage = "incompatible" | "possible" | "inconnu";

/**
 * La portée du trajet, sous sa clé de `cardPrefixes` dans le catalogue. « L » :
 * le trajet est terrestre. « M-TERRE » : une partie se fait en avion ou en
 * bateau de ligne régulière, et Q2.3.2.terrestre dit une partie terrestre.
 * « M-COMMUN » : la ligne régulière, sans partie terrestre établie.
 */
export type Portee = "L" | "M-TERRE" | "M-COMMUN";

/** Les règles n'ont pas donné de mode. */
type SansMode = undefined;

export class VarianteDuResultat {
  /** Ce que lit la portée du trajet. */
  static readonly LU_PAR_LA_PORTEE = CeQueLitUnBlocFactory.lecture({
    faits: given.faits("fait_avion_bateau_ligne"),
  });

  /** Ce que lit le partage du transport. */
  static readonly LU_PAR_LE_PARTAGE = CeQueLitUnBlocFactory.lecture({
    cibles: given.cibles("cible_transport_partage_incompatible"),
  });

  /** Ce que lit le libellé de la fiche. */
  static readonly LU_PAR_LE_LIBELLE = CeQueLitUnBlocFactory.lecture(
    {
      cibles: given.cibles(
        "cible_mode_id",
        "cible_personne_accompagnante",
        "cible_fauteuil_roulant",
        "cible_ambulance_equipement_bariatrique",
      ),
    },
    VarianteDuResultat.LU_PAR_LA_PORTEE,
    VarianteDuResultat.LU_PAR_LE_PARTAGE,
  );

  /** Ce que lit le rang du titre du prescripteur. */
  static readonly LU_PAR_LE_RANG_DU_TITRE = CeQueLitUnBlocFactory.lecture(
    { cibles: given.cibles("cible_mode_individual", "cible_mode_public") },
    VarianteDuResultat.LU_PAR_LA_PORTEE,
  );

  /**
   * La portée de ce trajet. Q2.3.2 dit la ligne régulière, Q2.3.2.terrestre sa
   * partie terrestre (v10.2.1). Une réponse absente n'est jamais un « non »,
   * mais seul Oui établit la partie terrestre (R03). « U », une ligne régulière
   * que les réponses ne disent pas, n'arrive pas : Q2.3.2 est une case seule,
   * validée avec la distance, avant toute issue à fiche positive.
   */
  static portee(
    trace: TraceDe<typeof VarianteDuResultat.LU_PAR_LA_PORTEE>,
  ): Portee {
    if (!trace.faits.fait_avion_bateau_ligne.isOui()) return "L";
    return trace.partieTerrestre === true ? "M-TERRE" : "M-COMMUN";
  }

  /**
   * Le libellé du catalogue pour cette fiche : celui de la ligne régulière si le
   * trajet en a une, celui du mode sinon. Absent si les règles n'ont pas de mode.
   */
  static libelle(
    trace: TraceDe<typeof VarianteDuResultat.LU_PAR_LE_LIBELLE>,
  ): string | SansMode {
    const libelle = libelleDuMode(trace.cibles);
    if (libelle === undefined || VarianteDuResultat.portee(trace) === "L") {
      return libelle;
    }
    return LIGNE_REGULIERE;
  }

  /**
   * Le libellé du mode des règles, sans la ligne régulière : celui de la partie
   * terrestre d'un trajet mixte. Absent si les règles n'ont pas de mode.
   */
  static libelleDuModeTerrestre(
    trace: TraceDe<typeof VarianteDuResultat.LU_PAR_LE_LIBELLE>,
  ): string | SansMode {
    return libelleDuMode(trace.cibles);
  }

  /**
   * Le rang du titre du prescripteur : 0 pour un déplacement par ses propres
   * moyens, 1 pour un transport sanitaire. Un trajet en ligne régulière prend
   * le 0 : rien n'établit qu'une partie en soit sanitaire (§4.3 du contrat).
   */
  static rangDuTitre(
    trace: TraceDe<typeof VarianteDuResultat.LU_PAR_LE_RANG_DU_TITRE>,
  ): 0 | 1 {
    if (VarianteDuResultat.portee(trace) !== "L") return 0;
    const { cibles } = trace;
    const propre =
      cibles.cible_mode_individual.isOui() || cibles.cible_mode_public.isOui();
    return propre ? 0 : 1;
  }

  /**
   * Ce que Q1.3 dit du partage. « Incompatible » est coché, « possible » est
   * validé sans cette case, et une réponse absente ne dit rien.
   */
  static partage(
    cibles: TraceDe<typeof VarianteDuResultat.LU_PAR_LE_PARTAGE>["cibles"],
  ): Partage {
    const incompatible = cibles.cible_transport_partage_incompatible;
    if (incompatible.isOui()) return "incompatible";
    return incompatible.isNon() ? "possible" : "inconnu";
  }
}

// ---- implémentation ----

type CiblesDuLibelle = TraceDe<
  typeof VarianteDuResultat.LU_PAR_LE_LIBELLE
>["cibles"];

// Le titre et le modus d'un trajet en ligne régulière, que l'avion et le
// bateau partagent : aucune réponse ne dit lequel des deux.
const LIGNE_REGULIERE = "Avion ou bateau de ligne régulière (type non précisé)";

// Le libellé de mode du catalogue ; absent si les règles n'ont pas de mode.
function libelleDuMode(cibles: CiblesDuLibelle): string | SansMode {
  switch (cibles.cible_mode_id.value) {
    case "VEHICULE_PERSONNEL":
      return avecProche("Véhicule personnel", cibles);
    case "TRANSPORT_COMMUN":
      return avecProche("Transports en commun", cibles);
    case "TAP":
      return `TAP ${partage(cibles)}`;
    case "TPMR":
      return `TAP TPMR ${partage(cibles)}`;
    case "AMBULANCE":
      return ambulance(cibles);
    default:
      return undefined;
  }
}

// Seul « non partagé » est prouvé par une case cochée. Le reste prend le
// libellé du partage possible : titre et modus sont les mêmes dans les deux.
function partage(cibles: CiblesDuLibelle): string {
  return VarianteDuResultat.partage(cibles) === "incompatible"
    ? "non partagé"
    : "pouvant être partagé avec d’autres patients";
}

function avecProche(base: string, cibles: CiblesDuLibelle): string {
  return cibles.cible_personne_accompagnante.isOui()
    ? `${base} avec proche accompagnant nécessaire`
    : base;
}

// Le fauteuil et la corpulence ne se prouvent que par les cibles : jamais par
// défaut.
function ambulance(cibles: CiblesDuLibelle): string {
  const fauteuil = cibles.cible_fauteuil_roulant.isOui();
  const bariatrique = cibles.cible_ambulance_equipement_bariatrique.isOui();
  if (fauteuil && bariatrique) return "Ambulance + TPMR + bariatrique";
  if (fauteuil) return "Ambulance + TPMR";
  return bariatrique ? "Ambulance avec équipement bariatrique" : "Ambulance";
}
