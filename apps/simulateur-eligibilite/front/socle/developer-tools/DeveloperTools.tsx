import type { ReactNode } from "react";

export function DeveloperTools({ children }: { children: ReactNode }) {
  return (
    <section
      aria-label="Developer tools"
      className="fr-mt-4w fr-p-2w"
      style={{
        borderWidth: "1px",
        borderStyle: "dashed",
        borderColor: "var(--border-default-grey)",
        borderRadius: "0.25rem",
        background: "var(--background-alt-grey)",
      }}
    >
      <p
        className="fr-text--xs fr-mb-1w"
        style={{
          color: "var(--text-mention-grey)",
          textTransform: "uppercase",
        }}
      >
        <span className="fr-icon-flashlight-line fr-mr-1w" aria-hidden="true" />
        Developer tools, en local seulement
      </p>
      <div className="fr-btns-group fr-btns-group--inline fr-btns-group--sm fr-btns-group--icon-left">
        {children}
      </div>
    </section>
  );
}

export function ToolButton({
  onClick,
  pressed,
  children,
}: {
  onClick: () => void;
  pressed?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      className={`fr-btn fr-btn--tertiary fr-btn--sm${pressed ? PRESSED : ""}`}
      aria-pressed={pressed}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

const PRESSED = " fr-btn--icon-left fr-icon-check-line";
