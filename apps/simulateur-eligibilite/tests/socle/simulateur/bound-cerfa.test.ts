import { describe, expect, it } from "vitest";
import { Reading } from "../../../core/socle";
import { Simulation } from "../../../core/socle/simulation";
import type { Model } from "../../../front/socle/model.types";
import { BoundCerfaService } from "../../../front/socle/simulateur/screens/bound-cerfa.service";
import { modeleDeTest } from "../modele-de-test";

describe("le cerfa retenu par le modèle", () => {
  it("refuse un modèle effacé qui choisit un document sans endroits ni valeurs", () => {
    const menteur = {
      ...modeleDeTest,
      core: {
        ...modeleDeTest.core,
        cerfa: {
          ...modeleDeTest.core.cerfa,
          document: Reading.constant("inconnu"),
          values: {},
        },
      },
      cerfa: { ...modeleDeTest.cerfa, places: {} },
    } as Model;
    const context = Simulation.resume(menteur.core, {}).resultContext(
      new Date(),
    );

    expect(() => BoundCerfaService.of(menteur, context)).toThrow(
      "Le modèle choisit le document « inconnu » sans en donner les endroits et les valeurs.",
    );
  });
});
