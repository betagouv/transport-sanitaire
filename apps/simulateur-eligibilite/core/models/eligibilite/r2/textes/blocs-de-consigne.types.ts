export type Puce = {
  readonly texte: string;
  readonly badges?: readonly string[];
};

export type BlocDeConsigne =
  | { readonly type: "paragraphe"; readonly texte: string }
  | { readonly type: "liste"; readonly puces: readonly Puce[] };
