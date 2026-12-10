import type { AddressData } from "../../../socle/index.ts";

export class Adresse {
  static enUneLigne(adresse: AddressData): string {
    const { placeName, street, complement, postalCode, city, country } =
      adresse;
    const commune = [postalCode, city].filter(Boolean).join(" ");
    return [placeName, street, complement, commune, country]
      .filter(Boolean)
      .join(", ");
  }
}
