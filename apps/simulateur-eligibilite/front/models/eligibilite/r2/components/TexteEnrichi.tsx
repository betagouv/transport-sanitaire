import { SegmentsDuTexte } from "../../../../../core/models/eligibilite/r2/textes/segments-du-texte.service";

export function TexteEnrichi({ texte }: { texte: string }) {
  return SegmentsDuTexte.de(texte).map(
    ({ cle, gras, lien, texte: morceau }) => {
      if (lien) {
        return (
          <a
            className="fr-link"
            href={lien}
            key={cle}
            rel="noopener noreferrer"
            target="_blank"
            title={`${morceau} - nouvelle fenêtre`}
          >
            {morceau}
          </a>
        );
      }
      return gras ? <strong key={cle}>{morceau}</strong> : morceau;
    },
  );
}
