export type Consent = "suivi" | "refus";

export interface ConsentSource {
  follow(onChoice: (choice: Consent) => void): void;
}
