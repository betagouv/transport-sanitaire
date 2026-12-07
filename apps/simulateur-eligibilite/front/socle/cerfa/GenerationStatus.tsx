// Ce qui se dit de la génération d'un cerfa : en cours, ou ratée. La région
// d'état reste posée, vide hors de l'attente, pour que les lecteurs d'écran
// entendent chaque nouvelle attente. Le document le dit à la place de son
// texte ; la page qui le prépare, sous ses questions.

const GENERATING = "Génération du document en cours…";

export function GenerationStatus({
  pending,
  failed,
}: {
  pending: boolean;
  failed: boolean;
}) {
  return (
    <>
      <p className={pending ? undefined : "fr-sr-only"} role="status">
        {pending ? GENERATING : ""}
      </p>
      {failed && (
        <div
          className="fr-alert fr-alert--error fr-alert--sm fr-mb-2w"
          role="alert"
        >
          <p>La génération du document a échoué. Réessayez.</p>
        </div>
      )}
    </>
  );
}
