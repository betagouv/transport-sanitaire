import { describe, expect, it } from "vitest";
import {
  afterLock,
  Cible,
  page,
  QuestionFactory,
  ReadingFactory,
} from "../../../core/socle";
import { Questionnaire } from "../../../core/socle/questionnaire-engine/questionnaire.vo";

type Questions = {
  adresse: string;
  precision: string;
  douleur: "oui" | "non";
  endroit: string;
  equipements: readonly ("fauteuil" | "brancard")[];
};

type Figees = { readonly urgence: Cible<boolean> };
type Cibles = Figees | undefined;

const given = new ReadingFactory<Questions, undefined, Figees>();

const question = new QuestionFactory<Questions, undefined, Cibles>();

const TOUJOURS = page("adresse", question.text("adresse", "Adresse"));

const SI_URGENCE = page(
  "urgence",
  question
    .text("precision", "Précision sur l'urgence")
    .mattersWhile(given.cible("urgence").isOui()),
);

const affichees = (urgence: boolean) =>
  new Questionnaire(
    afterLock({ id: "complement", title: "", pages: [TOUJOURS, SI_URGENCE] })
      .pages,
  )
    .readWith({}, { urgence: Cible.of(urgence) })
    .askedPages()
    .map((page) => page.id);

describe("condition d'une question sur les cibles", () => {
  it("pose la question quand la cible le demande", () => {
    expect(affichees(true)).toEqual(["adresse", "urgence"]);
  });

  it("ne la pose pas sinon", () => {
    expect(affichees(false)).toEqual(["adresse"]);
  });
});

const DOULEUR = page(
  "douleur",
  question
    .singleChoice("douleur", "Avez-vous mal ?")
    .possibleAnswers({ oui: "Oui", non: "Non" }),
  question
    .text("endroit", "Où ?")
    .appliesWhen(given.question("douleur").answer().is("oui")),
);

const repondu = (reponses: Record<string, string>) =>
  new Questionnaire([DOULEUR]).readWith(reponses).isComplete();

describe("pages auxquelles tout est répondu", () => {
  it("le sont quand chaque question posée a sa réponse", () => {
    expect(repondu({ douleur: "oui", endroit: "Au dos" })).toBe(true);
  });

  it("le sont sans réponse à une question qui ne se pose pas", () => {
    expect(repondu({ douleur: "non" })).toBe(true);
  });

  it("ne le sont pas tant qu'une question posée attend", () => {
    expect(repondu({ douleur: "oui" })).toBe(false);
  });

  it("ne le sont pas pour une réponse hors des réponses possibles", () => {
    expect(repondu({ douleur: "peut-être" })).toBe(false);
  });
});

const PAS_LES_DEUX = "Pas les deux ensemble.";

const EQUIPEMENTS = page(
  "equipements",
  question
    .multipleChoice("equipements", "Quels équipements ?")
    .possibleAnswers({ fauteuil: "Un fauteuil", brancard: "Un brancard" })
    .incompatible("fauteuil", "brancard", PAS_LES_DEUX),
);

describe("deux réponses incompatibles", () => {
  it("sont refusées, même saisies hors de l'écran", () => {
    const [posee] = new Questionnaire([EQUIPEMENTS])
      .readWith({ equipements: ["fauteuil", "brancard"] })
      .questionsOn(EQUIPEMENTS);

    expect(posee?.formatProblemsWith(["fauteuil", "brancard"])).toEqual([
      { kind: "stated", text: PAS_LES_DEUX },
    ]);
  });
});
