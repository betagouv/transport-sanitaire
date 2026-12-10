import type { RattachementSaisi } from "./rattachement-saisi.vo.ts";

export type Etablissement = { id: string; libelle: string };
export type Service = { id: string; libelle: string };

export type RattachementEnregistre = { etabId: string; serviceId: string };

export interface Referentiel {
  listerEtablissements(): Promise<Etablissement[]>;
  listerServices(etabId: string): Promise<Service[]>;
  enrichirDepuisSaisie?(
    saisie: RattachementSaisi,
  ): Promise<RattachementEnregistre>;
}
