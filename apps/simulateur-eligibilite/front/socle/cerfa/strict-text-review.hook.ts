// La relecture des textes stricts d'un cerfa avant son document : ceux que le
// cerfa dit à relire (`review`), chacun avec le texte à montrer et sa mesure.
// Le texte est celui que le prescripteur vient de saisir, sinon celui qu'il a
// validé, sinon celui que les réponses composent : tant qu'il n'y touche pas,
// le texte suit les réponses.
//
// Sans mesure, on ne sait pas si un texte tient : le document attend. Une
// mesure qui ne se charge pas se dit, et se retente.
//
// La saisie vit ici le temps de la page : elle repart de rien dès que `on`
// change. Qui affiche la relecture en fait des textes validés.

import { useState } from "react";
import type { CerfaDto } from "../../../core/socle/cerfa";
import type { Cerfa, StrictMeasure, StrictReview } from "./cerfa.types";
import { useMeasureAttempt } from "./measure.hook";
import { StrictEntriesService } from "./strict-entries.service";

type Texts = Readonly<Record<string, string>>;

/** Un texte à relire : ce que son champ affiche. */
type ReviewedText = {
  readonly entry: string;
  readonly review: StrictReview;
  readonly text: string;
  /** Absente tant que la mesure se charge. */
  readonly measured: StrictMeasure | undefined;
  /** La mesure ne s'est pas chargée : de quoi la retenter. */
  readonly onRetry: (() => void) | undefined;
  readonly onEdit: (text: string) => void;
};

/** Les textes à relire d'un cerfa, tels que ce DTO les donne. */
type StrictTextsReview = {
  readonly texts: readonly ReviewedText[];
  /** Un texte déborde, ou n'est pas mesuré : le document ne peut pas s'ouvrir. */
  readonly blocked: boolean;
  /** Les textes saisis sur cette page, par entrée. */
  readonly typed: Texts;
};

/** Le cerfa n'a aucun texte à relire. */
type NoReview = undefined;

/** La relecture d'un cerfa : s'il a des textes à relire, et lesquels. */
type Review = {
  /** Le cerfa a des textes à relire. */
  readonly wanted: boolean;
  /** Ses textes, lus dans un DTO, par-dessus les textes déjà validés. */
  readonly of: (dto: CerfaDto, accepted: Texts) => StrictTextsReview | NoReview;
};

/**
 * La relecture des textes de `cerfa`. La saisie vaut tant que `on` reste le
 * même.
 */
export function useStrictTextsReview(
  cerfa: Cerfa<CerfaDto> | null,
  on: unknown,
): Review {
  const entries = cerfa ? reviewedIn(cerfa) : [];
  const { measure, failed, retry } = useMeasureAttempt(
    cerfa,
    entries.length > 0,
  );
  const [saved, setSaved] = useState<{ on: unknown; typed: Texts }>();
  const typed = saved && saved.on === on ? saved.typed : {};
  const of: Review["of"] = (dto, accepted) => {
    if (entries.length === 0) return undefined;
    const texts = entries.map(({ entry, review }) => {
      const composed = StrictEntriesService.textOf(dto, entry);
      const text = typed[entry] ?? accepted[entry] ?? composed;
      return {
        entry,
        review,
        text,
        measured: measure?.(entry, text),
        onRetry: failed ? retry : undefined,
        onEdit: (edited: string) =>
          setSaved({ on, typed: { ...typed, [entry]: edited } }),
      };
    });
    const blocked = texts.some(({ measured }) => !measured?.fits);
    return { texts, blocked, typed };
  };
  return { wanted: entries.length > 0, of };
}

// ---- implémentation ----

function reviewedIn(cerfa: Cerfa<CerfaDto>) {
  return StrictEntriesService.of(cerfa).flatMap(({ entry, strict }) =>
    strict.review ? [{ entry, review: strict.review }] : [],
  );
}
