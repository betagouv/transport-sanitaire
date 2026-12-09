import {
  type CerfaDto,
  CerfaDtoService,
  type CerfaMapping,
} from "../../../socle/index.ts";
import type { IssueId } from "../cibles/noms.constants.ts";
import { given } from "../questions/reponses.ts";
import type { DtosDesDocuments, Support } from "./r3.types.ts";
import { VERS_LA_PMT } from "./s3138g.ts";
import { VERS_LA_DAP } from "./s3139h.ts";
import { VERS_LE_S3141 } from "./s3141.ts";

const SUPPORT = given.cible("cible_support_id");
const ISSUE = given.cible("cible_issue_id");

const DOCUMENTS = given.all({
  S3138g: lecture("S3138g", VERS_LA_PMT),
  S3139h: lecture("S3139h", VERS_LA_DAP),
  S3141: lecture("S3141", VERS_LE_S3141),
} satisfies Record<Support, unknown>);

const PRESCRIPTION = "Prescription préremplie";
const ACCORD_PREALABLE = "Demande d’accord préalable préremplie";

const DOCUMENTS_NOMMES: Partial<Record<IssueId, string>> = {
  ISSUE_PMT: PRESCRIPTION,
  ISSUE_S3141: PRESCRIPTION,
  ISSUE_DAP_SANS_URGENCE: ACCORD_PREALABLE,
  ISSUE_DAP_URGENCE_ATTESTEE: ACCORD_PREALABLE,
  ISSUE_DAP_ETRANGER_A_EXAMINER: "Demande d’examen préremplie",
};

const COMPLETER_LA_PRESCRIPTION = "Compléter la prescription";
const COMPLETER_L_ACCORD = "Compléter la demande d’accord préalable";

const BOUTONS: Partial<Record<IssueId, string>> = {
  ISSUE_PMT: COMPLETER_LA_PRESCRIPTION,
  ISSUE_S3141: COMPLETER_LA_PRESCRIPTION,
  ISSUE_DAP_SANS_URGENCE: COMPLETER_L_ACCORD,
  ISSUE_DAP_URGENCE_ATTESTEE: COMPLETER_L_ACCORD,
  ISSUE_DAP_ETRANGER_A_EXAMINER: "Compléter la demande d’examen",
};

export class R3 {
  static readonly lit = given.all({});

  static readonly valeurs = {
    S3138g: VERS_LA_PMT,
    S3139h: VERS_LA_DAP,
    S3141: VERS_LE_S3141,
  } satisfies { [Key in Support]: CerfaMapping<DtosDesDocuments[Key]> };

  static readonly document = SUPPORT.computeWith(
    DOCUMENTS,
    ({ value: support }, documents) =>
      support == null || support === "AUCUN" ? null : documents[support],
  );

  static readonly mesurees = { "Q3.5": "urgence_precision" };

  static readonly titre = ISSUE.compute(
    ({ value: issue }) => `${documentNomme(issue)} prête à imprimer`,
  );

  static readonly titreEnAttente = ISSUE.compute(({ value: issue }) =>
    documentNomme(issue),
  );

  static readonly boutonDeDepart = ISSUE.compute(
    ({ value: issue }) => (issue && BOUTONS[issue]) ?? null,
  );

  static readonly texte =
    "Le document est prêt à être imprimé. Complétez les données manquantes, faites-le signer puis remettez-le au patient.";
}

function documentNomme(issue: IssueId | null | undefined): string {
  return (issue && DOCUMENTS_NOMMES[issue]) || PRESCRIPTION;
}

function lecture(support: Support, mapping: CerfaMapping<CerfaDto>) {
  return SUPPORT.branch(
    [support],
    CerfaDtoService.readingRequiredByDocumentChoice(mapping, support),
  );
}
