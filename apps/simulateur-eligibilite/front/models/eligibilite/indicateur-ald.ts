import { given } from "../../../core/models/eligibilite/questions/reponses";
import type { AldIndicator } from "../../socle";

export const INDICATEUR_ALD: AldIndicator = {
  parts: ["P1", "P2"],
  limit: 6,
  subFields: ["Q1.3.b"],
  counted: given.cible("cible_ald_qualifiante").isOui(),
  caisse: given.cible("cible_issue_id").is("ISSUE_CAISSE"),
};
