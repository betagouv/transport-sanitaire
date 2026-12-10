import {
  ciblesDe,
  faits,
  issue,
  posee,
  type Reponses,
  SANS_SITUATION,
} from "./reponses-de-la-permission";

export { ciblesDe, issue, posee, type Reponses };

export const CONVOQUE: Reponses = {
  ...SANS_SITUATION,
  "Q2.2.1.b": ["13_CONVOCATION"],
};

export const PAR_Q221B: Reponses = { ...CONVOQUE, "Q2.1": "1_CONSULTATION" };

export const appareillage = (
  agrement: Reponses["Q2.10.a"],
  appareil: Reponses["Q2.10.b"],
  base: Reponses = CONVOQUE,
): Reponses => ({
  ...base,
  "Q2.10": "6_APPAREILLAGE",
  "Q2.10.a": agrement,
  "Q2.10.b": appareil,
});

const PAGE = "P2/convocation";

export const posees = (reponses: Reponses) =>
  (["Q2.10", "Q2.10.a", "Q2.10.b"] as const).filter(
    (id) => posee(PAGE, id, reponses) !== undefined,
  );

export const fait = (reponses: Reponses) => faits(reponses).fait_convocation;
