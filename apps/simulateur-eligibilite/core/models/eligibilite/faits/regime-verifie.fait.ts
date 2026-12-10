import { unFait } from "../../../socle/index.ts";
import { SOUS_QUESTIONS_MASQUEES } from "./noms.constants.ts";

export const regimeVerifie = unFait("fait_regime_verifie").sinon(
  SOUS_QUESTIONS_MASQUEES,
);
