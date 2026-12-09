import {
  type Lecture,
  R2,
} from "../../../../core/models/eligibilite/r2/r2.service";
import type { ResultatR2 } from "../../../../core/models/eligibilite/r2/r2.types";
import type { FirstResult } from "../../../socle";
import { TextesDeLEditeur } from "./components/textes-de-l-editeur.service";
import { pageAcceptee } from "./layouts/acceptee/page";
import { pageOrientee } from "./layouts/orientee/page";
import { pageRefusee } from "./layouts/refusee/page";

export function pageDeR2(lecture: Lecture): FirstResult | Promise<FirstResult> {
  const r2 = R2.of(lecture);
  const sansCatalogue = r2.sansCatalogue;
  if (sansCatalogue) return pageDuResultat(sansCatalogue);
  return TextesDeLEditeur.memePromessePourTouteLaSessionSansJamaisRejeter().then(
    (chargement) =>
      "echec" in chargement
        ? CHARGEMENT_EN_ECHEC
        : pageDuResultat(r2.resultat(chargement.catalogue)),
  );
}

function pageDuResultat(resultat: ResultatR2): FirstResult {
  switch (resultat.cas) {
    case "hors circuit":
      return { title: resultat.titre, body: <p>{resultat.texte}</p> };
    case "sans issue":
      return SANS_ISSUE;
    case "sans mode":
      return SANS_MODE;
    case "acceptée":
      return pageAcceptee(resultat);
    case "refusée":
      return pageRefusee(resultat);
    case "orientée":
      return pageOrientee(resultat);
    default:
      return resultat satisfies never;
  }
}

const SANS_ISSUE: FirstResult = {
  title: "L’éligibilité n’a pas pu être calculée",
  body: (
    <p>
      Les réponses données ne suffisent pas à calculer l’éligibilité : le
      questionnaire n’est pas complet.
    </p>
  ),
};

const SANS_MODE: FirstResult = {
  title: "Le mode de transport n’a pas pu être choisi",
  terminal: true,
  body: (
    <p>
      Les réponses données ne suffisent pas à choisir le mode de transport : le
      questionnaire n’est pas complet.
    </p>
  ),
};

const CHARGEMENT_EN_ECHEC: FirstResult = {
  title: "Le résultat n’a pas pu être affiché",
  terminal: true,
  body: (
    <p role="alert">
      Les textes du résultat n’ont pas pu être chargés. Rechargez la page.
    </p>
  ),
};
