import { describe, expect, it } from "vitest";
import type { Cible, Fait } from "../../../core/socle";
import { page, QuestionFactory, ReadingFactory } from "../../../core/socle";
import { LocalDateTime } from "../../../core/socle/questionnaire-engine/conditions/local-date-time.vo";
import type { Context } from "../../../core/socle/questionnaire-engine/conditions/reading.vo";
import type {
  Answers,
  Page,
} from "../../../core/socle/questionnaire-engine/question/question.types";
import { Questionnaire } from "../../../core/socle/questionnaire-engine/questionnaire.vo";

type Questions = {
  boisson: "the" | "cafe" | "eau";
  taille: "petit" | "grand";
  livraison: string;
  accompagnements: readonly ("lait" | "sucre")[];
};
type Faits = { readonly chaude: Fait };
type Cibles = { readonly cible_sucre: Cible<boolean> };

const given = new ReadingFactory<Questions, Faits, Cibles>();

const question = new QuestionFactory<Questions>();

const chaude = given.question("boisson").answer().isOneOf("the", "cafe");
const grand = given.question("taille").answer().is("grand");
const livree = given.question("livraison").answer().toDate();

function lecture(pages: readonly Page[], answers: Answers): Context {
  const { validated } = new Questionnaire(pages).readWith(answers);
  return {
    answer: validated.reading(),
    fait: () => undefined,
    cible: () => undefined,
    cibleAssuming: () => undefined,
    today: () => LocalDateTime.parse("2026-10-27"),
  };
}

describe("ce que lit une condition", () => {
  it("une réponse lit sa question", () => {
    expect(chaude.reads).toEqual({
      questions: ["boisson"],
      wholeQuestions: ["boisson"],
      presenceQuestions: [],
      options: [],
      faits: [],
      cibles: [],
    });
  });

  it("une réponse possible lit la question et sa valeur", () => {
    expect(grand.reads).toEqual({
      questions: ["taille"],
      wholeQuestions: [],
      presenceQuestions: [],
      options: [{ question: "taille", possibleAnswer: "grand" }],
      faits: [],
      cibles: [],
    });
    const cochee = given.question("accompagnements").answer().checked("sucre");
    expect(cochee.reads.options).toEqual([
      { question: "accompagnements", possibleAnswer: "sucre" },
    ]);
    const offerte = given.question("boisson").answer().offered("the");
    expect(offerte.reads.options).toEqual([
      { question: "boisson", possibleAnswer: "the" },
    ]);
  });

  it("la présence et la validation lisent la question à part", () => {
    const answer = given.question("boisson").answer();
    for (const condition of [
      answer.isPresent(),
      answer.isMissing(),
      answer.isValidated(),
    ]) {
      expect(condition.reads).toEqual({
        questions: ["boisson"],
        wholeQuestions: [],
        presenceQuestions: ["boisson"],
        options: [],
        faits: [],
        cibles: [],
      });
    }
  });

  it("une composition lit ce que lisent ses parties, chaque chose une fois", () => {
    const composee = chaude
      .and(grand.or(given.fait("chaude").isOui()))
      .not()
      .or(given.cible("cible_sucre").isInconnue().and(chaude));
    expect(composee.reads).toEqual({
      questions: ["boisson", "taille"],
      wholeQuestions: ["boisson"],
      presenceQuestions: [],
      options: [{ question: "taille", possibleAnswer: "grand" }],
      faits: ["chaude"],
      cibles: ["cible_sucre"],
    });
  });

  it("une date et une valeur calculée lisent ce qu'elles reprennent", () => {
    const bientot = livree.isBefore(given.today().plusDays(2));
    const longue = given
      .question("livraison")
      .answer()
      .compute(({ value }) => String(value ?? "").length > 10);
    expect(bientot.reads.questions).toEqual(["livraison"]);
    expect(longue.reads.questions).toEqual(["livraison"]);
    expect(longue.reads.wholeQuestions).toEqual(["livraison"]);
  });

  it("une valeur calculée sur deux autres lit les deux", () => {
    const meme = given
      .question("boisson")
      .answer()
      .computeWith(
        given.question("taille").answer(),
        (boisson, taille) => boisson.value === taille.value,
      );
    expect(meme.reads.questions).toEqual(["boisson", "taille"]);
  });

  it("des valeurs nommées lisent ce que lisent leurs parties", () => {
    const commande = given.all({ chaude, sucre: given.cible("cible_sucre") });
    expect(commande.reads).toEqual({
      questions: ["boisson"],
      wholeQuestions: ["boisson"],
      presenceQuestions: [],
      options: [],
      faits: [],
      cibles: ["cible_sucre"],
    });
  });
});

describe("answer() dans un fait", () => {
  const COMMANDE = [
    page(
      "commande",
      question
        .singleChoice("taille", "Quelle taille ?")
        .possibleAnswers({ petit: "Petit", grand: "Grand" }),
      question
        .singleChoice("boisson", "Quelle boisson ?")
        .possibleAnswers({ the: "Un thé", cafe: "Un café", eau: "De l'eau" }),
    ),
  ] as Page[];

  it("lit la réponse validée", () => {
    const validees = lecture(COMMANDE, { taille: "petit", boisson: "the" });
    expect(chaude.in(validees)).toBe(true);
    expect(chaude.and(grand).in(validees)).toBe(false);
    expect(chaude.and(grand.not()).in(validees)).toBe(true);
  });

  it("ne lit pas une réponse après une question qui attend la sienne", () => {
    expect(chaude.in(lecture(COMMANDE, { boisson: "the" }))).toBe(false);
  });

  it("donne chaque valeur nommée sous son nom", () => {
    const validees = lecture(COMMANDE, { taille: "grand", boisson: "eau" });
    const commande = given
      .all({ chaude, grand })
      .compute(({ chaude, grand }) => ({ chaude, grand }));
    expect(commande.in(validees)).toEqual({ chaude: false, grand: true });
  });
});

describe("les dates", () => {
  const LIVRAISON = [
    page("livraison", question.date("livraison", "Quand livrer ?")),
  ] as Page[];
  const le = (livraison: string) => lecture(LIVRAISON, { livraison });

  it("se comparent au jour, décalé ou non", () => {
    expect(livree.isAfter(given.today()).in(le("2026-10-28"))).toBe(true);
    expect(livree.isBefore(given.today()).in(le("2026-10-28"))).toBe(false);
    const demain = given.today().plusDays(1);
    expect(livree.isAtOrBefore(demain).in(le("2026-10-28"))).toBe(true);
    expect(livree.isAtOrBefore(demain).in(le("2026-10-29"))).toBe(false);
  });

  it("illisibles, donnent « non » à toute comparaison", () => {
    for (const illisible of [lecture(LIVRAISON, {}), le("28/10/2026")]) {
      expect(livree.isAfter(given.today()).in(illisible)).toBe(false);
      expect(livree.isBefore(given.today()).in(illisible)).toBe(false);
      expect(livree.isAtOrBefore(given.today()).in(illisible)).toBe(false);
      expect(given.today().isBefore(livree).in(illisible)).toBe(false);
    }
  });
});
