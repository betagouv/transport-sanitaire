import type { Model } from "../../../front/socle/model.types";
import { modeleDeTest } from "../modele-de-test";

type Gabarit = () => Promise<ArrayBuffer | Uint8Array>;

export function auGabarit(
  charge: (reel: Gabarit) => ReturnType<Gabarit>,
): Model {
  const { cerfa } = modeleDeTest;
  return {
    ...modeleDeTest,
    cerfa: {
      ...cerfa,
      places: Object.fromEntries(
        Object.entries(cerfa.places).map(([cle, endroits]) => [
          cle,
          { ...endroits, template: () => charge(endroits.template) },
        ]),
      ),
    },
  };
}

export function gabaritRetenu({ echoueDAbord = false } = {}) {
  let lache: () => void = () => {};
  const retenu = new Promise<void>((resolve) => {
    lache = resolve;
  });
  let chargements = 0;
  const charge = async (reel: Gabarit) => {
    chargements += 1;
    if (echoueDAbord && chargements === 1)
      throw new Error("Gabarit introuvable.");
    await retenu;
    return reel();
  };
  return { charge, lache: () => lache() };
}
