import { describe, expect, it } from "vitest";
import { decisionEngine } from "../../../../core/models/eligibilite/cibles/evaluation";
import type {
  AcceptedIssueId,
  OrientedIssueId,
} from "../../../../core/models/eligibilite/cibles/issue.vo";
import { TexteAcceptee } from "../../../../core/models/eligibilite/r2/acceptee/texte.service";
import { TexteOrientee } from "../../../../core/models/eligibilite/r2/orientee/texte.service";
import type { Trace } from "../../../../core/models/eligibilite/r2/r2.types";
import { TexteRefusee } from "../../../../core/models/eligibilite/r2/refusee/texte.service";
import { SansBlancsDeTrop } from "../../../../core/models/eligibilite/r2/textes/sans-blancs-de-trop.service";
import { type Changements, faitsDuCas } from "../cibles/faits-de-l-oracle";
import DEMONSTRATION from "../cibles/scenarios-de-demonstration.json" with {
  type: "json",
};
import { catalogue } from "./acceptee/fiches-du-test";
import FIXTURE from "./textes-des-scenarios-de-demonstration.json" with {
  type: "json",
};

type Scenario = {
  readonly id: string;
  readonly issue: string;
  readonly template: string;
  readonly criteres: readonly number[];
  readonly permissionRepeated: boolean;
  readonly precisions: Trace["precisions"];
  readonly textes: unknown;
};

const SCENARIOS = FIXTURE.scenarios as readonly Scenario[];

type FaitsDeScenario = Readonly<
  Record<string, boolean | string | null | undefined>
>;

const FAITS = new Map<
  string,
  Readonly<Record<string, boolean | string | null | undefined>>
>(DEMONSTRATION.scenarios.map(({ id, faits }) => [id, faits]));

function carteDe({ id }: Scenario): string | undefined {
  if (id === "ISSUE_CAISSE--centre15") return "Article 80";
  if (id === "ISSUE_CAISSE--htnm") return "HTNM";
  if (id === "ISSUE_CAISSE--maternite-urgence") return "Engagement maternité";
  return undefined;
}

const EN_ATTENTE = SCENARIOS.flatMap((scenario) => {
  const carte = carteDe(scenario);
  return carte === undefined ? [] : ([[scenario.id, carte]] as const);
});
const comparables = SCENARIOS.filter(
  (scenario) => carteDe(scenario) === undefined,
).map((scenario) => [scenario.id, scenario] as const);

describe("les textes des scénarios de démonstration de l'éditeur", () => {
  it("sont 124 : les 128 actifs, moins les 4 écartés", () => {
    expect(SCENARIOS).toHaveLength(124);
  });

  for (const [id, carte] of EN_ATTENTE) it.todo(`${carte} · ${id}`);

  it.each(comparables)("%s", (_id, scenario) => {
    expect(texteDe(scenario)).toEqual(attenduDe(scenario));
  });
});

function attenduDe(scenario: Scenario): unknown {
  return sansBlancs(scenario.textes);
}

function sansBlancs(valeur: unknown): unknown {
  if (typeof valeur === "string") return SansBlancsDeTrop.texte(valeur);
  if (Array.isArray(valeur)) return valeur.map(sansBlancs);
  if (valeur === null || typeof valeur !== "object") return valeur;
  return Object.fromEntries(
    Object.entries(valeur).map(([cle, champ]) => [cle, sansBlancs(champ)]),
  );
}

function texteDe(scenario: Scenario): unknown {
  const trace = traceDe(scenario);
  if (scenario.template === "patient-positive") {
    const issue = scenario.issue as AcceptedIssueId;
    return fichePositive(TexteAcceptee.fiche(catalogue, trace, issue));
  }
  if (scenario.template === "patient-negative") {
    return ficheNegative(TexteRefusee.fiche(catalogue, trace));
  }
  const issue = scenario.issue as OrientedIssueId;
  return prescripteur(TexteOrientee.page(catalogue, issue, trace));
}

function traceDe(scenario: Scenario): Trace {
  const faits = faitsDuCas(changementsDe(scenario.id));
  return {
    cibles: decisionEngine.cibles(faits),
    faits,
    criteres: scenario.criteres,
    permissionRepeated: scenario.permissionRepeated,
    precisions: scenario.precisions,
  };
}

function changementsDe(id: string): Changements {
  const faits = FAITS.get(id) as FaitsDeScenario | undefined;
  if (!faits) throw new Error(`Scénario sans faits : ${id}`);
  return Object.fromEntries(
    Object.entries(faits).map(([fait, value]) => [fait, value ?? undefined]),
  );
}

type FichePositive = NonNullable<ReturnType<typeof TexteAcceptee.fiche>>;

function fichePositive(texte: FichePositive | undefined) {
  if (!texte) return undefined;
  const { consignes } = texte;
  return {
    title: texte.titreDuPatient,
    prescriberTitle: texte.titreDuPrescripteur,
    eligibility: texte.raison ?? null,
    cards: texte.cartes.map(({ retenue, titre, texte }) => ({
      selected: retenue,
      title: titre,
      text: texte,
    })),
    badges: pucesDe(texte).flatMap((puce) => puce.badges ?? []),
    instructions: {
      intro: consignes.introduction,
      subtitle: consignes.complement,
      steps: consignes.etapes.map(({ titre, blocs }) => ({
        title: titre,
        lines: lignesDe(blocs),
      })),
    },
    blueReminder: null,
    finance: texte.finance,
  };
}

type Blocs = FichePositive["consignes"]["etapes"][number]["blocs"];

const pucesDe = (texte: FichePositive) =>
  texte.consignes.etapes
    .flatMap(({ blocs }) => blocs)
    .flatMap((bloc) => (bloc.type === "liste" ? bloc.puces : []));

function lignesDe(blocs: Blocs): string[] {
  return blocs
    .flatMap((bloc) =>
      bloc.type === "paragraphe"
        ? bloc.texte.split("\n")
        : bloc.puces.map((puce) => puce.texte),
    )
    .map((ligne) => ligne.trim())
    .filter((ligne) => ligne !== "");
}

function ficheNegative(texte: ReturnType<typeof TexteRefusee.fiche>) {
  const { consignes } = texte;
  return {
    title: texte.titreDuPatient,
    prescriberTitle: texte.titreDuPrescripteur,
    eligibility: texte.raison,
    institutionalInformation: texte.informationInstitutionnelle,
    instructions: {
      title: consignes.titre,
      subtitle: consignes.sousTitre ?? null,
      lines: lignesDe(consignes.blocs),
    },
    finance: texte.finance,
  };
}

function prescripteur(texte: ReturnType<typeof TexteOrientee.page>) {
  return {
    prescriberTitle: texte.titre,
    practitionerIntro: texte.introduction ?? null,
    whyTitle: texte.pourquoi?.titre ?? null,
    whyItems: (texte.pourquoi?.elements ?? []).map(
      ({ titre, paragraphes }) => ({
        title: titre ?? null,
        body: paragraphes.join(" "),
      }),
    ),
    questions: texte.questions,
    actions: texte.actions,
    notice: texte.avertissement ?? null,
  };
}
