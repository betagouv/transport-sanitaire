import type { CSSProperties } from "react";
import { SHA_COMMIT, VERSION_APP } from "../deployed-version";

export function Footer() {
  return (
    <footer className="fr-text--xs fr-no-print" style={FOOTER_STYLE}>
      Version{" "}
      <a
        className="fr-link"
        style={{ fontSize: "inherit" }}
        href={LIEN_DE_LA_VERSION}
        target="_blank"
        rel="noopener noreferrer"
        title={`Version ${VERSION_APP} - nouvelle fenêtre`}
      >
        {VERSION_APP}
      </a>{" "}
      · commit {SHA_COMMIT}
    </footer>
  );
}

const LIEN_DE_LA_VERSION = `https://github.com/betagouv/transport-sanitaire/releases/tag/${encodeURIComponent(
  `simulateur-eligibilite@${VERSION_APP}`,
)}`;

const FOOTER_STYLE: CSSProperties = {
  padding: "0.25rem 0",
  textAlign: "center",
  color: "var(--text-mention-grey)",
  backgroundColor: "var(--background-default-grey)",
  borderTopWidth: "1px",
  borderTopStyle: "solid",
  borderTopColor: "var(--border-default-grey)",
  margin: 0,
};
