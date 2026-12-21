import type { OrientedIssueId } from "../../cibles/issue.vo.ts";
import type {
  AffichageDuPrescripteur,
  AucunTexte,
  CatalogueResultats,
  IssueDeLaCaisse,
  IssueEtranger,
  ScenarioPrescripteur,
} from "../textes/catalogue.types.ts";
import type { TraceDe } from "../textes/ce-que-lit-un-bloc.types.ts";
import { MotifFactory } from "../textes/motif.factory.ts";
import { SansBlancsDeTrop } from "../textes/sans-blancs-de-trop.service.ts";
import { ScenariosDuPrescripteur } from "../textes/scenarios-du-prescripteur.service.ts";
import type { ElementDuPourquoi, TexteDuPrescripteur } from "./texte.types.ts";

export class TexteOrientee {
  static readonly LU = ScenariosDuPrescripteur.LU;

  static page(
    catalogue: CatalogueResultats,
    issue: OrientedIssueId,
    trace: TraceDe<typeof TexteOrientee.LU>,
  ): TexteDuPrescripteur {
    if (issue === "ISSUE_DAP_ETRANGER_A_EXAMINER") {
      return texteDeLEtranger(catalogue.issues[issue]);
    }
    const { issues } = catalogue;
    const scenarios = ScenariosDuPrescripteur.de(issue, issues[issue], trace);
    if (issue === "ISSUE_CAISSE") {
      return texteDesRaisons(issues[issue], scenarios);
    }
    const [scenario] = scenarios;
    if (!scenario) return { ...SANS_TEXTE, titre: issues[issue].title };
    if (scenario.whyTitle) {
      return texteDUnScenario(issues[issue].title, scenario, scenario.whyTitle);
    }
    return {
      ...SANS_TEXTE,
      titre: issues[issue].title,
      introduction: scenario.intro,
      motifs: [MotifFactory.de(scenario)],
    };
  }

  static reduitAuxSectionsMontrees(
    texte: TexteDuPrescripteur,
    affichage: AffichageDuPrescripteur,
  ): TexteDuPrescripteur {
    const raisons = affichage.renderReasonPanels !== false;
    const actions = raisons && affichage.renderNextSteps !== false;
    const { titre, introduction, pourquoi, avertissement } = texte;
    const motifs = raisons ? texte.motifs : [];
    const introductionMontree =
      affichage.renderPractitionerIntro !== false || pourquoi === undefined;
    return {
      titre,
      ...(introductionMontree &&
        introduction !== undefined && { introduction }),
      ...(raisons && pourquoi && { pourquoi }),
      questions: raisons ? texte.questions : [],
      actions: actions ? texte.actions : [],
      ...(raisons && avertissement !== undefined && { avertissement }),
      ...(motifs && { motifs }),
    };
  }
}

const SANS_TEXTE = { questions: [], actions: [], motifs: [] } as const;

function texteDeLEtranger(issue: IssueEtranger): TexteDuPrescripteur {
  return {
    titre: issue.title,
    introduction: issue.intro,
    pourquoi: {
      titre: issue.whyTitle,
      elements: issue.whyItems.map(({ title, body }) => ({
        titre: title,
        paragraphes: paragraphesDe(body),
      })),
    },
    questions: issue.questions,
    actions: issue.actions,
    avertissement: issue.notice,
  };
}

function texteDUnScenario(
  titre: string,
  scenario: ScenarioPrescripteur,
  titreDuPourquoi: string,
): TexteDuPrescripteur {
  return {
    titre,
    introduction: scenario.intro,
    pourquoi: {
      titre: titreDuPourquoi,
      elements: elementsDuPourquoi(scenario.whyText),
    },
    questions: scenario.questions,
    actions: scenario.actions,
    motifs: [MotifFactory.de(scenario)],
  };
}

function texteDesRaisons(
  issue: IssueDeLaCaisse,
  points: readonly ScenarioPrescripteur[],
): TexteDuPrescripteur {
  const [premier, deuxieme] = points;
  const { titles, whyTitles } = issue;
  if (!premier) return { ...SANS_TEXTE, titre: issue.title };
  if (!deuxieme) {
    return texteDUnScenario(
      premier.prescriberTitle ?? titles.single,
      premier,
      whyTitles.single,
    );
  }
  return {
    titre: titles.multiple,
    introduction: issue.multipleIntro,
    pourquoi: {
      titre: whyTitles.multiple,
      elements: points.flatMap(({ whyText }) => elementsDuPourquoi(whyText)),
    },
    questions: points.flatMap(({ questions }) => questions),
    actions: sansDoublon(points.flatMap(({ actions }) => actions)),
    motifs: points.map((point) => MotifFactory.de(point)),
  };
}

function sansDoublon(textes: readonly string[]): string[] {
  return [...new Set(textes)];
}

function elementsDuPourquoi(whyText: AucunTexte | string): ElementDuPourquoi[] {
  if (whyText === undefined) return [];
  const texte = whyText.trim();
  const parties = texte.startsWith("1. ")
    ? texte.slice(3).split(/(?<=[.!?])\s*\d+\.\s+/)
    : [texte];
  return parties.map(titreEtParagraphes);
}

function titreEtParagraphes(partie: string): ElementDuPourquoi {
  const separation = partie.indexOf(" : ");
  if (separation < 0) return { paragraphes: paragraphesDe(partie) };
  return {
    titre: SansBlancsDeTrop.texte(partie.slice(0, separation)),
    paragraphes: paragraphesDe(partie.slice(separation + 3)),
  };
}

function paragraphesDe(texte: string): string[] {
  return texte
    .split(/\n\s*\n/)
    .map((paragraphe) => SansBlancsDeTrop.texte(paragraphe))
    .filter((paragraphe) => paragraphe !== "");
}
