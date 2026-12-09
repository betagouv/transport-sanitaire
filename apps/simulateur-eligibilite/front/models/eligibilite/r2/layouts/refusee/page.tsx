import type { ResultatR2 } from "../../../../../../core/models/eligibilite/r2/r2.types";
import type { FirstResult } from "../../../../../socle";
import { pageDeLaFeuille } from "../../components/page-de-la-fiche";
import { FicheNegative } from "./FicheNegative";

export function pageRefusee({
  fiche,
  feuille,
}: Extract<ResultatR2, { cas: "refusée" }>): FirstResult {
  const page = pageDeLaFeuille(feuille, fiche.titreDuPrescripteur, {
    title: fiche.titreDuPatient,
    intro: fiche.raison,
    body: <FicheNegative texte={fiche} />,
  });
  return { ...page, tone: "refusal" };
}
