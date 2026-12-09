export type NotInTheReferentiel = undefined;

export interface KnownRattachements {
  establishmentName(
    establishmentId: string,
  ): Promise<string | NotInTheReferentiel>;
  serviceName(
    establishmentId: string,
    serviceId: string,
  ): Promise<string | NotInTheReferentiel>;
}
