import { describe, expect, it } from "vitest";
import {
  Fait,
  FaitCatalogue,
  Reading,
  unFait,
  unFaitSansEffet,
} from "../../../core/socle";
import type { Rules } from "../../../core/socle/decision-engine/publicodes-decision-engine.adapter";
import { PublicodesGraphCompiler } from "../../../core/socle/decision-engine/publicodes-graph-compiler.adapter";
import { ValidatedAnswers } from "../../../core/socle/questionnaire-engine";

type Faits = {
  readonly fait_choix: Fait<string>;
  readonly fait_autre: Fait;
  readonly fait_prouve: Fait;
};

const REGLES: Rules = {
  fait_choix: { titre: "Choix" },
  fait_autre: { titre: "Autre fait" },
  cible_issue: {
    valeur: {
      variations: [
        { si: "fait_autre", alors: "'MEME'" },
        { si: "fait_choix = 'a'", alors: "'A'" },
        { si: "fait_choix = 'b'", alors: "'B'" },
        { sinon: "'C'" },
      ],
    },
  },
  cible_document: {
    valeur: {
      variations: [
        { si: "fait_autre", alors: "'DOC'" },
        { si: "fait_choix = 'a'", alors: "'X'" },
        { sinon: "'Y'" },
      ],
    },
  },
  cible_autre: { valeur: "fait_choix = 'autre'" },
};

const DONNEES = new PublicodesGraphCompiler(REGLES).compile();

const CHOIX = unFait("fait_choix").vaut(
  Reading.constant(Fait.inconnu<string>("Choix inconnu.")),
);
const AUTRE = unFait("fait_autre").sinon("Autre fait inconnu.");
const PROUVE = unFaitSansEffet("fait_prouve", {
  fait: "fait_choix",
  cibles: ["cible_issue", "cible_document"],
});

const catalogue = new FaitCatalogue<Faits>(
  ["fait_choix", "fait_autre", "fait_prouve"],
  [CHOIX, AUTRE, PROUVE],
  DONNEES,
);

const lire = (fixes: Partial<Faits> = {}) =>
  catalogue.read(new ValidatedAnswers({}), fixes);

describe("un fait prouvé sans effet par le graphe", () => {
  it("vaut oui quand toutes les valeurs du fait mènent au même résultat", () => {
    expect(lire({ fait_autre: Fait.oui("établi") }).fait_prouve).toEqual(
      Fait.oui("Toutes les valeurs de « fait_choix » mènent au même résultat."),
    );
  });

  it("reste inconnu quand un fait encore libre peut départager les valeurs", () => {
    expect(lire().fait_prouve.isInconnu()).toBe(true);
    expect(
      lire({ fait_autre: Fait.non("établi") }).fait_prouve.isInconnu(),
    ).toBe(true);
  });

  it("est omis quand le fait à valeurs est établi", () => {
    const fait = lire({
      fait_choix: Fait.valant("a", "établi"),
      fait_autre: Fait.oui("établi"),
    }).fait_prouve;
    expect(fait.isInconnu()).toBe(true);
    expect(fait.value).toBeUndefined();
  });

  it("recalcule sa preuve pour un autre jeu de faits figés", () => {
    expect(lire({ fait_autre: Fait.oui("établi") }).fait_prouve.isOui()).toBe(
      true,
    );
    expect(
      lire({ fait_autre: Fait.non("établi") }).fait_prouve.isInconnu(),
    ).toBe(true);
  });
});
