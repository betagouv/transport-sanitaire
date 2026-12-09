import type { ValueOf } from "../../../socle/index.ts";
import {
  ACCEPTED_ISSUES,
  Issue,
  ORIENTED_ISSUES,
  REFUSED_ISSUES,
} from "../cibles/issue.vo.ts";
import { dansLeCircuit } from "../questions/p2/conditions/dans-le-circuit.condition.ts";
import { given } from "../questions/reponses.ts";
import { PRECISIONS_DE_LA_FICHE_POSITIVE } from "./acceptee/precisions.constants.ts";
import { TexteAcceptee } from "./acceptee/texte.service.ts";
import { PRECISIONS_DU_PRESCRIPTEUR } from "./orientee/precisions.constants.ts";
import { TexteOrientee } from "./orientee/texte.service.ts";
import type {
  DemandeLeCatalogue,
  FeuilleDuPatient,
  ResultatR2,
} from "./r2.types.ts";
import { PRECISIONS_DE_LA_FICHE_NEGATIVE } from "./refusee/precisions.constants.ts";
import { TexteRefusee } from "./refusee/texte.service.ts";
import type { CatalogueResultats } from "./textes/catalogue.types.ts";
import { CeQueLitUnBlocFactory } from "./textes/ce-que-lit-un-bloc.factory.ts";
import type { TraceDe } from "./textes/ce-que-lit-un-bloc.types.ts";
import { PrecisionsFactory } from "./textes/precisions.factory.ts";
import type { Precisions } from "./textes/precisions.types.ts";

export type Lecture = { readonly reading: LuParR2 };

export class R2 {
  static get lit(): typeof LU_PAR_R2 {
    return LU_PAR_R2;
  }

  static async catalogue(): Promise<CatalogueResultats> {
    const { CATALOGUE } = await import("./textes/catalogue.constants.ts");
    return CATALOGUE;
  }

  static async calcul(reading: Lecture["reading"]): Promise<ResultatR2> {
    const r2 = R2.of({ reading });
    return r2.sansCatalogue ?? r2.resultat(await R2.catalogue());
  }

  static of(lecture: Lecture): R2 {
    return new R2(lecture);
  }

  private readonly lecture: Lecture;

  private constructor(lecture: Lecture) {
    this.lecture = lecture;
  }

  get trace(): TraceDe<typeof LU_PAR_LES_CAS> {
    const { textes, reponses } = this.lecture.reading;
    return { ...textes, ...reponses };
  }

  get sansCatalogue(): ResultatR2 | DemandeLeCatalogue {
    const choix = this.choix();
    return choix instanceof Issue ? undefined : choix;
  }

  resultat(catalogue: CatalogueResultats): ResultatR2 {
    const choix = this.choix();
    return choix instanceof Issue ? this.deLIssue(choix, catalogue) : choix;
  }

  private choix(): ResultatR2 | Issue {
    const { dansLeCircuit, issue } = this.lecture.reading;
    if (!dansLeCircuit) return ORIENTATION_PENITENTIAIRE;
    return Issue.of(issue) ?? SANS_ISSUE;
  }

  private deLIssue(issue: Issue, catalogue: CatalogueResultats): ResultatR2 {
    const { trace } = this;
    if (issue.isAccepted()) {
      const fiche = TexteAcceptee.fiche(catalogue, trace, issue.id);
      if (!fiche) return SANS_MODE;
      return {
        cas: "acceptée",
        issue: issue.id,
        fiche,
        feuille: feuille(catalogue),
      };
    }
    if (issue.isOriented()) {
      const { id } = issue;
      const texte = TexteOrientee.page(catalogue, id, trace);
      const page = TexteOrientee.reduitAuxSectionsMontrees(
        texte,
        catalogue.issues[id],
      );
      return { cas: "orientée", issue: id, page };
    }
    const fiche = TexteRefusee.fiche(catalogue, trace);
    return { cas: "refusée", fiche, feuille: feuille(catalogue) };
  }
}

type LuParR2 = ValueOf<typeof LU_PAR_R2>;

const ISSUE = given.cible("cible_issue_id");

const REPETITION = given
  .question("Q2.8.5")
  .answer()
  .compute((repetition): { permissionRepeated?: boolean } => {
    if (repetition.is("1_OUI")) return { permissionRepeated: true };
    if (repetition.is("2_NON")) return { permissionRepeated: false };
    return {};
  });

const PARTIE_TERRESTRE = given
  .question("Q2.3.2.terrestre")
  .answer()
  .compute((terrestre): { partieTerrestre?: boolean } => {
    if (terrestre.is("1_OUI")) return { partieTerrestre: true };
    if (terrestre.is("2_NON")) return { partieTerrestre: false };
    return {};
  });

const PRECISIONS = given
  .all({
    acceptee: ISSUE.branch(ACCEPTED_ISSUES, PRECISIONS_DE_LA_FICHE_POSITIVE),
    refusee: ISSUE.branch(REFUSED_ISSUES, PRECISIONS_DE_LA_FICHE_NEGATIVE),
    orientee: ISSUE.branch(ORIENTED_ISSUES, PRECISIONS_DU_PRESCRIPTEUR),
  })
  .compute(
    ({ acceptee, refusee, orientee }): Precisions => ({
      ...acceptee,
      ...refusee,
      ...orientee,
    }),
  );

const LU_DES_REPONSES = given
  .all({
    criteres: given
      .question("Q1.2")
      .answer()
      .compute((aides) =>
        aides
          .checkedBoxes()
          .map((possibleAnswer) => Number.parseInt(possibleAnswer, 10)),
      ),
    repetition: REPETITION,
    terrestre: PARTIE_TERRESTRE,
    sejourReel: PrecisionsFactory.SEJOUR_REEL,
    precisions: PRECISIONS,
  })
  .compute(({ criteres, repetition, terrestre, sejourReel, precisions }) => ({
    criteres,
    ...repetition,
    ...terrestre,
    ...(sejourReel && { sejourReel: true as const }),
    precisions,
  }));

const LU_PAR_LES_CAS = CeQueLitUnBlocFactory.lecture(
  {},
  ISSUE.branch(ACCEPTED_ISSUES, TexteAcceptee.LU),
  ISSUE.branch(REFUSED_ISSUES, TexteRefusee.LU),
  ISSUE.branch(ORIENTED_ISSUES, TexteOrientee.LU),
);

const LU_PAR_R2 = given.all({
  dansLeCircuit,
  issue: ISSUE,
  textes: LU_PAR_LES_CAS,
  reponses: LU_DES_REPONSES,
});

const SANS_ISSUE: ResultatR2 = { cas: "sans issue" };

const SANS_MODE: ResultatR2 = { cas: "sans mode" };

const ORIENTATION_PENITENTIAIRE: ResultatR2 = {
  cas: "hors circuit",
  titre: "Ce retour relève de l’organisation pénitentiaire",
  texte:
    "Ce déplacement a été identifié comme exclusivement administratif, sans indication médicale de transport. Rapprochez-vous de l’administration pénitentiaire pour organiser le déplacement.",
};

function feuille({
  patientSheetIntro,
  patientFeedback,
}: CatalogueResultats): FeuilleDuPatient {
  return {
    introduction: patientSheetIntro,
    avis: { texte: patientFeedback.text, courriel: patientFeedback.email },
  };
}
