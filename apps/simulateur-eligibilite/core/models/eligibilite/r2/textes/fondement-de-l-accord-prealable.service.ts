import type { Cibles } from "../../cibles/noms.constants.ts";
import { given } from "../../questions/reponses.ts";
import type {
  AucunTexte,
  IssuePositive,
  TexteCode,
} from "./catalogue.types.ts";
import { CeQueLitUnBlocFactory } from "./ce-que-lit-un-bloc.factory.ts";
import type { TraceDe } from "./ce-que-lit-un-bloc.types.ts";
import { ContexteDuResultat } from "./contexte-du-resultat.service.ts";
import { LexiqueDuTexte } from "./lexique-du-texte.service.ts";
import { MotifFactory } from "./motif.factory.ts";
import type { Motif } from "./motif.types.ts";

export type FondementDeLAccord = {
  readonly raison: string | undefined;
  readonly motifAdministratif: string | undefined;
  readonly motifs: readonly Motif[];
};

const MOTIFS = [
  ["L", "cible_dap_motif_longue_distance"],
  ["S", "cible_dap_motif_serie"],
  ["V", "cible_dap_motif_avion_bateau"],
  ["C", "cible_dap_motif_camsp_cmpp"],
  ["N", "cible_dap_motif_engagement_maternite"],
] as const satisfies readonly (readonly [string, keyof Cibles])[];

export class FondementDeLAccordPrealable {
  static readonly LU_PAR_LES_MOTIFS = CeQueLitUnBlocFactory.lecture({
    cibles: given.cibles(...MOTIFS.map(([, cible]) => cible)),
  });

  static readonly LU = CeQueLitUnBlocFactory.lecture(
    {
      faits: given.faits(
        "fait_convocation",
        "fait_permission",
        "fait_permission_mineur_admissible",
      ),
    },
    ContexteDuResultat.LU_PAR_LES_CODES,
    FondementDeLAccordPrealable.LU_PAR_LES_MOTIFS,
    LexiqueDuTexte.LU,
  );

  static codes(
    cibles: TraceDe<
      typeof FondementDeLAccordPrealable.LU_PAR_LES_MOTIFS
    >["cibles"],
  ): readonly string[] {
    return MOTIFS.filter(([, cible]) => cibles[cible].isOui()).map(
      ([code]) => code,
    );
  }

  static de(issue: IssuePositive, trace: LuParLeFondement): FondementDeLAccord {
    const contexte = ContexteDuResultat.motifExact(
      issue.contexts,
      ContexteDuResultat.codes(trace),
    );
    const justification = ContexteDuResultat.motifExact(
      issue.dapPhrases,
      FondementDeLAccordPrealable.codes(trace.cibles),
    );
    const raison = raisonDeLAccord(issue, trace, [contexte, justification]);
    const motif = motifDeLAccord(issue, trace);
    return {
      raison: raison && LexiqueDuTexte.texte(issue, trace, raison),
      motifAdministratif: motif && LexiqueDuTexte.texte(issue, trace, motif),
      motifs: affiches(contexte, justification),
    };
  }
}

type LuParLeFondement = TraceDe<typeof FondementDeLAccordPrealable.LU>;

const SANS_COMPLEMENT = "un transport";

type Choisi = TexteCode | undefined;

function raisonDeLAccord(
  issue: IssuePositive,
  trace: LuParLeFondement,
  [contexte, justification]: readonly [Choisi, Choisi],
): string | AucunTexte {
  const raison = [
    contexte?.text,
    ...complements(issue.contextExtras, trace),
    justification?.text,
  ]
    .filter((texte) => texte)
    .join(" ");
  return raison === "" ? undefined : raison;
}

function affiches(...motifs: readonly Choisi[]): Motif[] {
  return motifs
    .filter(
      (motif): motif is TexteCode => motif !== undefined && motif.text !== "",
    )
    .map((motif) => MotifFactory.de(motif));
}

function motifDeLAccord(
  issue: IssuePositive,
  trace: LuParLeFondement,
): string | AucunTexte {
  const codes = ContexteDuResultat.codes(trace);
  const base = ContexteDuResultat.motifExact(
    issue.administrativeBases,
    codes,
  )?.text;
  if (base === undefined) return undefined;
  const clauses = [
    ...complements(issue.administrativeExtras, trace),
    ContexteDuResultat.motifExact(
      issue.administrativeDap,
      FondementDeLAccordPrealable.codes(trace.cibles),
    )?.text,
  ].filter((clause): clause is string => !!clause);
  const separateur = base === SANS_COMPLEMENT ? " " : ", ";
  return clauses.length === 0 ? base : `${base}${separateur}${relier(clauses)}`;
}

function complements(
  extras: IssuePositive["contextExtras"],
  trace: LuParLeFondement,
): string[] {
  const {
    fait_convocation,
    fait_permission,
    fait_permission_mineur_admissible,
  } = trace.faits;
  const qualifies = {
    K: fait_convocation.isOui(),
    P: fait_permission.isOui() && fait_permission_mineur_admissible.isOui(),
  };
  return extras
    .filter(({ code }) => qualifies[code as keyof typeof qualifies])
    .map(({ text }) => text);
}

function relier(clauses: readonly string[]): string {
  if (clauses.length <= 2) return clauses.join(" et ");
  return `${clauses.slice(0, -1).join(", ")} et ${clauses.at(-1)}`;
}
