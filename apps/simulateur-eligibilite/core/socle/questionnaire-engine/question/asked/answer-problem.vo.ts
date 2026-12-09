export type AnswerProblem =
  | { readonly kind: "missing" }
  | { readonly kind: "nothing checked" }
  | { readonly kind: "not a number" }
  | { readonly kind: "not an integer" }
  | { readonly kind: "number below"; readonly min: number }
  | { readonly kind: "number above"; readonly max: number }
  | { readonly kind: "invalid date" }
  | { readonly kind: "date before"; readonly min: string }
  | { readonly kind: "date after"; readonly max: string }
  | { readonly kind: "invalid postal code" }
  | { readonly kind: "stated"; readonly text: string };

export type NoError = undefined;

export const MISSING: AnswerProblem = { kind: "missing" };

export function stated(text: string): AnswerProblem {
  return { kind: "stated", text };
}
