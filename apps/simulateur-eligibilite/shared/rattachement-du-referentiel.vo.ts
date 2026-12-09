import type { RattachementSaisi } from "./rattachement-saisi.vo.ts";
import type { RattachementEnregistre } from "./referentiel.port.ts";

export class RattachementDuReferentiel {
  readonly etabId?: string;
  readonly serviceId?: string;

  private constructor(etabId?: string, serviceId?: string) {
    if (!etabId) return;
    this.etabId = etabId;
    if (serviceId) this.serviceId = serviceId;
  }

  static choisi({ etabId, serviceId }: RattachementSaisi) {
    return new RattachementDuReferentiel(etabId, serviceId);
  }

  static enregistre({ etabId, serviceId }: RattachementEnregistre) {
    return new RattachementDuReferentiel(etabId, serviceId);
  }

  static sansReponse({ etabId, etabEstAutre }: RattachementSaisi) {
    return new RattachementDuReferentiel(etabEstAutre ? undefined : etabId);
  }
}
