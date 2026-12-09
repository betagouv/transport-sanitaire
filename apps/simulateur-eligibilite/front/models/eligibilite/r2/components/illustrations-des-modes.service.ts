import ambulance from "./illustrations/ambulance.webp";
import vehiculePersonnel from "./illustrations/vehicule-personnel.webp";
import vslOuTaxi from "./illustrations/vsl-ou-taxi.webp";

const DESSINS_DANS_L_ORDRE_DU_CATALOGUE = [
  vehiculePersonnel,
  vslOuTaxi,
  ambulance,
];

type SansDessin = undefined;

export class IllustrationsDesModes {
  static duRang(rang: number): string | SansDessin {
    return DESSINS_DANS_L_ORDRE_DU_CATALOGUE[rang];
  }
}
