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
