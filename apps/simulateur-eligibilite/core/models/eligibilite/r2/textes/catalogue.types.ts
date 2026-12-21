export type AucunTexte = undefined;

export type AucunScenario = undefined;

export type CatalogueResultats = {
  readonly schema: string;
  readonly packageVersion: string;
  readonly modelSha256: string;
  readonly sourceDate: string;
  readonly patientSheetIntro: string;
  readonly patientFeedback: { readonly text: string; readonly email: string };
  readonly issues: {
    readonly ISSUE_PMT: IssuePositive;
    readonly ISSUE_DAP_SANS_URGENCE: IssueDAccordPrealable;
    readonly ISSUE_DAP_URGENCE_ATTESTEE: IssueDAccordPrealable;
    readonly ISSUE_S3141: IssuePositive & {
      readonly permissionPhrases: readonly Texte[];
      readonly permissionAdministrative: readonly Texte[];
    };
    readonly ISSUE_CAISSE: IssueDeLaCaisse;
    readonly ISSUE_ETABLISSEMENT: IssuePrescripteur;
    readonly ISSUE_PERMISSION_PATIENT: IssuePrescripteur;
    readonly ISSUE_CONVOCATION: IssuePrescripteur;
    readonly ISSUE_NON_ELIGIBLE: IssueNegative;
    readonly ISSUE_DAP_ETRANGER_A_EXAMINER: IssueEtranger;
  };
  readonly badges: {
    readonly criteria: Readonly<Record<string, readonly string[]>>;
    readonly nonShared: string;
    readonly bariatriqueParNiveau: Readonly<Record<string, string>>;
  };
};

export type TexteCode = {
  readonly id: string;
  readonly codes: readonly string[];
  readonly text: string;
};

type Texte = { readonly id: string; readonly text: string };
type Extra = { readonly code: string; readonly text: string };
export type Bloc = { readonly title: string; readonly text: string };
type Intro = { readonly title: string; readonly subtitle: string };

type Carte = {
  readonly id: string;
  readonly criteria: readonly number[];
  readonly mode: string;
  readonly nonShared: boolean;
  readonly bari: boolean;
  readonly title: string;
  readonly text: string;
};

export type IssuePositive = {
  readonly titles: Readonly<Record<string, string>>;
  readonly prescriberTitles: readonly string[];
  readonly contexts: readonly TexteCode[];
  readonly contextExtras: readonly Extra[];
  readonly dapPhrases: readonly TexteCode[];
  readonly administrativeBases: readonly TexteCode[];
  readonly administrativeExtras: readonly Extra[];
  readonly administrativeDap: readonly TexteCode[];
  readonly modus: readonly {
    readonly mode: string;
    readonly alsoFor: readonly string[];
    readonly text: string;
    readonly particularities: string;
  }[];
  readonly cards: readonly Carte[];
  readonly fixedCards: readonly Bloc[];
  readonly cardPrefixes: Readonly<Record<string, string>>;
  readonly lexicon: {
    readonly hospitalisation: readonly Texte[];
    readonly atmp: readonly Texte[];
    readonly other?: readonly {
      readonly name: string;
      readonly text: string;
    }[];
  };
  readonly administrativeLexicon?: Pick<
    IssuePositive["lexicon"],
    "hospitalisation" | "atmp"
  >;
  readonly finance: Bloc;
  readonly blueReminder: null;
};

type IssueDAccordPrealable = IssuePositive & {
  readonly intro: Intro;
  readonly suppressCardsAndStepsForLine: boolean;
};

export type IssuePrescripteur = AffichageDuPrescripteur & {
  readonly type: string;
  readonly title: string;
  readonly scenarios: readonly ScenarioPrescripteur[];
};

export type AffichageDuPrescripteur = {
  readonly renderPractitionerIntro?: boolean;
  readonly renderNextSteps?: boolean;
  readonly renderFacts?: boolean;
  readonly renderReasonPanels?: boolean;
};

export type IssueDeLaCaisse = IssuePrescripteur & {
  readonly multipleIntro: string;
  readonly titles: { readonly single: string; readonly multiple: string };
  readonly whyTitles: { readonly single: string; readonly multiple: string };
};

type PreuveNonDemandee = null;

export type ScenarioPrescripteur = {
  readonly id: string;
  readonly label?: string;
  readonly intro: string;
  readonly whyTitle?: string;
  readonly whyText?: string;
  readonly prescriberTitle?: string;
  readonly sourceKeys: readonly string[];
  readonly reason: string;
  readonly actions: readonly string[];
  readonly params?: Readonly<
    Partial<Record<string, string | PreuveNonDemandee>>
  >;
  readonly inactive?: boolean;
  readonly codes?: readonly string[];
  readonly questions: readonly string[];
};

export type IssueNegative = {
  readonly type: string;
  readonly title: string;
  readonly prescriberTitle: string;
  readonly reasons: readonly {
    readonly id: string;
    readonly condition: string;
    readonly priority: number;
    readonly text: string;
    readonly reason: string;
    readonly inactive: boolean;
    readonly variants?: Readonly<Partial<Record<string, string>>>;
  }[];
  readonly institutionalInformation: {
    readonly title: string;
    readonly items: readonly string[];
  };
  readonly instructions: {
    readonly intro: Intro;
    readonly body: string;
    readonly steps: readonly string[];
  };
  readonly finance: Bloc;
};

export type IssueEtranger = AffichageDuPrescripteur & {
  readonly type: string;
  readonly title: string;
  readonly intro: string;
  readonly whyTitle: string;
  readonly whyItems: readonly {
    readonly title: string;
    readonly body: string;
  }[];
  readonly questions: readonly string[];
  readonly actions: readonly string[];
  readonly notice: string;
  readonly completeLabel: string;
  readonly support: string;
  readonly financeur: string;
  readonly reason: string;
  readonly publicationReview: string;
};
