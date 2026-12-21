import type { TypedText } from "../../../../socle";

export const IDENTITE_DU_PATIENT: TypedText = {
  title: "Identité du patient transporté",
  hint: "Le nom de naissance et le prénom sont obligatoires.",
  parts: [
    {
      name: "naissance",
      label: "Nom de naissance de la personne transportée",
      missing: "Renseignez le nom de naissance de la personne transportée.",
    },
    {
      name: "prenom",
      label: "Prénom de la personne transportée",
      missing: "Renseignez le prénom de la personne transportée.",
    },
    {
      name: "usage",
      label: "Nom d’usage de la personne transportée (facultatif)",
    },
  ],
  writtenAs: ["naissance", "usage", "prenom"],
};

export const IDENTITE_DE_L_ENFANT: TypedText = {
  ...IDENTITE_DU_PATIENT,
  title: "Identité de l’enfant transporté",
};
