// Ce que la dernière page du complément dit du document qui se prépare, sous
// ses questions : il se génère, ou sa génération a raté, et « Réessayer » la
// refait, saisies intactes. Sans préparation, la région d'état reste posée,
// vide.

import { GenerationStatus } from "../cerfa";

export function DocumentWait({
  status,
  onRetry,
}: {
  status?: "pending" | "failed";
  onRetry: () => void;
}) {
  return (
    <div className="fr-mt-2w">
      <GenerationStatus
        pending={status === "pending"}
        failed={status === "failed"}
      />
      {status === "failed" && (
        <button
          type="button"
          className="fr-btn fr-btn--secondary fr-btn--sm"
          onClick={onRetry}
        >
          Réessayer
        </button>
      )}
    </div>
  );
}
