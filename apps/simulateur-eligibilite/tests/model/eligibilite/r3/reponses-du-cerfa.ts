import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { PDFDict, PDFDocument } from "pdf-lib";
import { model } from "../../../../core/models/eligibilite";
import type { Cibles } from "../../../../core/models/eligibilite/cibles/noms.constants";
import type { Faits } from "../../../../core/models/eligibilite/faits/noms.constants";
import type { Questions } from "../../../../core/models/eligibilite/questions/reponses.types";
import type { Rubrique } from "../../../../core/models/eligibilite/r3/rubriques/rubrique.types";
import { SEEDS } from "../../../../core/models/eligibilite/seeds-catalogue";
import type { CerfaDto } from "../../../../core/socle/cerfa";
import { Cible } from "../../../../core/socle/decision-engine";
import {
  type Answers,
  Questionnaire,
} from "../../../../core/socle/questionnaire-engine";
import {
  EstablishAPreconisation,
  ResultContext,
} from "../../../../core/socle/simulation";
import type { Cerfa } from "../../../../front/socle/cerfa";

import { racine } from "../../../inspection-des-sources";
import { generateCerfa } from "../../../socle/cerfa/generer-le-cerfa";
import {
  MATERNITE_ETABLIE,
  MATERNITE_PAR_Q221,
} from "../p2/reponses-de-la-branche";
import { PLUSIEURS_PERMISSIONS } from "../p2/reponses-de-la-permission";
import {
  ciblesValant,
  type ValeursDesCibles,
} from "../r2/traces-du-prescripteur";

export type Reponses = Answers<Questions>;

const HOPITAL = {
  street: "149 rue de Sèvres",
  postalCode: "75015",
  city: "Paris",
};
const DOMICILE = {
  street: "3 rue des Lilas",
  postalCode: "69003",
  city: "Lyon",
};
export const EHPAD = {
  street: "12 avenue Berthelot",
  postalCode: "69007",
  city: "Lyon",
};

const P3_DE_LA_DIALYSE: Reponses = {
  "Q3.1.1": 1,
  "Q3.1.2": "1_ALLER",
  "Q3.2.categorie": "1_DOMICILE",
  "Q3.2.adresse": DOMICILE,
  "Q3.3.nom": "Centre de dialyse",
  "Q3.3.adresse": HOPITAL,
  "Q3.4.a": "2_NON",
  "Q3.7": ["7_AUCUN"],
};

export const PMT: Reponses = {
  ...reponsesDe("issue-pmt"),
  ...P3_DE_LA_DIALYSE,
};

export const DAP: Reponses = {
  ...reponsesDe("issue-dap-sans-urgence"),
  ...P3_DE_LA_DIALYSE,
  "Q3.4.distance": "Seul centre équipé pour cette dialyse",
};

export const ETRANGER: Reponses = {
  ...reponsesDe("issue-dap-etranger-a-examiner"),
  ...P3_DE_LA_DIALYSE,
};

export const EN_LIGNE_REGULIERE: Reponses = {
  ...reponsesDe("issue-dap-avion-ou-bateau"),
  ...P3_DE_LA_DIALYSE,
};

export const TRAJET_MIXTE: Reponses = {
  ...reponsesDe("issue-dap-trajet-mixte"),
  ...P3_DE_LA_DIALYSE,
};

export const TRANSFERT: Reponses = {
  ...reponsesDe("issue-caisse"),
  "Q3.1.1": 1,
  "Q3.1.2": "1_ALLER",
  "Q3.2.nom": "Les Cèdres",
  "Q3.2.adresse": HOPITAL,
  "Q3.3.nom": "Les Tilleuls",
  "Q3.3.adresse": EHPAD,
};

export const PERMISSIONS: Reponses = {
  ...PLUSIEURS_PERMISSIONS,
  "Q3.1.2": "3_ALLER_RETOUR_EQUIVALENT",
  "Q3.1.3": 2,
  "Q3.2.nom": "Hôpital Necker",
  "Q3.2.adresse": HOPITAL,
  "Q3.3.categorie": "1_DOMICILE",
  "Q3.3.adresse": DOMICILE,
};

export const Q38: Reponses = {
  "Q3.8.maternite.nom": "Maternité du Parc",
  "Q3.8.maternite.adresse": EHPAD,
  "Q3.8.niveau": "2_TYPE_IIA",
};

export const EXAMEN_DE_MATERNITE: Reponses = {
  ...MATERNITE_ETABLIE,
  "Q2.3.4": "2_NON",
  "Q3.1.1": 1,
  "Q3.1.2": "1_ALLER",
  "Q3.2.categorie": "1_DOMICILE",
  "Q3.2.adresse": DOMICILE,
  "Q3.3.categorie": "2_STRUCTURE_DE_SOINS",
  "Q3.3.nom": "Maternité du Parc",
  "Q3.3.adresse": HOPITAL,
  "Q3.4.a": "2_NON",
};

