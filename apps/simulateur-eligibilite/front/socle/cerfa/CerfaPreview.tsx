import { useEffect, useState } from "react";

export function CerfaPreview({ pdf }: { pdf: Blob }) {
  const url = useObjectUrl(pdf);
  return (
    url && (
      <object
        data={url}
        type="application/pdf"
        title="Aperçu du document"
        className="fr-no-print"
        style={{
          display: "block",
          width: "100%",
          aspectRatio: "210 / 297",
          maxHeight: "90vh",
          border: "1px solid var(--border-default-grey)",
        }}
      >
        <p>
          Ce navigateur ne montre pas l'aperçu du document : téléchargez-le pour
          le consulter.
        </p>
      </object>
    )
  );
}

type NoUrlYet = undefined;

function useObjectUrl(pdf: Blob): string | NoUrlYet {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    const created = URL.createObjectURL(pdf);
    setUrl(created);
    return () => URL.revokeObjectURL(created);
  }, [pdf]);
  return url;
}
