import type { Questions } from "../../../../core/models/eligibilite/questions/reponses.types";

export const lienAld = (
  cas: Questions["Q1.3"] | undefined,
  lien: Questions["Q1.3.b"] = "1_LIEN_DIRECT",
): Partial<Pick<Questions, "Q1.3.b">> =>
  cas?.includes("2_ALD") ? { "Q1.3.b": lien } : {};
