import { unFait } from "../../../socle/index.ts";
import type { Questions } from "../questions/reponses.types.ts";
import { BOISSON } from "./lectures-des-faits.ts";

const BOISSONS: Record<Questions["boisson"], string | null> = {
  the: "thé",
  cafe: "café",
  rien: null,
};

export const boisson = unFait("boisson").vaut(
  BOISSON.compute((boisson) =>
    boisson.hasAnswer() ? BOISSONS[boisson.value] : null,
  ),
);
