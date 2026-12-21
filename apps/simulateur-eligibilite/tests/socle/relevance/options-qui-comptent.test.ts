import { describe, expect, it } from "vitest";
import {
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
import { Reads } from "../../../core/socle/questionnaire-engine";

type Questions = {
  motif: "consultation" | "sejour";
  situations: readonly ("hopital" | "etranger" | "autre" | "aucune")[];
  suite: "oui" | "non";
};
type Faits = { readonly etranger: Fait; readonly autre: Fait };

const given = new ReadingFactory<Questions, Faits>();
const question = new QuestionFactory<Questions, Faits>();

const FAITS = new FaitCatalogue<Faits>(
  ["etranger", "autre"],
  [
    unFait("etranger").vaut(
      given
        .question("situations")
        .answer()
        .checked("etranger")
        .compute((oui) =>
          oui ? Fait.oui("Lieu à l’étranger.") : Fait.non("Pas à l’étranger."),
        ),
    ),
    unFait("autre").vaut(
      given
        .question("situations")
        .answer()
        .checked("autre")
        .compute((oui) =>
          oui ? Fait.oui("Autre motif.") : Fait.non("Pas d’autre motif."),
        ),
    ),
  ],
);

const GRAPHE = new PublicodesGraphCompiler({
  etranger: { titre: "Lieu à l’étranger" },
  autre: { titre: "Autre motif" },
}).compile();

const MOTIF = question
  .singleChoice("motif", "Pour quoi ?")
  .possibleAnswers({ consultation: "Consultation", sejour: "Séjour" });
const SITUATIONS = question
  .multipleChoice("situations", "Quelles situations ?")
  .possibleAnswers({
    hopital: "Hospitalisation",
    etranger: "À l’étranger",
    autre: "Autre motif",
    aucune: "Aucune de ces situations",
  })
  .exclusive("aucune")
  .possibleAnswer("autre", (possibleAnswer) =>
    possibleAnswer.revealedBy(
      given.question("motif").answer().is("sejour"),
      "Signaler un autre motif",
    ),
  )
  .offersOnlyWhatMatters()
  .inconsistentWhen(
    given.question("situations").answer().checked("hopital"),
    "Une hospitalisation seule reste une alerte.",
  );
const SUITE = question
  .singleChoice("suite", "Une suite ?")
  .possibleAnswers({ oui: "Oui", non: "Non" });

const PAGES = [
  page("motif", MOTIF),
  page("situations", SITUATIONS),
  page("suite", SUITE),
];

const SUITE_LUE = given.question("suite").answer().reads;
const ETRANGER_LU = given.fait("etranger").reads;
const AUTRE_LU = given.fait("autre").reads;

function lire(
  reponses: Partial<Questions>,
  shown: Reads = Reads.union(SUITE_LUE, ETRANGER_LU),
) {
  const relevance = new Relevance({
    graph: GRAPHE,
    pages: PAGES,
    faits: { reads: FAITS.reads, imposed: [], of: () => ({}) },
    shown,
  });
  return new Questionnaire(PAGES, relevance).readWith(reponses);
}

function questionDe(reponses: Partial<Questions>, id: string, shown?: Reads) {
  const lue = lire(reponses, shown);
  const page = PAGES.find((candidate) =>
    candidate.questions.some((q) => q.id === id),
  );
  return page
    ? lue.questionsOn(page).find((candidate) => candidate.id === id)
    : undefined;
}

const options = (question: ReturnType<typeof questionDe>): readonly string[] =>
  question?.kind === "multiple choice"
    ? question.possibleAnswers.map(({ value }) => value)
    : [];

const exclusive = (question: ReturnType<typeof questionDe>) =>
  question?.kind === "multiple choice"
    ? question.exclusivePossibleAnswer?.value
    : undefined;

const revelees = (
  question: ReturnType<typeof questionDe>,
): readonly string[] =>
  question?.kind === "multiple choice"
    ? question.revealedPossibleAnswers.map(({ value }) => value)
    : [];

const toutesPosees = (reponses: Partial<Questions>, shown?: Reads) => {
  const lue = lire(reponses, shown);
  return lue
    .askedPages()
    .flatMap((page) => lue.questionsOn(page).map(({ id }) => id));
};

describe("une option qui compte", () => {
  it("ne propose pas celle que le graphe ne lit pas, et garde l'exclusive", () => {
    const situations = questionDe({ motif: "consultation" }, "situations");

    expect(options(situations)).toEqual(["etranger"]);
    expect(exclusive(situations)).toBe("aucune");
    expect(revelees(situations)).toEqual([]);
  });

  it("garde une option cochée même si le graphe ne la lit pas", () => {
    const situations = questionDe(
      { motif: "consultation", situations: ["hopital"] },
      "situations",
    );

    expect(options(situations)).toEqual(["hopital", "etranger"]);
    expect(exclusive(situations)).toBe("aucune");
  });

  it("une option dévoilée qui ne compte pas disparaît", () => {
    const situations = questionDe({ motif: "sejour" }, "situations");

    expect(options(situations)).toEqual(["etranger"]);
    expect(exclusive(situations)).toBe("aucune");
    expect(revelees(situations)).toEqual([]);
  });

  it("une option dévoilée qui compte reste derrière son action", () => {
    const situations = questionDe(
      { motif: "sejour" },
      "situations",
      Reads.union(SUITE_LUE, ETRANGER_LU, AUTRE_LU),
    );

    expect(options(situations)).toEqual(["etranger"]);
    expect(exclusive(situations)).toBe("aucune");
    expect(revelees(situations)).toEqual(["autre"]);
    expect(
      situations?.kind === "multiple choice"
        ? situations.revealedPossibleAnswers[0]?.revealedBy
        : undefined,
    ).toBe("Signaler un autre motif");
  });

  it("ne pose pas la question quand aucune option ne compte, et pose la suite", () => {
    const posees = toutesPosees(
      { motif: "consultation" },
      Reads.union(SUITE_LUE, given.question("motif").answer().reads),
    );

    expect(posees).toEqual(["motif", "suite"]);
  });
});
