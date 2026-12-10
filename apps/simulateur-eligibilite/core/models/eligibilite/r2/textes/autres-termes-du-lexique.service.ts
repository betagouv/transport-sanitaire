import { given } from "../../questions/reponses.ts";
import type { IssuePositive } from "./catalogue.types.ts";
import { CeQueLitUnBlocFactory } from "./ce-que-lit-un-bloc.factory.ts";
import type { ReponsesLues, TraceDe } from "./ce-que-lit-un-bloc.types.ts";

export class AutresTermesDuLexique {
  static readonly LU = CeQueLitUnBlocFactory.lecture({
    cibles: given.cibles("cible_dap_motif_avion_bateau"),
  });

  static texte(
    issue: IssuePositive,
    trace: TraceDe<typeof AutresTermesDuLexique.LU>,
    texte: string,
  ): string {
    const avionBateau = trace.cibles.cible_dap_motif_avion_bateau.isOui();
    return texte
      .replaceAll(
        "{segment_ligne_reguliere}",
        terme(issue, "segment_ligne_reguliere", rangDuSegment(trace)),
      )
      .replaceAll(
        "{cadre_camsp_cmpp}",
        terme(issue, "cadre_camsp_cmpp", rangDuCadre(trace)),
      )
      .replaceAll(
        "{motif_ambulance}",
        terme(issue, "motif_ambulance", avionBateau ? 1 : 0),
      )
      .replaceAll("{portee_ambulance}", avionBateau ? PORTEE_TERRESTRE : "");
  }
}

const PORTEE_TERRESTRE = " pour les portions terrestres concernées";

function terme(issue: IssuePositive, nom: string, rang: number | null): string {
  const termes = (issue.lexicon.other ?? []).filter(
    (entree) => entree.name === nom,
  );
  return (rang === null ? termes.at(-1) : termes[rang])?.text ?? "";
}

function rangDuSegment(trace: ReponsesLues): number | null {
  switch (trace.precisions.lineType) {
    case "avion":
      return 0;
    case "bateau":
      return 1;
    case "both":
      return 2;
    default:
      return null;
  }
}

function rangDuCadre(trace: ReponsesLues): number | null {
  switch (trace.precisions.camspType) {
    case "CAMSP":
      return 0;
    case "CMPP":
      return 1;
    default:
      return null;
  }
}
