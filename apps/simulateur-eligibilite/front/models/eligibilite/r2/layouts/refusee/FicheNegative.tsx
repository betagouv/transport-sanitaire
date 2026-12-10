import type { TexteDeLaFicheNegative } from "../../../../../../core/models/eligibilite/r2/refusee/texte.types";
import { Panel, SheetFollowUp } from "../../../../../socle";
import { BlocDeConsigne } from "../../components/BlocDeConsigne";
import { TexteEnrichi } from "../../components/TexteEnrichi";

export function FicheNegative({ texte }: { texte: TexteDeLaFicheNegative }) {
  const information = texte.informationInstitutionnelle;
  return (
    <>
      <Panel variant="green" label={information.title}>
        <p>
          <TexteEnrichi texte={information.title} />
        </p>
        <ul>
          {information.items.map((item) => (
            <li key={item}>
              <TexteEnrichi texte={item} />
            </li>
          ))}
        </ul>
      </Panel>
      <SheetFollowUp>
        <Consignes consignes={texte.consignes} />
        <Panel variant="white" title={texte.finance.title} titleLevel={3}>
          <p>{texte.finance.text}</p>
        </Panel>
      </SheetFollowUp>
    </>
  );
}

function Consignes({
  consignes,
}: {
  consignes: TexteDeLaFicheNegative["consignes"];
}) {
  return (
    <section aria-labelledby="consignes-titre">
      <h3 id="consignes-titre">{consignes.titre}</h3>
      {consignes.sousTitre && (
        <p className="fr-text--bold">{consignes.sousTitre}</p>
      )}
      {consignes.blocs.map((bloc, rang) => (
        <BlocDeConsigne bloc={bloc} key={`bloc-${rang}`} />
      ))}
    </section>
  );
}
