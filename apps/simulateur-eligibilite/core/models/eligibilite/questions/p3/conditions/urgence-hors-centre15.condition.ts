import { given } from "../../question.ts";

const autre = given.cible("cible_urgence_autre");

export const uneUrgenceHorsCentre15 = autre
  .isOui()
  .or(
    autre
      .isInconnue()
      .or(autre.isSansObjet())
      .and(given.cible("cible_urgence_attestee").isOui())
      .and(given.cible("cible_urgence_appel15").isOui().not()),
  );
