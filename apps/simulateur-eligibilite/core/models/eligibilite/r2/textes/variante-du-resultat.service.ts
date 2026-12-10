import { given } from "../../questions/reponses.ts";
import { CeQueLitUnBlocFactory } from "./ce-que-lit-un-bloc.factory.ts";
import type { TraceDe } from "./ce-que-lit-un-bloc.types.ts";

export type Partage = "incompatible" | "possible" | "inconnu";

export type Portee = "L" | "M-TERRE" | "M-COMMUN";

type SansMode = undefined;

export class VarianteDuResultat {
  static readonly LU_PAR_LA_PORTEE = CeQueLitUnBlocFactory.lecture({
    faits: given.faits("fait_avion_bateau_ligne"),
  });

  static readonly LU_PAR_LE_PARTAGE = CeQueLitUnBlocFactory.lecture({
    cibles: given.cibles("cible_transport_partage_incompatible"),
  });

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

  static readonly LU_PAR_LE_RANG_DU_TITRE = CeQueLitUnBlocFactory.lecture(
    { cibles: given.cibles("cible_mode_individual", "cible_mode_public") },
    VarianteDuResultat.LU_PAR_LA_PORTEE,
  );

  static portee(
    trace: TraceDe<typeof VarianteDuResultat.LU_PAR_LA_PORTEE>,
  ): Portee {
    if (!trace.faits.fait_avion_bateau_ligne.isOui()) return "L";
    return trace.partieTerrestre === true ? "M-TERRE" : "M-COMMUN";
  }

  static libelle(
    trace: TraceDe<typeof VarianteDuResultat.LU_PAR_LE_LIBELLE>,
  ): string | SansMode {
    const libelle = libelleDuMode(trace.cibles);
    if (libelle === undefined || VarianteDuResultat.portee(trace) === "L") {
      return libelle;
    }
    return LIGNE_REGULIERE;
  }

  static libelleDuModeTerrestre(
    trace: TraceDe<typeof VarianteDuResultat.LU_PAR_LE_LIBELLE>,
  ): string | SansMode {
    return libelleDuMode(trace.cibles);
  }

  static rangDuTitre(
    trace: TraceDe<typeof VarianteDuResultat.LU_PAR_LE_RANG_DU_TITRE>,
  ): 0 | 1 {
    if (VarianteDuResultat.portee(trace) !== "L") return 0;
    const { cibles } = trace;
    const propre =
      cibles.cible_mode_individual.isOui() || cibles.cible_mode_public.isOui();
    return propre ? 0 : 1;
  }

  static partage(
    cibles: TraceDe<typeof VarianteDuResultat.LU_PAR_LE_PARTAGE>["cibles"],
  ): Partage {
    const incompatible = cibles.cible_transport_partage_incompatible;
    if (incompatible.isOui()) return "incompatible";
    return incompatible.isNon() ? "possible" : "inconnu";
  }
}

type CiblesDuLibelle = TraceDe<
  typeof VarianteDuResultat.LU_PAR_LE_LIBELLE
>["cibles"];

const LIGNE_REGULIERE = "Avion ou bateau de ligne régulière (type non précisé)";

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

function ambulance(cibles: CiblesDuLibelle): string {
  const fauteuil = cibles.cible_fauteuil_roulant.isOui();
  const bariatrique = cibles.cible_ambulance_equipement_bariatrique.isOui();
  if (fauteuil && bariatrique) return "Ambulance + TPMR + bariatrique";
  if (fauteuil) return "Ambulance + TPMR";
  return bariatrique ? "Ambulance avec équipement bariatrique" : "Ambulance";
}
