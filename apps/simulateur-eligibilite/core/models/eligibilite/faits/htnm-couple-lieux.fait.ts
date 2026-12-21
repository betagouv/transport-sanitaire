import { Fait, unFait } from "../../../socle/index.ts";
import { given } from "./lectures-des-faits.ts";

const REPONSE = given.question("Q2.2.1.htnm").answer();

const CODES: Readonly<Record<string, string>> = {
  "1_DOMICILE_HEBERGEMENT": "domicile_hebergement",
  "2_HEBERGEMENT_SOINS": "hebergement_soins",
  "3_AUTRE": "autre",
};

export const htnmCoupleLieux = unFait("fait_htnm_couple_lieux").vaut(
  REPONSE.compute((reponse) => {
    const valeur = reponse.value;
    const code = typeof valeur === "string" ? CODES[valeur] : undefined;
    return code === undefined
      ? Fait.inconnu<string>("Le couple de lieux n'est pas qualifié.")
      : Fait.valant(code, `Q2.2.1.htnm : « ${valeur} ».`);
  }),
);
