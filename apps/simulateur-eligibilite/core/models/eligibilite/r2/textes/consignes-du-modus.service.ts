import { BlocsDeConsigne } from "./blocs-de-consigne.service.ts";
import type { AucunTexte, IssuePositive } from "./catalogue.types.ts";
import type {
  Consignes,
  Etape,
  Introduction,
} from "./consignes-du-modus.types.ts";

export class ConsignesDuModus {
  static modus(issue: IssuePositive, libelle: string): string | AucunTexte {
    return issue.modus.find(
      ({ mode, alsoFor }) => mode === libelle || alsoFor.includes(libelle),
    )?.text;
  }

  static de(
    modus: string,
    motif: string | undefined,
    badges: readonly string[],
    intro?: Introduction,
  ): Consignes {
    const lignes = sansGrasSurPlusieursLignes(avecLeMotif(modus, motif))
      .split("<br>")
      .filter((ligne) => ligne.trim() !== "");
    const introduction: string[] = [];
    const etapes: EtapeEnCours[] = [];
    for (const ligne of lignes) {
      const titre = titreDEtape(ligne);
      if (titre) etapes.push({ ...titre, lignes: [] });
      else (etapes.at(-1)?.lignes ?? introduction).push(ligne);
    }
    return {
      ...introductionDe(introduction, intro),
      etapes: etapes.map(({ lignes: corps, ...etape }) => ({
        ...etape,
        blocs: BlocsDeConsigne.desLignes(corps, badges),
      })),
    };
  }
}

type EtapeEnCours = Omit<Etape, "blocs"> & { lignes: string[] };

const INTRO = "[INTRO]";
const MOTIF = "[motif_Administratif]";
const CLAUSE_DU_MOTIF = ` au titre de ${MOTIF}`;

function avecLeMotif(modus: string, motif: string | undefined): string {
  if (motif === undefined) return modus.replaceAll(CLAUSE_DU_MOTIF, "");
  const elision = /^[aeiouyéèh]/i.test(motif);
  const elide = elision ? modus.replaceAll(`de ${MOTIF}`, `d’${motif}`) : modus;
  return elide.replaceAll(MOTIF, motif);
}

function introductionDe(
  lignes: readonly string[],
  intro: Introduction | undefined,
): Pick<Consignes, "introduction" | "complement"> {
  const repere = lignes.some((ligne) => ligne.trim() === INTRO);
  if (!intro || !repere)
    return { introduction: lignes.join(" "), complement: [] };
  return {
    introduction: lignes
      .map((ligne) => (ligne.trim() === INTRO ? intro.title : ligne))
      .join(" "),
    complement: intro.subtitle
      .split("<br>")
      .filter((ligne) => ligne.trim() !== ""),
  };
}

function sansGrasSurPlusieursLignes(texte: string): string {
  return texte
    .split("**")
    .map((morceau, rang) => {
      if (rang % 2 === 0) return morceau;
      const sans = morceau.replace(/(<br>)+$/, "");
      return `**${sans}**${morceau.slice(sans.length)}`;
    })
    .join("");
}

function titreDEtape(ligne: string): Pick<Etape, "numero" | "titre"> | null {
  const trouve = /^\*\*(\d+)\.\s*(.+)\*\*$/.exec(ligne.trim());
  if (!trouve) return null;
  return { numero: Number(trouve[1]), titre: trouve[2] ?? "" };
}
