import ambulance from "./illustrations/ambulance.webp";
import vehiculePersonnel from "./illustrations/vehicule-personnel.webp";
import vslOuTaxi from "./illustrations/vsl-ou-taxi.webp";

const DESSINS = [vehiculePersonnel, vslOuTaxi, ambulance];

type SansDessin = undefined;

export class IllustrationsDesModes {
  static duRang(rang: number): string | SansDessin {
    return DESSINS[rang];
  }
}
