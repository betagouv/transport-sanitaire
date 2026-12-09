import { Fait, Reading, unFait } from "../../../socle/index.ts";

export const exclusionTransportProuvee = unFait(
  "fait_exclusion_transport_prouvee",
).vaut(
  Reading.constant(
    Fait.non(
      "Contrôle du logiciel : les règles chargées ne portent aucune règle d'exclusion du transport.",
    ),
  ),
);
