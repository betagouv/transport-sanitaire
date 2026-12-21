import { describe, expect, it } from "vitest";
import { TEXTE_MEDICAL } from "../../../../core/models/eligibilite/r3/rubriques/texte-medical.rubrique";
import { SEEDS } from "../../../../core/models/eligibilite/seeds-catalogue";
import { donnees, PMT, type Reponses } from "./reponses-du-cerfa";

describe("le texte médical de chaque seed qui ouvre la PMT ou la DAP", () => {
  const seeds = SEEDS.filter(({ expected }) =>
    ["S3138g", "S3139h"].includes(String(expected.cible_support_id)),
  ).map(({ id }) => id);

  it.each(seeds)("%s : ni crochet, ni accolade, ni nom de règle", (id) => {
    const { elements_medicaux } = texte(avecLaP3DeLaPmt(id));

    expect(`${elements_medicaux}`).not.toMatch(
      /[[\]{}]|cible_|fait_|ISSUE_|null|NaN/,
    );
  });
});

function texte(reponses: Reponses) {
  const context = donnees(reponses);
  return {
    elements_medicaux: TEXTE_MEDICAL.elements_medicaux.in(context),
  };
}

function avecLaP3DeLaPmt(id: string): Reponses {
  const seed = SEEDS.find((candidate) => candidate.id === id);
  const complement = Object.entries(PMT).filter(([question]) =>
    question.startsWith("Q3."),
  );
  return {
    ...(seed?.answers as Reponses),
    ...Object.fromEntries(complement),
  };
}
