import { describe, expect, it } from "vitest";
import {
  Cible,
  type DeclaredPage,
  Fait,
  FaitCatalogue,
  page,
  QuestionFactory,
  Questionnaire,
  ReadingFactory,
  Relevance,
  unFait,
} from "../../../core/socle";
import { PublicodesGraphCompiler } from "../../../core/socle/decision-engine/publicodes-graph-compiler.adapter";

type Questions = {
  boisson: "the" | "cafe";
  tranche: "1_NIVEAU_1" | "2_NIVEAU_2";
};
type Faits = { readonly tranche_boisson: Fait<string> };
type Cibles = { readonly cible_tranche: Cible<boolean> };

const given = new ReadingFactory<Questions, Faits, Cibles>();

const TRANCHE = given.question("tranche").answer();

const FAITS = new FaitCatalogue<Faits>(
  ["tranche_boisson"],
  [
    unFait("tranche_boisson").vaut(
      TRANCHE.compute((tranche) =>
        tranche.is("1_NIVEAU_1")
          ? Fait.valant("niveau_1", "Tranche 1.")
          : tranche.is("2_NIVEAU_2")
            ? Fait.valant("niveau_2", "Tranche 2.")
            : Fait.inconnu<string>("Aucune tranche."),
      ),
    ),
  ],
);

const GRAPHE = new PublicodesGraphCompiler({
  tranche_boisson: { titre: "Tranche de la boisson" },
  cible_tranche: { valeur: "tranche_boisson = 'niveau_1'" },
}).compile();

const question = new QuestionFactory<Questions, Faits, Cibles>({
  faits: FAITS,
  cibles: (faits) => ({
    cible_tranche: Cible.of(faits.tranche_boisson.value === "niveau_1"),
  }),
});

const BOISSON = question
  .singleChoice("boisson", "Quelle boisson ?")
  .possibleAnswers({ the: "Un thé", cafe: "Un café" });
const TRANCHE_QUESTION = question
  .singleChoice("tranche", "Quelle tranche ?")
  .possibleAnswers({
    "1_NIVEAU_1": "Tranche 1",
    "2_NIVEAU_2": "Tranche 2",
  })
  .appliesWhen(given.question("boisson").answer().is("the"))
  .shownUnder(BOISSON, "the");

const PAGES: readonly DeclaredPage<Questions, Cibles, Faits>[] = [
  page("boisson", BOISSON, TRANCHE_QUESTION),
];

function posees(reponses: Partial<Questions>) {
  const relevance = new Relevance({
    graph: GRAPHE,
    pages: PAGES,
    faits: {
      reads: FAITS.reads,
      imposed: [],
      of: (validated) => FAITS.read(validated),
    },
    shown: given.cible("cible_tranche").reads,
  });
  const read = new Questionnaire(PAGES, relevance).readWith(reponses);
  return read
    .askedPages()
    .flatMap((each) => read.questionsOn(each).map(({ id }) => id));
}

describe("un panneau sous une case avec la pertinence active", () => {
  it("reste posé quand sa réponse passe par un fait à valeurs", () => {
    expect(posees({ boisson: "the" })).toEqual(["boisson", "tranche"]);
    expect(posees({ boisson: "the", tranche: "1_NIVEAU_1" })).toEqual([
      "boisson",
      "tranche",
    ]);
  });

  it("ne se pose pas sous une autre case", () => {
    expect(posees({ boisson: "cafe" })).toEqual(["boisson"]);
  });
});
