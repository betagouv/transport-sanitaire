import type { FeuilleDuPatient } from "../../../../../core/models/eligibilite/r2/r2.types";
import type { FirstResult, Sheet } from "../../../../socle";

export function pageDeLaFeuille(
  { introduction, avis }: FeuilleDuPatient,
  titre: string,
  feuille: Sheet,
): FirstResult {
  return {
    title: titre,
    intro: introduction,
    sheet: { ...feuille, footer: <AvisDuPatient {...avis} /> },
  };
}

function AvisDuPatient({ texte, courriel }: FeuilleDuPatient["avis"]) {
  return (
    <p>
      {texte}
      <a href={`mailto:${courriel}`}>{courriel}</a>
    </p>
  );
}
