import { describe, expect, it } from "vitest";
import {
  type Fait,
  QuestionFactory,
  ReadingFactory,
} from "../../../core/socle";
import type { Reads } from "../../../core/socle/questionnaire-engine";
import { Askability } from "../../../core/socle/relevance/askability.service";

type Questions = { avant: string; apres: boolean };
type Faits = { readonly impose: Fait };

const given = new ReadingFactory<Questions, Faits>();
const question = new QuestionFactory<Questions, Faits>();

const APRES = question
  .checkbox("apres", "Après ?", "Oui")
  .appliesWhen(given.fait("impose").isOui());

const PLACE = { validated: {}, pending: [] };

const vivante = (imposed: readonly string[]) =>
  new Askability([APRES], {
    reads: new Map<string, Reads>(),
    imposed: new Set(imposed),
  })
    .alive("avant", ["apres"], PLACE)
    .includes("apres");

describe("une question dont la garde lit un fait sans question", () => {
  it("reste vivante quand le fait est imposé par la décision", () => {
    expect(vivante(["impose"])).toBe(true);
  });

  it("reste vivante quand aucune lecture ne déclare le fait", () => {
    expect(vivante([])).toBe(true);
  });
});
