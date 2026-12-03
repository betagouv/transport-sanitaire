// La saisie d'un texte libre : l'`Input` du DSFR.

import { Input } from "@codegouvfr/react-dsfr/Input";
import type { ReactElement } from "react";
import { ErrorLines } from "./ErrorLines";

type Props = {
  id: string;
  label: string;
  hint?: string;
  value: string;
  onChange: (value: string) => void;
  /** Un message par ligne, sous le champ. */
  errors?: readonly string[];
  /** Met le libellé en avant, quand le champ est la question de la page. */
  lead?: boolean;
  /** Le nombre de caractères au plus. */
  maxLength?: number;
};

export function TextField(props: Props): ReactElement {
  return (
    <Input
      label={props.label}
      hintText={props.hint}
      state={props.errors?.length ? "error" : "default"}
      stateRelatedMessage={
        props.errors?.length ? <ErrorLines errors={props.errors} /> : undefined
      }
      classes={{ label: props.lead ? "fr-text--lead" : undefined }}
      nativeInputProps={{
        id: props.id,
        name: props.id,
        type: "text",
        value: props.value,
        maxLength: props.maxLength,
        onChange: (e) => props.onChange(e.target.value),
      }}
    />
  );
}
