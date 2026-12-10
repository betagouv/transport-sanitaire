import { join } from "node:path";
import { lireArguments } from "../cible.ts";
import type { TrajetReconcilieRow } from "../contrats.ts";
import { Csv } from "../csv.ts";
import { Mapping } from "../mapping.ts";
import { Paths } from "../paths.ts";
import { Dimensions, utilisable } from "./dimensions.ts";
import { MartArticle80 } from "./mart-article80.ts";
import { MartPlateforme } from "./mart-plateforme.ts";
import { MartRatio, type MartRatioConfig } from "./mart-ratio.ts";
import { MartRepartition } from "./mart-repartition.ts";
import { ANNEES_ROLLUP, MartRollupAnnuel } from "./mart-rollup-annuel.ts";
import { MartSynthese } from "./mart-synthese.ts";
import { MartTauxPlateforme } from "./mart-taux-plateforme.ts";
import { restreindre, restriction } from "./perimetre.ts";

export class Marts {
  readonly #cible: string;
  #dimensions!: Dimensions;

  #restriction: Set<string> | undefined;

  constructor(cible = "") {
    this.#cible = cible;
  }

  execute(): void {
    Paths.viserCible(this.#cible);
    this.#restriction = restriction(Mapping.load(), this.#cible);
    this.#dimensions = new Dimensions();
    const trajets = this.#loadTrajets();
    this.#martsRatio().forEach((mart) => {
      mart.execute(trajets);
    });
    this.#martsPlateforme().forEach((mart) => {
      mart.execute(trajets);
    });
    new MartTauxPlateforme(ANNEES_ROLLUP).execute(trajets);
    new MartArticle80(
      (cle) => this.#dimensions.juridique.get(cle)?.nom ?? "",
      (cle) => this.#dimensions.ght.get(cle)?.ght_libelle ?? "",
    ).execute(trajets);
    ANNEES_ROLLUP.flatMap((annee) => this.#rollups(annee)).forEach((rollup) => {
      rollup.execute();
    });
    new MartSynthese(ANNEES_ROLLUP).execute();
    new MartRepartition(ANNEES_ROLLUP).execute();
  }

  #rollups(annee: string): MartRollupAnnuel[] {
    const d = this.#dimensions;
    return [
      new MartRollupAnnuel({
        annee,
        source: "mart_ght.csv",
        fichier: `mart_ght_${annee}.csv`,
        log: `ght_${annee}`,
        cle: (r) => r.ght_code ?? "",
        identite: (r) => ({
          ght_code: r.ght_code ?? "",
          region: r.region ?? "",
          ght_libelle: r.ght_libelle ?? "",
        }),
        univers: () => this.#univers(d.ght, (c) => d.identiteGht(c)),
      }),
      new MartRollupAnnuel({
        annee,
        source: "mart_juridique.csv",
        fichier: `mart_juridique_${annee}.csv`,
        log: `juridique_${annee}`,
        cle: (r) => r.finess_juridique ?? "",
        identite: (r) => ({
          finess_juridique: r.finess_juridique ?? "",
          nom: r.nom ?? "",
          ville: r.ville ?? "",
          departement: r.departement ?? "",
        }),
        univers: () =>
          this.#univers(d.juridique, (c) => d.identiteJuridique(c)),
      }),
    ];
  }

  #univers(
    dimension: Map<string, unknown>,
    identite: (cle: string) => Row,
  ): Map<string, Row> {
    if (this.#restriction) return new Map();
    return new Map([...dimension.keys()].map((cle) => [cle, identite(cle)]));
  }

  #martsPlateforme(): MartPlateforme[] {
    return [undefined, ...ANNEES_ROLLUP].flatMap((annee) => {
      const suffixe = annee ? `_${annee}` : "";
      return [
        new MartPlateforme({
          annee,
          fichier: `mart_juridique_plateforme${suffixe}.csv`,
          log: `juridique_plateforme${suffixe}`,
          grain: (t) => t.finess_juridique,
          identite: (cle) => this.#dimensions.identiteJuridique(cle),
        }),
        new MartPlateforme({
          annee,
          fichier: `mart_ght_plateforme${suffixe}.csv`,
          log: `ght_plateforme${suffixe}`,
          grain: (t) => t.ght_code,
          identite: (cle) => this.#dimensions.identiteGht(cle),
        }),
      ];
    });
  }

  #martsRatio(): MartRatio[] {
    const configs: MartRatioConfig[] = [
      {
        fichier: "mart_geographique.csv",
        log: "geographique",
        grain: (t) =>
          utilisable(t.finess_geographique) ? t.finess_geographique : "",
        identite: (cle) => this.#dimensions.identiteGeo(cle),
      },
      {
        fichier: "mart_juridique.csv",
        log: "juridique",
        grain: (t) => t.finess_juridique,
        identite: (cle) => this.#dimensions.identiteJuridique(cle),
      },
      {
        fichier: "mart_ght.csv",
        log: "ght",
        grain: (t) => t.ght_code,
        identite: (cle) => this.#dimensions.identiteGht(cle),
      },
      {
        fichier: "mart_hors_ght.csv",
        log: "hors_ght",
        grain: (t) => (t.ght_code ? "" : t.finess_juridique),
        identite: (cle) => this.#dimensions.identiteJuridique(cle),
      },
    ];
    return configs.map(
      (c) =>
        new MartRatio({ ...c, seulementCouvertes: Boolean(this.#restriction) }),
    );
  }

  #loadTrajets(): TrajetReconcilieRow[] {
    const trajets = this.#readTrajets();
    return this.#restriction
      ? restreindre(trajets, this.#restriction)
      : trajets;
  }

  #readTrajets(): TrajetReconcilieRow[] {
    return Csv.read(join(Paths.RECONCILE, "trajets.csv")).map(
      (raw) =>
        ({
          ...raw,
          nb_trajets: Number(raw.nb_trajets),
        }) as unknown as TrajetReconcilieRow,
    );
  }
}

if (import.meta.url === `file://${process.argv[1]}`)
  new Marts(lireArguments(process.argv.slice(2)).cible).execute();

type Row = Record<string, string | number>;
