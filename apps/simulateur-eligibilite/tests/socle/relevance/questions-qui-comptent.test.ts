import { describe, expect, it } from "vitest";
import {
  type Cible,
  type DeclaredPage,
  type Fait,
  FaitCatalogue,
  page,
  QuestionFactory,
  Questionnaire,
  ReadingFactory,
  Relevance,
  unFait,
} from "../../../core/socle";
import { PublicodesGraphCompiler } from "../../../core/socle/decision-engine/publicodes-graph-compiler.adapter";

describe("les questions qui comptent", () => {
  it("pose la distance quand la taille peut encore se poser", () => {
    expect(posees({ motif: "sejour" })).toEqual([
      "motif",
      "distance",
      "entree",
    ]);
  });

  it("saute la distance quand la taille ne peut plus se poser", () => {
    expect(posees({ motif: "consultation" })).toEqual(["motif"]);
  });

  it("pose une question toujours posée, même si rien ne la lit", () => {
    const pages = [...PAGES, page("remarque", REMARQUE.alwaysAsked())];
    const reponses = { motif: "consultation" } as const;

    expect(posees(reponses, pages)).toEqual(["motif", "remarque"]);
  });

  it("juge une place suivante à son propre rang", () => {
    const premiere = page("distance", DISTANCE.appliesWhen(CONSULTATION));
    const suivante = page("encore", DISTANCE.unlessAskedBefore());
    const motif = page("motif", MOTIF);
    const entree = page("entree", ENTREE);
    const taille = page("taille", TAILLE);
    const reponses = { motif: "sejour", entree: true } as const;

    expect(
      posees(reponses, [motif, premiere, entree, suivante, taille]),
    ).toEqual(["motif", "entree", "distance", "taille"]);
    expect(
      posees({ ...reponses, taille: "petit" }, [
        motif,
        premiere,
        entree,
        taille,
        suivante,
      ]),
    ).toEqual(["motif", "entree", "taille"]);
  });
});

describe("une question que le graphe masque", () => {
  const SEJOUR = {
    motif: "sejour",
    distance: "loin",
    entree: true,
    taille: "grand",
  } as const;

  it("garde sa réponse quand une autre page la masque", () => {
    const apres = lire(SEJOUR).commit(PAGE_DU_MOTIF, { motif: "consultation" });

    expect(apres).toEqual({ motif: "consultation", distance: "loin" });
  });

  it("la retrouve quand elle compte de nouveau", () => {
    const masquee = lire(SEJOUR).commit(PAGE_DU_MOTIF, {
      motif: "consultation",
    });

    const reposee = lire(masquee).commit(PAGE_DU_MOTIF, { motif: "sejour" });

    expect(reposee).toEqual({ motif: "sejour", distance: "loin" });
  });

  it("garde sa réponse dans le brouillon de sa page", () => {
    const trajet = page("trajet", MOTIF, DISTANCE);
    const pages = [trajet, page("entree", ENTREE), page("taille", TAILLE)];

    const brouillon = lire({}, pages).answerOn(
      trajet,
      { motif: "sejour", distance: "loin" },
      "motif",
      "consultation",
    );

    expect(brouillon).toEqual({ motif: "consultation", distance: "loin" });
  });
});

type Questions = {
  motif: "consultation" | "sejour";
  distance: "pres" | "loin";
  entree: boolean;
  taille: "petit" | "grand";
  remarque: "oui" | "non";
};
type Faits = { readonly rien: Fait };
type Cibles = Record<string, Cible<boolean>>;
type AnyPage = DeclaredPage<Questions, Cibles, Faits>;

const given = new ReadingFactory<Questions, Faits, Cibles>();

const FAITS = new FaitCatalogue<Faits>(
  ["rien"],
  [unFait("rien").sinon("Aucune question ne le dit.")],
);

const question = new QuestionFactory<Questions, Faits, Cibles>({
  faits: FAITS,
  cibles: () => ({}),
});

const MOTIF = question
  .singleChoice("motif", "Pour quoi ?")
  .possibleAnswers({ consultation: "Une consultation", sejour: "Un séjour" });
const DISTANCE = question
  .singleChoice("distance", "À quelle distance ?")
  .possibleAnswers({ pres: "Près", loin: "Loin" });
const ENTREE = question
  .checkbox("entree", "Une entrée ?", "Oui")
  .appliesWhen(given.question("motif").answer().is("sejour"));
const TAILLE = question
  .singleChoice("taille", "Quelle taille ?")
  .possibleAnswers({ petit: "Petit", grand: "Grand" })
  .appliesWhen(given.question("entree").answer().is(true))
  .possibleAnswer("grand", (possibleAnswer) =>
    possibleAnswer.offeredWhen(given.question("distance").answer().is("loin")),
  );
const CONSULTATION = given.question("motif").answer().is("consultation");
const REMARQUE = question
  .singleChoice("remarque", "Une remarque ?")
  .possibleAnswers({ oui: "Oui", non: "Non" });

const PAGE_DU_MOTIF = page("motif", MOTIF);
const PAGES: readonly AnyPage[] = [
  PAGE_DU_MOTIF,
  page("distance", DISTANCE),
  page("entree", ENTREE),
  page("taille", TAILLE),
];

function posees(
  reponses: Partial<Questions>,
  pages: readonly AnyPage[] = PAGES,
) {
  const read = lire(reponses, pages);
  return read
    .askedPages()
    .flatMap((each) => read.questionsOn(each).map(({ id }) => id));
}

function lire(reponses: Partial<Questions>, pages: readonly AnyPage[] = PAGES) {
  const relevance = new Relevance({
    graph: new PublicodesGraphCompiler({ rien: { titre: "Rien" } }).compile(),
    pages,
    faits: { reads: FAITS.reads, imposed: [], of: () => ({}) },
    shown: given.question("taille").answer().reads,
  });
  return new Questionnaire(pages, relevance).readWith(reponses);
}
