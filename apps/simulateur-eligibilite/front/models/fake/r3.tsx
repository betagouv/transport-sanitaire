import type { R3 as METIER } from "../../../core/models/fake/r3/r3.service";
import type { ValueOf } from "../../../core/socle";
import type { ResultatProps } from "../../socle";
import { BON_DE_COMMANDE } from "./bon-de-commande";

type Lecture = ResultatProps<ValueOf<typeof METIER.lit>>;

export const R3 = {
  endroits: { "bon-de-commande": BON_DE_COMMANDE },
  Page: CommandeCompletee,
};

function CommandeCompletee({ reading }: Lecture) {
  return (
    <>
      <p className="fr-text--lead">
        Commande : {reading.commande.value}, {reading.quantite} tasses
      </p>
      {reading.adresse && <p>Facture à envoyer : {reading.adresse}</p>}
      <p>
        Le bon de commande est prêt à être imprimé. Il doit encore être signé
        avant d'être envoyé.
      </p>
    </>
  );
}
