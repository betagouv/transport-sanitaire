import type { AddressData } from "../../../../../socle/index.ts";
import { given, question } from "../../question.ts";
import { ADRESSE } from "./adresse.question.ts";

const expedition = question.address(
  "expedition",
  "À quelle adresse envoyer le reçu ?",
);

const factureRepetee = given
  .question(ADRESSE)
  .answer()
  .computeWith(given.question(expedition).answer(), (facture, recu) =>
    sameAddress(facture.value, recu.value),
  );

export const EXPEDITION = expedition
  .hint(
    "Démontre : une incohérence de deux adresses. Celle de la facture, donnée plus haut, ne peut pas être répétée. Le message s'affiche sous le groupe, tous les champs en rouge. Une erreur de champ passe devant.",
  )
  .inconsistentWhen(
    factureRepetee,
    "Le reçu doit partir à une autre adresse que celle de la facture.",
  );

function sameAddress(
  first: AddressData | undefined,
  second: AddressData | undefined,
): boolean {
  if (!first || !second) return false;
  const key = ({ street, postalCode, city }: AddressData) =>
    [street, postalCode ?? "", city]
      .map((part) =>
        part
          .normalize("NFD")
          .replace(/\p{Diacritic}/gu, "")
          .trim()
          .toLowerCase(),
      )
      .join("|");
  return key(first) === key(second);
}
