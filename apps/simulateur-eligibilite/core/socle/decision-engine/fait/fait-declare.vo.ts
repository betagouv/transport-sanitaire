import {
  type Answer,
  type Box,
  type Condition,
  Reading,
  Reads,
} from "../../questionnaire-engine/index.ts";

import { Fait } from "./fait.vo.ts";
import {
  type AnswerOf,
  type PassesOn,
  type RegleDeFait,
  regles,
} from "./regle-de-fait.vo.ts";

export type FaitSansEffet = {
  readonly fait: string;
  readonly cibles: readonly string[];
};

export class FaitDeclare<Nom extends string, Of> {
  readonly nom: Nom;
  readonly reading: Reading<Of>;
  readonly sansEffet: FaitSansEffet | undefined;

  constructor(nom: Nom, reading: Reading<Of>, sansEffet?: FaitSansEffet) {
    this.nom = nom;
    this.reading = reading;
    this.sansEffet = sansEffet;
    Object.freeze(this);
  }
}

export function unFait<Nom extends string>(nom: Nom): FaitEnCours<Nom> {
  return new FaitEnCours(nom, []);
}

export function unFaitSansEffet<Nom extends string>(
  nom: Nom,
  sansEffet: FaitSansEffet,
): FaitDeclare<Nom, Fait> {
  return new FaitDeclare(
    nom,
    new Reading(Reads.none(), () =>
      Fait.inconnu("La preuve se calcule par le graphe."),
    ),
    sansEffet,
  );
}

class FaitEnCours<Nom extends string> {
  readonly #nom: Nom;
  readonly #regles: readonly RegleDeFait[];

  constructor(nom: Nom, regles: readonly RegleDeFait[]) {
    this.#nom = nom;
    this.#regles = regles;
  }

  ouiSi(condition: Condition, raison?: string): FaitEnCours<Nom> {
    return this.applique(regles.ouiSi(condition, raison));
  }

  nonSi(condition: Condition, raison?: string): FaitEnCours<Nom> {
    return this.applique(regles.nonSi(condition, raison));
  }

  inconnuSi(condition: Condition, raison?: string): FaitEnCours<Nom> {
    return this.applique(regles.inconnuSi(condition, raison));
  }

  nonSiEcartee<Given extends Answer>(
    answer: AnswerOf<Given>,
    box: Box<Given>,
    raison?: string,
  ): FaitEnCours<Nom> {
    return this.applique(regles.nonSiEcartee(answer, box, raison));
  }

  applique(regle: RegleDeFait): FaitEnCours<Nom> {
    return new FaitEnCours(this.#nom, [...this.#regles, regle]);
  }

  sinon(raison: string): FaitDeclare<Nom, Fait> {
    const regles = this.#regles;
    const reads = Reads.union(...regles.map((regle) => regle.reads));
    return new FaitDeclare(
      this.#nom,
      new Reading(reads, (reading) => {
        for (const regle of regles) {
          const fait: Fait | PassesOn = regle.in(reading);
          if (fait) return fait;
        }
        return Fait.inconnu(raison);
      }),
    );
  }

  vaut<Of>(value: Reading<Of>): FaitDeclare<Nom, Of> {
    return new FaitDeclare(this.#nom, value);
  }
}
