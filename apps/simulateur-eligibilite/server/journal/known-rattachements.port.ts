// Ce que la collecte demande au référentiel : le nom de l'établissement et du
// service d'un événement, s'ils y sont. Le référentiel en cache
// (`cached-referentiel.adapter.ts`) y répond.

/** Le référentiel n'a pas cet id. */
export type NotInTheReferentiel = undefined;

export interface KnownRattachements {
  /** Le nom de l'établissement au référentiel. */
  establishmentName(
    establishmentId: string,
  ): Promise<string | NotInTheReferentiel>;
  /** Le nom du service au référentiel, sous cet établissement. */
  serviceName(
    establishmentId: string,
    serviceId: string,
  ): Promise<string | NotInTheReferentiel>;
}
