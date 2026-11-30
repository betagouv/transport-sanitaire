// La forme des blocs d'une consigne : un paragraphe, ou une liste à puces.
// `BlocsDeConsigne` les tire d'un texte du catalogue.

/** Une puce de liste ; avec des badges, c'est la légende qui les introduit. */
export type Puce = {
  readonly texte: string;
  readonly badges?: readonly string[];
};

/** Un bloc d'une étape : un paragraphe, ou une liste à puces. */
export type BlocDeConsigne =
  | { readonly type: "paragraphe"; readonly texte: string }
  | { readonly type: "liste"; readonly puces: readonly Puce[] };
