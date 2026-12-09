import type {
  ElementDuPourquoi,
  TexteDuPrescripteur,
} from "../../../../../../core/models/eligibilite/r2/orientee/texte.types";
import { NumberedCards, Panel } from "../../../../../socle";

export function PageDuPrescripteur({ texte }: { texte: TexteDuPrescripteur }) {
  return (
    <>
      {texte.pourquoi && <Pourquoi pourquoi={texte.pourquoi} />}
      <Questions questions={texte.questions} />
      <NumberedCards title="Que faire maintenant ?" items={texte.actions} />
      {texte.avertissement && <p className="fr-mt-4w">{texte.avertissement}</p>}
    </>
  );
}

type PourquoiProps = { pourquoi: NonNullable<TexteDuPrescripteur["pourquoi"]> };

function Pourquoi({ pourquoi }: PourquoiProps) {
  return (
    <Panel variant="grey" title={pourquoi.titre} divided>
      {pourquoi.elements.map((element) => (
        <Element key={element.paragraphes.join()} element={element} />
      ))}
    </Panel>
  );
}

function Element({ element }: { element: ElementDuPourquoi }) {
  return (
    <div>
      {element.titre && (
        <h3 className="fr-text--md fr-text--bold fr-mb-1v">{element.titre}</h3>
      )}
      {element.paragraphes.map((paragraphe, rang) => (
        <p
          key={paragraphe}
          className={
            rang === element.paragraphes.length - 1 ? "fr-mb-0" : undefined
          }
        >
          {paragraphe}
        </p>
      ))}
    </div>
  );
}

function Questions({ questions }: { questions: readonly string[] }) {
  if (questions.length === 0) return null;
  return (
    <Panel variant="blue" title="Questions à transmettre à la caisse">
      <p className="fr-text--sm">
        Ces questions reprennent les points non tranchés. La caisse pourra
        préciser le document, le circuit et le financeur applicables.
      </p>
      <ul>
        {questions.map((question) => (
          <li key={question}>{question}</li>
        ))}
      </ul>
    </Panel>
  );
}
