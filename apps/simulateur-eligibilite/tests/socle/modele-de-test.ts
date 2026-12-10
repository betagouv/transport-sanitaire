import type { ModelSource, Models } from "../../front/socle/app";

export { model as modeleDeTest } from "./fixtures/modele-factice";
export { given } from "./fixtures/modele-factice/questionnaire";

export function seulModele(source: ModelSource): Models {
  return [{ label: "Modèle de test", load: () => source }];
}
