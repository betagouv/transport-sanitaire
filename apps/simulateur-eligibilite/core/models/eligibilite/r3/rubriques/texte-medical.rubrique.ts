import type {
  AddressData,
  Reading,
  Unanswered,
} from "../../../../socle/index.ts";
import { Q1_3 } from "../../questions/p1/questions/q1-3.question.ts";
import { Q2_1 } from "../../questions/p2/questions/q2-1.question.ts";
import { Q3_2 } from "../../questions/p3/questions/q3-2.question.ts";
import { Q3_3 } from "../../questions/p3/questions/q3-3.question.ts";
import { given } from "../../questions/reponses.ts";
import { LieuxDuCerfa } from "./lieux-du-cerfa.service.ts";
import { MENTIONS_BARIATRIQUES } from "./mentions-bariatriques.constants.ts";
import type { Rubrique } from "./rubrique.types.ts";

type AucunSegment = undefined;

export type TexteMedical = {
  readonly elements_medicaux: string | AucunSegment;
};

const MATERNITE = given
  .all({
    nom: given.question("Q3.8.maternite.nom").answer().compute(lueTelleQuelle),
    adresse: given.question("Q3.8.maternite.adresse").answer(),
    niveau: given.question("Q3.8.niveau").answer(),
    nomHebergement: given
      .question("Q3.8.hebergement.nom")
      .answer()
      .compute(lueTelleQuelle),
    adresseHebergement: given.question("Q3.8.hebergement.adresse").answer(),
  })
  .compute(coordonneesDeLaMaternite);

const ENTREES = given.all({
  motif: given.question("Q2.1").answer(),
  seances: given.question("Q1.3").answer(),
  examen: given.question("Q2.2.1").answer().checked("14_EXAMEN_MATERNITE"),
  hebergement: given
    .question("Q2.14.motif")
    .answer()
    .checked("2_HEBERGEMENT_ENGAGEMENT"),
  nature: given.question("Q3.4.nature").answer().compute(lueTelleQuelle),
  justification: given
    .question("Q3.4.distance")
    .answer()
    .compute(lueTelleQuelle),
  camsp: given.cible("cible_dap_motif_camsp_cmpp").isOui(),
  mineur: given.cible("cible_mineur_ald_non_exonerante_reconnue").isOui(),
  maternite: given.cible("cible_dap_motif_engagement_maternite").isOui(),
  htnm: given.fait("fait_htnm_hors_maternite").isOui(),
  departHtnm: Q3_2.htnm,
  arriveeHtnm: Q3_3.htnm,
  coordonnees: MATERNITE,
  bariatrique: given.cible("cible_ambulance_equipement_bariatrique").isOui(),
  niveauBariatrique: given.fait("fait_niveau_bariatrique_declare"),
});

export const TEXTE_MEDICAL: Rubrique<TexteMedical> = {
  elements_medicaux: ENTREES.compute(texteMedical),
};

type Entrees = typeof ENTREES extends Reading<infer Lues> ? Lues : never;

function texteMedical(entrees: Entrees): string | AucunSegment {
  const composes = [...soin(entrees), ...complements(entrees)]
    .map(forme)
    .map((segment) => segment.replace(VARIABLE, entrees.justification ?? ""));
  const texte = [...natureSaisie(entrees), ...composes]
    .map((segment, rang) => (rang === 0 ? segment : enMinuscule(segment)))
    .join(" ; ");
  return texte === "" ? undefined : `${texte}.`;
}

const CONTRAT = {
  camsp:
    "Soins dans le cadre d’un parcours CAMSP (Centre d’Action Médico-Sociale Précoce) ou CMPP (Centre Médico-Psycho-Pédagogique)",
  engagement: "Engagement maternité : ",
  examen: "examen prénatal obligatoire du 8e ou 9e mois",
  hebergement: {
    vers: "trajet vers un HTNM",
    depuis: "trajet depuis un HTNM",
    lie: "trajet lié à un HTNM",
  },
  maternite: "Maternité : ",
  niveau: "Niveau de maternité requis : type ",
  lieuHebergement: "Hébergement temporaire non médicalisé : ",
  htnm: {
    vers: "Vers un HTNM",
    depuis: "Depuis un HTNM",
    lie: "Trajet lié à un HTNM",
  },
  distance: "Lieu de soins éloigné : [précision du prescripteur]",
  mineur:
    "Mineur nécessitant des soins prolongés en raison d’un handicap, d’une incapacité ou d’un accident",
} as const;

const VARIABLE = "[précision du prescripteur]";

const SEANCES = ["3_CHIMIOTHERAPIE", "4_RADIOTHERAPIE", "5_DIALYSE"] as const;
const SANS_SOIN: readonly string[] = ["14_AUTRE"];

