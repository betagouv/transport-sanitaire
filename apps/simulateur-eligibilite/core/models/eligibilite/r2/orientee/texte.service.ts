// Le texte du résultat pour les cinq issues qui n'ont pas de fiche patient :
// la caisse, l'établissement, la permission à la charge du patient, la
// convocation, et le transport à l'étranger. Une fonction pure, sans React.
//
// Tous les mots viennent du catalogue de l'éditeur, recopiés tels quels. Ce
// fichier choisit le scénario, puis range ses textes dans la page : il n'en
// écrit aucun.
// `factsReference` n'est pas repris : l'éditeur le dit phrase de démonstrateur,
// que le prescripteur ne doit pas lire comme des faits du dossier. Il lit ce
// que lisent les scénarios (`ce-que-lit-un-bloc.types.ts`).

import type { OrientedIssueId } from "../../cibles/issue.vo.ts";
import type {
  AffichageDuPrescripteur,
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
  /** Ce que lit le texte du prescripteur : ce que lisent ses scénarios. */
  static readonly LU = ScenariosDuPrescripteur.LU;

  /** Le texte de cette issue, pour cette trace. */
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
    return scenario?.whyTitle
      ? texteDUnScenario(issues[issue].title, scenario, scenario.whyTitle)
      : { ...SANS_TEXTE, titre: issues[issue].title };
  }

  /**
   * Le texte réduit aux sections que le catalogue montre (`REFERENTIEL/03`
   * §4.2, D08). Sans les raisons, il ne reste que le titre et l'introduction.
   */
  static selonLAffichage(
    texte: TexteDuPrescripteur,
    affichage: AffichageDuPrescripteur,
  ): TexteDuPrescripteur {
    const raisons = affichage.renderReasonPanels !== false;
    const actions = raisons && affichage.renderNextSteps !== false;
    const { titre, introduction, pourquoi, avertissement } = texte;
    const motifs = raisons ? texte.motifs : [];
    return {
      titre,
      ...(affichage.renderPractitionerIntro !== false &&
        introduction !== undefined && { introduction }),
      ...(raisons && pourquoi && { pourquoi }),
      questions: raisons ? texte.questions : [],
      actions: actions ? texte.actions : [],
      ...(raisons && avertissement !== undefined && { avertissement }),
      ...(motifs && { motifs }),
    };
  }
}

// ---- implémentation ----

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

// Aucun point : le titre seul. Un point : son scénario. Plusieurs : son
// introduction pour « plusieurs points », puis chaque scénario. Le titre
// compte les points, une fois chacun (point 27), et celui du pourquoi aussi,
// lu dans les clés communes de la caisse : aucun scénario n'en est la source
// (TS1017-16, REFERENTIEL/03).
function texteDesRaisons(
  issue: IssueDeLaCaisse,
  points: readonly ScenarioPrescripteur[],
): TexteDuPrescripteur {
  const [premier, deuxieme] = points;
  const { titles, whyTitles } = issue;
  if (!premier) return { ...SANS_TEXTE, titre: issue.title };
  if (!deuxieme) {
    return texteDUnScenario(titles.single, premier, whyTitles.single);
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

// « Titre : texte », ou plusieurs, numérotés « 1. … 2. … » sans espace entre
// eux : les seules marques que le catalogue met dans `whyText`. Une ligne vide
// y sépare deux paragraphes.
function elementsDuPourquoi(whyText: string): ElementDuPourquoi[] {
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
