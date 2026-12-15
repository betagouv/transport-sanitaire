export type StartedSimulation = {
  establishmentId: string;
  startedAt: Date;
  reachedP1At: Date;
};

export interface StartedSimulations {
  reachingP1(
    establishmentIds: string[],
    environment: string,
  ): Promise<StartedSimulation[]>;
}
