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
