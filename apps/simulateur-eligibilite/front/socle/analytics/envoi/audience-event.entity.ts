import type { RattachementDuReferentiel } from "../../../../shared/rattachement-du-referentiel.vo";

export const EventName = {
  simulationStart: "simulation_start",
  simulationStep: "simulation_step",
  simulationComplete: "simulation_complete",
  simulationAbandon: "simulation_abandon",
  aldWithinTarget: "parcours_ald_dans_la_cible",
  aldTooManyPages: "parcours_ald_trop_de_pages",
  aldTooManyQuestions: "parcours_ald_trop_de_questions",
  aldCaisse: "parcours_ald_caisse",
} as const;

export type AudienceEventName = (typeof EventName)[keyof typeof EventName];

export type AldVerdict =
  | typeof EventName.aldWithinTarget
  | typeof EventName.aldTooManyPages
  | typeof EventName.aldTooManyQuestions
  | typeof EventName.aldCaisse;

export type NothingToCount = null;

export class AudienceEvent {
  readonly name: AudienceEventName;
  readonly serviceId?: string;
  readonly value?: number;

  constructor(name: AudienceEventName, serviceId?: string, value?: number) {
    this.name = name;
    this.serviceId = serviceId;
    this.value = value;
  }

  static of(
    name: AudienceEventName,
    rattachement: RattachementDuReferentiel | null,
    value?: number,
  ): AudienceEvent {
    return new AudienceEvent(name, rattachement?.serviceId, value);
  }
}
