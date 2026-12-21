import { describe, expect, it } from "vitest";
import { CerfaDtoService } from "../../../../core/socle/cerfa";
import type { BoundCerfa, Overflowing } from "../../../../front/socle/cerfa";
import { generateCerfa } from "../../../socle/cerfa/generer-le-cerfa";
import { textsIn } from "../../../socle/cerfa/pdf-aplati";
import { DOCUMENTS } from "../documents-lies";
import { DAP, donnees, gabarit, PMT, type Reponses } from "./reponses-du-cerfa";

const SEANCE = "Ce déplacement concerne une séance de dialyse en centre";
const ELOIGNEMENT = "lieu de soins éloigné : ";
const LONG = "Suivi pluridisciplinaire au long cours ".repeat(20).trim();

type Support = {
  readonly nom: string;
  readonly cerfa: BoundCerfa;
  readonly reponses: Reponses;
  readonly champ: string;
};

const { "Q3.4.distance": _distance, ...DAP_COURTE } = DAP;

const LA_DAP: Support = {
  nom: "S3139h",
  cerfa: DOCUMENTS.S3139h,
  reponses: DAP_COURTE,
  champ: "elmedic",
};
const LA_PMT: Support = {
  nom: "S3138g",
  cerfa: DOCUMENTS.S3138g,
  reponses: PMT,
  champ: "comm évent",
};
const SUPPORTS: readonly Support[] = [LA_PMT, LA_DAP];

describe.each(SUPPORTS)("la cellule médicale, $nom", (support) => {
  it("le texte seul, qui tient", async () => {
    const { texte, overflowing } = await rempli(support, support.reponses);

    expect(texte).toBe(`${SEANCE}.`);
    expect(overflowing).toEqual([]);
  });
});

describe("une hémodialyse seule, avec la case 8 cochée", () => {
  it("n'écrit que le soin dans le texte médical, sans la mention du mineur", async () => {
    const reponses: Reponses = {
      ...PMT,
      "Q1.3": ["5_DIALYSE", "8_MINEUR_SOINS_CONTINUS"],
      "Q1.3.a": "1_OUI",
    };

    const { texte, overflowing } = await rempli(LA_PMT, reponses);

    expect(texte).toBe(`${SEANCE}.`);
    expect(overflowing).toEqual([]);
  });
});

describe("la cellule médicale trop longue, S3139h", () => {
  it("seul le début s'écrit, et la cellule est signalée", async () => {
    const reponses = { ...DAP, "Q3.4.distance": LONG };

    const { texte, overflowing } = await rempli(LA_DAP, reponses);

    const [cellule] = overflowing;
    expect(cellule).toMatchObject({
      entry: "elements_medicaux",
      label: "Éléments d’ordre médical et commentaires",
      text: `${SEANCE} ; ${ELOIGNEMENT}${LONG}.`,
    });
    expect(cellule?.maximum).toBeLessThan(
      Array.from(cellule?.text ?? "").length,
    );
    expect(texte.replace(/\s+/g, " ").trim()).toBe(
      Array.from(cellule?.text ?? "")
        .slice(0, cellule?.maximum)
        .join("")
        .replace(/\s+/g, " ")
        .trim(),
    );
  });
});

async function rempli(
  { nom, cerfa, champ }: Support,
  reponses: Reponses,
): Promise<{ texte: string; overflowing: readonly Overflowing[] }> {
  const dto = CerfaDtoService.from(cerfa.mapping, donnees(reponses));
  const depuisLeDisque = { ...cerfa.cerfa, template: () => gabarit(nom) };
  const genere = await generateCerfa(depuisLeDisque, dto);
  const pdf = new Uint8Array(await genere.pdf.arrayBuffer());
  const texte = (await textsIn(await gabarit(nom), pdf, champ)).join(" ");
  return { texte, overflowing: genere.overflowing };
}
