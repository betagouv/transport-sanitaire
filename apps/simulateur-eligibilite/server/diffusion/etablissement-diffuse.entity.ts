import type { StartedSimulation } from "../journal/started-simulations.port.ts";
import { JourDeParis } from "./jour-de-paris.vo.ts";

export type SansSimulation = undefined;

type RienANoter = undefined;

export type PremiereSimulationNotee = {
  ligne: number;
  jour: JourDeParis | SansSimulation;
};

export class EtablissementDiffuse {
  readonly ligne: number;
  readonly id: string;
  readonly diffuseLe: JourDeParis;
  readonly premiereSimulation: JourDeParis | SansSimulation;

  constructor(
    ligne: number,
    id: string,
    diffuseLe: JourDeParis,
    premiereSimulation: JourDeParis | SansSimulation,
  ) {
    this.ligne = ligne;
    this.id = id;
    this.diffuseLe = diffuseLe;
    this.premiereSimulation = premiereSimulation;
  }

  aNoter(
    simulations: StartedSimulation[],
  ): PremiereSimulationNotee | RienANoter {
    const observee = this.#premiereParmi(simulations);
    const enPlace = this.premiereSimulation;
    if (!enPlace) {
      return observee && { ligne: this.ligne, jour: observee };
    }
    const valide = !enPlace.precede(this.diffuseLe);
    if (valide && !observee?.precede(enPlace)) return undefined;
    return { ligne: this.ligne, jour: observee };
  }

  #premiereParmi(
    simulations: StartedSimulation[],
  ): JourDeParis | SansSimulation {
    return simulations
      .filter((simulation) => this.#compte(simulation))
      .map(({ reachedP1At }) => JourDeParis.de(reachedP1At))
      .reduce<JourDeParis | SansSimulation>(
        (premier, jour) =>
          premier === undefined || jour.precede(premier) ? jour : premier,
        undefined,
      );
  }

  #compte({ establishmentId, startedAt, reachedP1At }: StartedSimulation) {
    return (
      establishmentId === this.id &&
      !JourDeParis.de(startedAt).precede(this.diffuseLe) &&
      reachedP1At >= startedAt
    );
  }
}
