import {
  PublicodesDecisionEngine,
  type Rules,
} from "../../../socle/decision-engine/publicodes-decision-engine.adapter.ts";
import type { Faits } from "../faits/noms.constants.ts";
import rules from "../rules/regles.json" with { type: "json" };
import { CIBLES, type Cibles } from "./noms.constants.ts";

export const decisionEngine = new PublicodesDecisionEngine<Faits, Cibles>(
  rules as Rules,
  CIBLES,
);
