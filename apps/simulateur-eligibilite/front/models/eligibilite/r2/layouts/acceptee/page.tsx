import type { ResultatR2 } from "../../../../../../core/models/eligibilite/r2/r2.types";
import type { FirstResult } from "../../../../../socle";
import { pageDeLaFeuille } from "../../components/page-de-la-fiche";
import { FichePositive } from "./FichePositive";

export function pageAcceptee({
  fiche,
  feuille,
}: Extract<ResultatR2, { cas: "acceptée" }>): FirstResult {
  return pageDeLaFeuille(feuille, fiche.titreDuPrescripteur, {
    title: fiche.titreDuPatient,
    preamble: fiche.modeDuTrajet && <p>{fiche.modeDuTrajet}</p>,
    intro: fiche.raison,
    body: <FichePositive texte={fiche} />,
  });
}
