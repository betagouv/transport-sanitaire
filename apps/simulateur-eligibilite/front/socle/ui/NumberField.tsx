// La saisie d'un nombre : l'`Input` du DSFR, avec ses bornes et son unité.

import { Input } from "@codegouvfr/react-dsfr/Input";
import type { ReactElement } from "react";
import { ErrorLines } from "./ErrorLines";

type Props = {
  id: string;
  label: string;
  hint?: string;
  min?: number;
  max?: number;
  /** N'attend qu'un entier : le clavier d'un téléphone n'offre que des chiffres. */
  integer?: boolean;
  unit?: string;
  value: number | undefined;
  /** `undefined` quand le champ est vidé : ce n'est pas zéro, c'est une absence. */
  onChange: (value: number | undefined) => void;
  /** Affichée sous la saisie, sans y toucher : la valeur reste celle tapée. */
  /** Un message par ligne, sous le champ. */
  errors?: readonly string[];
  /** Met le libellé en avant, quand le champ est la question de la page. */
  lead?: boolean;
};

export function NumberField(props: Props): ReactElement {
  return (
    <Input
      label={props.label}
      state={props.errors?.length ? "error" : "default"}
      stateRelatedMessage={
        props.errors?.length ? <ErrorLines errors={props.errors} /> : undefined
      }
      hintText={props.hint}
      classes={{ label: props.lead ? "fr-text--lead" : undefined }}
      addon={props.unit ? <Unit unit={props.unit} /> : undefined}
      nativeInputProps={{
        id: props.id,
        name: props.id,
        type: "number",
        ...constraints(props),
        value: props.value ?? "",
        onChange: (e) => props.onChange(typedNumber(e.target.value)),
        // Seule la saisie se borne : le libellé garde la largeur de la page.
        style: { maxWidth: "16rem" },
      }}
    />
  );
}

// ---- implémentation ----

// L'unité, à droite de la saisie : centrée sur sa hauteur, à 8 px d'elle.
function Unit({ unit }: { unit: string }): ReactElement {
  return (
    <span
      className="fr-label"
      style={{
        whiteSpace: "nowrap",
        alignSelf: "center",
        marginLeft: "0.5rem",
      }}
    >
      {unit}
    </span>
  );
}

// Ce que le navigateur sait du nombre attendu. Sans `step`, il signalerait
// lui-même toute décimale, dans ses mots à lui : le message vient de la
// question, pas du navigateur.
function constraints({ min, max, integer }: Props): {
  readonly min: number | undefined;
  readonly max: number | undefined;
  readonly step: 1 | "any";
  readonly inputMode: "numeric" | "decimal";
} {
  return {
    min,
    max,
    step: integer ? 1 : "any",
    inputMode: integer ? "numeric" : "decimal",
  } as const;
}

/** Le champ est vide. */
type Empty = undefined;

function typedNumber(input: string): number | Empty {
  return input.trim() === "" ? undefined : Number(input);
}
