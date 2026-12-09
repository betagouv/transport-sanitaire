import type { Etablissement, Service } from "../../../shared/referentiel.port";

export type Choix =
  | { type: "etablissement"; etabId: string }
  | { type: "structure"; serviceId: string }
  | { type: "autre-etablissement" };

type Option = { value: string; label: string; disabled?: boolean };

export class ChoixService {
  static optionsDuChoix(
    etablissements: Etablissement[],
    structures: Service[],
  ): Option[] {
    return [
      ...etablissements.map((e) => ({ value: `e:${e.id}`, label: e.libelle })),
      ChoixService.#SEPARATEUR,
      {
        value: ChoixService.#AUTRE_ETABLISSEMENT,
        label: "Autre établissement",
      },
      ...structures.map((s) => ({ value: `s:${s.id}`, label: s.libelle })),
    ];
  }

  static decoderChoix(valeur: string): Choix | null {
    if (valeur === ChoixService.#AUTRE_ETABLISSEMENT) {
      return { type: "autre-etablissement" };
    }
    if (valeur.startsWith("e:")) {
      return { type: "etablissement", etabId: valeur.slice(2) };
    }
    if (valeur.startsWith("s:")) {
      return { type: "structure", serviceId: valeur.slice(2) };
    }
    return null;
  }

  static readonly #AUTRE_ETABLISSEMENT = "autre-etablissement";

  static readonly #SEPARATEUR: Option = {
    value: "separateur",
    label: "──────────",
    disabled: true,
  };
}