export const HEBERGEMENT_DE_MATERNITE: Reponses = {
  ...MATERNITE_PAR_Q221,
  "Q2.14.eloignement": ["1_PLUS_DE_QUARANTE_CINQ_MINUTES"],
  "Q2.14.motif": ["2_HEBERGEMENT_ENGAGEMENT"],
  "Q2.3.4": "2_NON",
  "Q3.1.1": 1,
  "Q3.1.2": "1_ALLER",
  "Q3.2.categorie": "1_DOMICILE",
  "Q3.2.adresse": DOMICILE,
  "Q3.3.categorie": "2_STRUCTURE_DE_SOINS",
  "Q3.3.nom": "Cabinet du docteur Martin",
  "Q3.3.adresse": HOPITAL,
  "Q3.4.a": "2_NON",
};

export const HTNM_HORS_DISPOSITIF: Reponses = {
  ...HEBERGEMENT_DE_MATERNITE,
  "Q2.2.1": ["5_HTNM"],
  "Q2.2.1.htnm": "1_DOMICILE_HEBERGEMENT",
  "Q2.3.1": "1_CINQUANTE_KM_OU_MOINS",
  "Q2.3.2": false,
};

export function lieuHtnm(lieu: "Q3.2" | "Q3.3"): Reponses {
  return {
    ...HEBERGEMENT_DE_MATERNITE,
    [`${lieu}.categorie`]: "3_AUTRE_LIEU",
    [`${lieu}.nature`]: "1_HTNM",
    [`${lieu}.nom`]: "Maison des familles",
  } as Reponses;
}

export function donnees(
  reponses: Reponses,
  choisies: ValeursDesCibles = {},
  completedAt = new Date("2026-10-22T10:00:00Z"),
  faits: Partial<Faits> = {},
): ResultContext {
  const preconisation = new EstablishAPreconisation(model).execute(reponses);
  const cibles = ciblesValant({
    ...Cible.valuesOf(preconisation.cibles as Cibles),
    ...choisies,
  });
  const lecture = new Questionnaire<Questions>(PAGES).readWith(
    reponses,
    cibles,
  );
  return new ResultContext({
    validated: lecture.validated,
    faits: { ...(preconisation.faits as Faits), ...faits },
    cibles,
    on: completedAt,
  });
}

export function cellules<Cellules>(
  rubrique: Rubrique<Cellules>,
  reponses: Reponses,
  cibles: ValeursDesCibles = {},
  completedAt?: Date,
): Cellules {
  const context = donnees(reponses, cibles, completedAt);
  return Object.fromEntries(
    Object.entries<Rubrique<Cellules>[keyof Cellules]>(rubrique).map(
      ([cellule, valeur]) => [cellule, valeur.in(context)],
    ),
  ) as Cellules;
}

export function gabarit(support: string): Promise<Uint8Array> {
  const lu =
    GABARITS.get(support) ??
    readFile(
      join(racine, `front/models/eligibilite/r3/gabarits/${support}.pdf`),
    );
  GABARITS.set(support, lu);
  return lu;
}

export async function abscisses(
  support: string,
  champ: string,
): Promise<Record<string, number>> {
  const document = await PDFDocument.load(await gabarit(support));
  const widgets = document.getForm().getField(champ).acroField.getWidgets();
  return Object.fromEntries(
    widgets.flatMap((widget) => {
      const normal = widget.getAppearances()?.normal;
      const etats = normal instanceof PDFDict ? normal.keys() : [];
      return etats
        .map((etat) => etat.asString().slice(1))
        .filter((etat) => etat !== "Off")
        .map((etat) => [etat, Math.round(widget.getRectangle().x)]);
    }),
  );
}

export function genere(
  cerfa: Cerfa<CerfaDto>,
  support: string,
  dto: CerfaDto,
): Promise<Uint8Array> {
  const cle = `${support} ${JSON.stringify(dto)}`;
  const connu = GENERES.get(cle) ?? generation(cerfa, support, dto);
  GENERES.set(cle, connu);
  return connu;
}

const GABARITS = new Map<string, Promise<Uint8Array>>();
const GENERES = new Map<string, Promise<Uint8Array>>();

async function generation(
  cerfa: Cerfa<CerfaDto>,
  support: string,
  dto: CerfaDto,
): Promise<Uint8Array> {
  const depuisLeDisque = { ...cerfa, template: () => gabarit(support) };
  const { pdf } = await generateCerfa(depuisLeDisque, dto);
  return new Uint8Array(await pdf.arrayBuffer());
}

function reponsesDe(id: string): Reponses {
  const seed = SEEDS.find((candidate) => candidate.id === id);
  if (!seed) throw new Error(`Seed inconnue : ${id}`);
  return seed.answers as Reponses;
}

const PAGES = [
  ...Questionnaire.pagesOf(model.questionnaire),
  ...model.complement.pages,
];
