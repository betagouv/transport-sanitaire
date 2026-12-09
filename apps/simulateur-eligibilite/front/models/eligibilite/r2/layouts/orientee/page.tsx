import type { ResultatR2 } from "../../../../../../core/models/eligibilite/r2/r2.types";
import type { FirstResult } from "../../../../../socle";
import { PageDuPrescripteur } from "./PageDuPrescripteur";

export function pageOrientee({
  page,
}: Extract<ResultatR2, { cas: "orientée" }>): FirstResult {
  return {
    title: page.titre,
    intro: page.introduction,
    body: <PageDuPrescripteur texte={page} />,
    label: "Résultat pour le prescripteur",
  };
}
