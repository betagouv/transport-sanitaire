import type { Cibles } from "../../cibles/noms.constants.ts";
import { given } from "../../questions/reponses.ts";
import type { CarteAffichee } from "./cartes-et-badges.types.ts";
import type {
  AucunTexte,
  CatalogueResultats,
  IssuePositive,
} from "./catalogue.types.ts";
import { CeQueLitUnBlocFactory } from "./ce-que-lit-un-bloc.factory.ts";
import type { TraceDe } from "./ce-que-lit-un-bloc.types.ts";
import {
  type Partage,
  VarianteDuResultat,
} from "./variante-du-resultat.service.ts";

export class CartesEtBadges {
  static readonly LU = CeQueLitUnBlocFactory.lecture(
    {
      cibles: given.cibles(
        "cible_mode_id",
        "cible_fauteuil_roulant",
        "cible_ambulance_equipement_bariatrique",
      ),
      faits: given.faits("fait_niveau_bariatrique_declare"),
    },
    VarianteDuResultat.LU_PAR_LA_PORTEE,
    VarianteDuResultat.LU_PAR_LE_PARTAGE,
  );

  static cartes(
    issue: IssuePositive,
    trace: LuParLesCartes,
  ): readonly CarteAffichee[] {
    const rang = rangDeLaCarte(trace.cibles);
    const detail = carteDetaillee(issue, trace);
    const prefixe = issue.cardPrefixes[VarianteDuResultat.portee(trace)] ?? "";
    return issue.fixedCards.map(({ title, text }, index) => {
      const retenue = index === rang;
      return retenue && detail
        ? { titre: detail.title, texte: prefixe + detail.text, retenue }
        : { titre: title, texte: prefixe + text, retenue };
    });
  }

  static badges(
    badges: CatalogueResultats["badges"],
    trace: LuParLesCartes,
  ): readonly string[] {
    const { cibles } = trace;
    const mode = cibles.cible_mode_id.value;
    if (
      !estSanitaire(mode) ||
      VarianteDuResultat.portee(trace) === "M-COMMUN"
    ) {
      return [];
    }
    const fauteuil = cibles.cible_fauteuil_roulant.isOui();
    const bariatrique = badgeBariatrique(badges, trace);
    return [
      ...(mode !== "AMBULANCE" &&
      VarianteDuResultat.partage(cibles) === "incompatible"
        ? [badges.nonShared]
        : []),
      ...(fauteuil ? [badges.criteria["6"]?.[mode === "TPMR" ? 0 : 1]] : []),
      ...(bariatrique ? [bariatrique] : []),
      ...criteresDeLaCarte(trace)
        .filter((numero) => numero !== 6)
        .map((numero) => badgeDuCritere(badges, numero, mode)),
    ].filter((badge) => badge !== undefined);
  }
}

const CLE_DU_NIVEAU: Readonly<Record<"niveau_1" | "niveau_2", string>> = {
  niveau_1: "1",
  niveau_2: "2",
};

function badgeBariatrique(
  badges: CatalogueResultats["badges"],
  trace: LuParLesCartes,
): string | AucunTexte {
  if (
    !trace.cibles.cible_mode_id.is("AMBULANCE") ||
    !trace.cibles.cible_ambulance_equipement_bariatrique.isOui()
  )
    return undefined;
  const fait = trace.faits.fait_niveau_bariatrique_declare;
  const cle = fait.value && CLE_DU_NIVEAU[fait.value];
  return cle ? badges.bariatriqueParNiveau[cle] : undefined;
}

type LuParLesCartes = TraceDe<typeof CartesEtBadges.LU>;

type ModeSanitaire = "TAP" | "TPMR" | "AMBULANCE";

const FAMILLES: Readonly<Record<string, readonly number[]>> = {
  TAP: [1, 2, 3, 4, 5],
  TPMR: [1, 2, 3, 4, 5, 6],
  AMBULANCE: [6, 7, 8, 9, 10, 11],
};

function criteresDeLaCarte(trace: LuParLesCartes): readonly number[] {
  const famille = FAMILLES[trace.cibles.cible_mode_id.value ?? ""];
  if (!famille) return [];
  const fauteuil = trace.cibles.cible_fauteuil_roulant.isOui();
  const criteres = new Set(trace.criteres.filter((n) => famille.includes(n)));
  if (fauteuil && famille.includes(6)) criteres.add(6);
  return [...criteres].sort((a, b) => a - b);
}

function estSanitaire(
  mode: Cibles["cible_mode_id"]["value"],
): mode is ModeSanitaire {
  return mode === "TAP" || mode === "TPMR" || mode === "AMBULANCE";
}

function rangDeLaCarte(cibles: LuParLesCartes["cibles"]): number {
  if (cibles.cible_mode_id.is("AMBULANCE")) return 2;
  return estSanitaire(cibles.cible_mode_id.value) ? 1 : 0;
}

function badgeDuCritere(
  badges: CatalogueResultats["badges"],
  numero: number,
  mode: ModeSanitaire,
): string | AucunTexte {
  const libelles = badges.criteria[String(numero)];
  return mode === "TPMR" ? (libelles?.[1] ?? libelles?.[0]) : libelles?.[0];
}

function carteDetaillee(issue: IssuePositive, trace: LuParLesCartes) {
  const { cibles } = trace;
  const mode = cibles.cible_mode_id.value;
  if (!estSanitaire(mode)) return undefined;
  const partage = VarianteDuResultat.partage(cibles);
  if (mode !== "AMBULANCE" && partage === "inconnu") return undefined;
  const criteres = criteresDeLaCarte(trace);
  return issue.cards.find(
    (carte) =>
      carte.mode === mode &&
      carte.nonShared === nonPartage(mode, partage) &&
      carte.bari === cibles.cible_ambulance_equipement_bariatrique.isOui() &&
      memesCriteres(carte.criteria, criteres),
  );
}

function nonPartage(mode: ModeSanitaire, partage: Partage): boolean {
  return mode !== "AMBULANCE" && partage === "incompatible";
}

function memesCriteres(a: readonly number[], b: readonly number[]): boolean {
  return a.length === b.length && a.every((numero, rang) => numero === b[rang]);
}
