// La mesure des textes stricts d'un cerfa, chargée une fois, quand on la veut :
// `pdf-lib` et le gabarit viennent avec elle, comme pour la génération. Elle
// suit le cerfa par son nom de fichier : un modèle peut en redonner une copie
// à chaque rendu. Un chargement raté se dit, et se retente à la demande.

import { useEffect, useRef, useState } from "react";
import type { CerfaDto } from "../../../core/socle/cerfa";
import type { Cerfa, StrictMeasure } from "./cerfa.types";
import { useCerfaUseCases } from "./cerfa-use-cases-in-the-tree.hook";

/** Mesure un texte destiné à un texte strict, par son entrée du DTO. */
export type Measure = (entry: string, text: string) => StrictMeasure;

/** La mesure se charge encore, ou n'est pas voulue. */
export type NotLoaded = undefined;

/** La mesure de `cerfa`, son chargement raté, et de quoi le retenter. */
export type MeasureAttempt = {
  readonly measure: Measure | NotLoaded;
  /** Le chargement a échoué : rien ne se mesure tant qu'il n'est pas retenté. */
  readonly failed: boolean;
  readonly retry: () => void;
};

/** La mesure de `cerfa`, une fois chargée. Sans cerfa, ou pas voulue : aucune. */
export function useMeasure(
  cerfa: Cerfa<CerfaDto> | null,
  wanted: boolean,
): Measure | NotLoaded {
  return useMeasureAttempt(cerfa, wanted).measure;
}

/** La mesure de `cerfa`, et ce qu'il advient de son chargement. */
export function useMeasureAttempt(
  cerfa: Cerfa<CerfaDto> | null,
  wanted: boolean,
): MeasureAttempt {
  const useCases = useCerfaUseCases();
  const [loaded, setLoaded] = useState<{ file: string; measure: Measure }>();
  const [attempt, setAttempt] = useState(0);
  const [missed, setMissed] = useState<{ file: string; attempt: number }>();
  const latest = useRef(cerfa);
  latest.current = cerfa;
  const file = cerfa?.fileName;
  const measure = loaded?.file === file ? loaded?.measure : undefined;
  const failed = missed?.file === file && missed?.attempt === attempt;
  useEffect(() => {
    const current = latest.current;
    if (!current || !file || !wanted || measure || failed || !useCases) return;
    let live = true;
    useCases.measureTheStrictTexts.execute(current).then(
      (found) => live && setLoaded({ file, measure: found }),
      (cause) => {
        console.error("[cerfa] Mesure impossible.", cause);
        if (live) setMissed({ file, attempt });
      },
    );
    return () => {
      live = false;
    };
  }, [file, wanted, measure, failed, attempt, useCases]);
  return { measure, failed, retry: () => setAttempt(attempt + 1) };
}