function soin({ motif, seances }: Entrees): readonly string[] {
  const lu = motif.value;
  if (lu !== undefined) return SANS_SOIN.includes(lu) ? [] : [Q2_1.labels[lu]];
  return SEANCES.filter((seance) => seances.checked(seance)).map(
    (seance) => Q1_3.labels[seance],
  );
}

function natureSaisie(entrees: Entrees): readonly string[] {
  const { nature } = entrees;
  return soin(entrees).length === 0 && nature !== undefined ? [nature] : [];
}

function complements(entrees: Entrees): readonly string[] {
  return [
    ...etablis([
      [entrees.camsp, CONTRAT.camsp],
      [entrees.mineur, CONTRAT.mineur],
      [entrees.justification !== undefined, CONTRAT.distance],
    ]),
    ...engagementMaternite(entrees),
    ...etablis([[entrees.htnm, CONTRAT.htnm[sensDuHtnm(entrees)]]]),
    ...mentionBariatrique(entrees),
  ];
}

function mentionBariatrique(entrees: Entrees): readonly string[] {
  if (!entrees.bariatrique) return [];
  const valeur = entrees.niveauBariatrique.value;
  const mention = valeur && MENTIONS_BARIATRIQUES[valeur];
  return mention ? [mention] : [];
}

function engagementMaternite(entrees: Entrees): readonly string[] {
  const { maternite, examen, hebergement } = entrees;
  if (!maternite) return [];
  const finalites = etablis([
    [examen, CONTRAT.examen],
    [hebergement, CONTRAT.hebergement[sensDuHtnm(entrees)]],
  ]);
  return [
    ...(finalites.length > 0
      ? [`${CONTRAT.engagement}${finalites.join(" et ")}`]
      : []),
    ...entrees.coordonnees,
  ];
}

function sensDuHtnm({
  departHtnm,
  arriveeHtnm,
}: Entrees): "vers" | "depuis" | "lie" {
  if (arriveeHtnm && !departHtnm) return "vers";
  if (departHtnm && !arriveeHtnm) return "depuis";
  return "lie";
}

function etablis(
  segments: readonly (readonly [boolean, string])[],
): readonly string[] {
  return segments.filter(([etabli]) => etabli).map(([, texte]) => texte);
}

type Coordonnees = {
  readonly nom: string | undefined;
  readonly adresse: { readonly value: AddressData | Unanswered };
  readonly niveau: { readonly value: keyof typeof TYPES | Unanswered };
  readonly nomHebergement: string | undefined;
  readonly adresseHebergement: { readonly value: AddressData | Unanswered };
};

const TYPES = {
  "1_TYPE_I": "I",
  "2_TYPE_IIA": "IIA",
  "3_TYPE_IIB": "IIB",
  "4_TYPE_III": "III",
} as const;

function coordonneesDeLaMaternite(lues: Coordonnees): readonly string[] {
  const niveau = lues.niveau.value;
  return [
    lieu(CONTRAT.maternite, lues.nom, lues.adresse.value),
    niveau && `${CONTRAT.niveau}${TYPES[niveau]}`,
    lieu(
      CONTRAT.lieuHebergement,
      lues.nomHebergement,
      lues.adresseHebergement.value,
    ),
  ].filter((segment): segment is string => Boolean(segment));
}

function lieu(
  intitule: string,
  nom: string | undefined,
  adresse: AddressData | Unanswered,
): string | AucunSegment {
  const parties = LieuxDuCerfa.adresseEnParties(adresse);
  if (nom === undefined || parties.length === 0) return undefined;
  return `${intitule}${nom} — ${parties.join(", ")}`;
}

function lueTelleQuelle({
  value,
}: {
  readonly value: string | undefined;
}): string | AucunSegment {
  const texte = value;
  const normale = texte?.replace(/\s+/g, " ").trim().replace(/\.$/, "");
  return normale ? normale : undefined;
}

const SIGLE_PUIS_DEFINITION = /(\p{Lu}{2,}) \([^()]*\)/gu;
const DEFINITION_PUIS_SIGLE =
  /\p{Lu}[\p{L}-]*(?: (?:(?:à|de|des|du|la|le|et) )?(?:d’)?\p{Lu}[\p{L}-]*)* \((\p{Lu}{2,})\)/gu;

function forme(texte: string): string {
  return texte
    .replace(SIGLE_PUIS_DEFINITION, "$1")
    .replace(DEFINITION_PUIS_SIGLE, "$1")
    .replace(/\.$/, "");
}

function enMinuscule(segment: string): string {
  if (segment === CONTRAT.mineur || /^\p{Lu}{2,}/u.test(segment))
    return segment;
  return segment.charAt(0).toLocaleLowerCase("fr") + segment.slice(1);
}
