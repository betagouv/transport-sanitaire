import { normalise } from "../../../shared/rattachement-saisi.vo";
import type { Etablissement, Service } from "../../../shared/referentiel.port";

const STRUCTURES = ["Libéral", "Assurance Maladie", "Autre"] as const;

export type Structure = (typeof STRUCTURES)[number];

export type StructureAffichee = { id: string; libelle: Structure };

export class StructuresService {
  static estEtablissementFourreTout(etab: Etablissement): boolean {
    return (
      etab.id === StructuresService.#FOURRE_TOUT_ID ||
      normalise(etab.libelle) ===
        normalise(StructuresService.#FOURRE_TOUT_LIBELLE)
    );
  }

  static structuresAffichees(services: Service[]): StructureAffichee[] {
    return STRUCTURES.flatMap((libelle) => {
      const service = services.find(
        (s) => normalise(s.libelle) === normalise(libelle),
      );
      return service ? [{ id: service.id, libelle }] : [];
    });
  }

  static readonly #FOURRE_TOUT_ID = "11";
  static readonly #FOURRE_TOUT_LIBELLE = "Libéral / CNAM / CPAM / Autre";
}
