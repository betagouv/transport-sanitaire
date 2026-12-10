import { join } from "node:path";
import { ANNEES_ROLLUP } from "../04-marts/mart-rollup-annuel.ts";
import { Marts } from "../04-marts/marts.ts";
import { lienDocument, lireArguments, variableDocUrl } from "../cible.ts";
import { Csv } from "../csv.ts";
import { Paths } from "../paths.ts";
import { type ColumnSpec, coerce, GristDoc } from "./grist.ts";

export class PublishMart {
  readonly #doc: GristDoc;

  constructor(doc: GristDoc) {
    this.#doc = doc;
  }

  async execute(spec: MartSpec): Promise<void> {
    const source = Csv.read(join(Paths.MARTS, spec.fichier));
    const rows = source.map((row) =>
      Object.fromEntries(
        spec.columns.map((c) => [c.id, coerce(row[c.id] ?? "", c.type)]),
      ),
    );
    await this.#doc.ensureTable(spec.table, spec.columns);
    await this.#doc.replaceAllDroppingRowIds(spec.table, rows);
    console.log(
      `Grist ${spec.table.padEnd(16)} ← ${rows.length} lignes publiées.`,
    );
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  try {
    process.loadEnvFile();
  } catch {}
  const { cible, reste } = lireArguments(process.argv.slice(2));
  const docUrl = process.env[variableDocUrl(cible)]?.trim();
  const apiKey = process.env.GRIST_API_KEY?.trim();
  if (!docUrl || !apiKey) {
    console.error(
      `${variableDocUrl(cible)} et GRIST_API_KEY sont requis (voir .env).`,
    );
    process.exit(1);
  }
  const filtre = reste[0]?.trim();
  const specs = filtre ? marts().filter((m) => m.nom === filtre) : marts();
  if (specs.length === 0) {
    console.error(
      `Mart inconnu : « ${filtre} ». Disponibles : ${marts()
        .map((m) => m.nom)
        .join(", ")}.`,
    );
    process.exit(1);
  }
  if (cible) new Marts(cible).execute();
  const publisher = new PublishMart(new GristDoc(docUrl, apiKey));
  for (const spec of specs) await publisher.execute(spec);
  console.log(`Document : ${lienDocument(docUrl)}`);
}

interface MartSpec {
  nom: string;
  fichier: string;
  table: string;
  columns: ColumnSpec[];
}

function marts(): MartSpec[] {
  const annuels = (
    nom: string,
    identite: ColumnSpec[],
    mesures: ColumnSpec[],
  ) => ANNEES_ROLLUP.map((annee) => spec(`${nom}_${annee}`, identite, mesures));
  return [
    spec("ght", ght(), ratio()),
    ...annuels("ght", ght(), rollup()),
    spec("juridique", juridique(), ratio()),
    ...annuels("juridique", juridique(), rollup()),
    spec(
      "geographique",
      [...texte("finess_geographique"), ...juridique()],
      ratio(),
    ),
    spec("hors_ght", juridique(), ratio()),
    spec("article80", texte("grain", "cle", "libelle"), article80()),
    spec("juridique_plateforme", juridique(), ratio()),
    ...annuels("juridique_plateforme", juridique(), rollup()),
    spec("ght_plateforme", ght(), ratio()),
    ...annuels("ght_plateforme", ght(), rollup()),
    spec("taux_plateforme", texte("plateforme"), tauxPlateforme()),
    spec("synthese", [], synthese()),
    spec("repartition", [], repartition()),
  ];
}

function spec(
  nom: string,
  identite: ColumnSpec[],
  mesures: ColumnSpec[],
): MartSpec {
  const table = nom
    .split("_")
    .map((mot) => mot.charAt(0).toUpperCase() + mot.slice(1))
    .join("_");
  return {
    nom,
    fichier: `mart_${nom}.csv`,
    table: `Mart_${table}`,
    columns: [...identite, ...mesures],
  };
}

function texte(...ids: string[]): ColumnSpec[] {
  return ids.map((id) => ({ id, type: "Text" }));
}

function ght(): ColumnSpec[] {
  return texte("ght_code", "region", "ght_libelle");
}

function juridique(): ColumnSpec[] {
  return texte("finess_juridique", "nom", "ville", "departement");
}

function ratio(): ColumnSpec[] {
  return [
    { id: "annee", type: "Int" },
    ...texte("vehicule", "plateforme"),
    { id: "nb_plateforme", type: "Int" },
    { id: "nb_reference", type: "Int" },
    { id: "part", type: "Numeric" },
    ...texte("alerte_qualite"),
  ];
}

function rollup(): ColumnSpec[] {
  return [
    { id: "annee", type: "Int" },
    ...texte("vehicule", "plateforme"),
    { id: "nb_plateforme", type: "Int" },
    { id: "nb_cnam", type: "Int" },
    { id: "ratio", type: "Numeric" },
    ...texte("alerte_qualite"),
  ];
}

function tauxPlateforme(): ColumnSpec[] {
  const entier = (id: string): ColumnSpec => ({ id, type: "Int" });
  const decimal = (id: string): ColumnSpec => ({ id, type: "Numeric" });
  return [
    entier("annee"),
    ...texte("vehicule"),
    entier("nb_etablissements"),
    entier("nb_plateforme"),
    entier("nb_plateforme_sans_finess"),
    entier("nb_cnam_etablissements"),
    decimal("taux_etablissements"),
    entier("nb_cnam_national"),
    decimal("taux_national"),
    decimal("ratio_q1"),
    decimal("ratio_mediane"),
    decimal("ratio_q3"),
  ];
}

function synthese(): ColumnSpec[] {
  const entier = (id: string): ColumnSpec => ({ id, type: "Int" });
  const decimal = (id: string): ColumnSpec => ({ id, type: "Numeric" });
  return [
    entier("annee"),
    ...texte("grain", "taille"),
    entier("nb_entites"),
    entier("nb_avec_remboursement"),
    entier("nb_avec_plateforme"),
    decimal("part_entites_couvertes"),
    entier("nb_cnam"),
    entier("nb_cnam_couvert"),
    decimal("part_cnam_couvert"),
    entier("nb_plateforme"),
    decimal("ratio"),
    decimal("ratio_couvert"),
  ];
}

function repartition(): ColumnSpec[] {
  return [
    { id: "annee", type: "Int" },
    ...texte("plateforme", "tranche"),
    { id: "nb_etablissements", type: "Int" },
    { id: "nb_plateforme", type: "Int" },
    { id: "nb_cnam", type: "Int" },
  ];
}

function article80(): ColumnSpec[] {
  return [
    { id: "annee", type: "Int" },
    ...texte("vehicule", "plateforme"),
    { id: "nb", type: "Int" },
    { id: "part_plateforme", type: "Numeric" },
  ];
}
