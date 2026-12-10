import type {
  Etablissement,
  RattachementEnregistre,
  Referentiel,
  Service,
} from "../../../shared/referentiel.port";
import type { ServerApiClient } from "../server-api";

export function referentielDuServeur(
  api: ServerApiClient,
  { delai = DELAI_D_ENREGISTREMENT }: { delai?: number } = {},
): Referentiel {
  return {
    listerEtablissements: () => api.get<Etablissement[]>("/etablissements"),
    listerServices: (etabId) => api.get<Service[]>("/services", { etabId }),
    enrichirDepuisSaisie: (saisie) =>
      api.postAndRead<RattachementEnregistre>("/rattachement", saisie, {
        timeout: delai,
      }),
  };
}

const DELAI_D_ENREGISTREMENT = 5_000;
