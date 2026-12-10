import assert from "node:assert/strict";
import { test } from "node:test";
import { comparerLesSeuils } from "../server/recette/comparer-les-seuils.mjs";

const debut = Date.parse("2026-01-01T10:00:00.000Z");
const at = (minutes) => new Date(debut + minutes * 60000).toISOString();
const production = "simulateur-transports-sanitaires-production";

function entree(evenement, options = {}) {
  const { environment = production, reception = evenement.occurred_at } =
    options;
  return { environment, received_at: reception, event: evenement };
}

function evenement(simulation, sequence, type, minutes, extra = {}) {
  return {
    event_id: `${simulation}:${sequence}`,
    simulation_id: simulation,
    sequence,
    type,
    occurred_at: at(minutes),
    version: "10.2.3",
    ...extra,
  };
}

function parcours(simulation, gestes, options = {}) {
  const { intention = "eligibilite_et_prescription", isTest = false } = options;
  const commun = { is_test: isTest };
  const evenements = [
    evenement(simulation, 1, "simulation_started", 0, {
      ...commun,
      activity_origin: "user",
    }),
    evenement(simulation, 2, "phase_entered", 0, {
      ...commun,
      screen: "P1",
      activity_origin: "user",
    }),
    evenement(simulation, 3, "intent_selected", 0, {
      ...commun,
      intent: intention,
      activity_origin: "user",
    }),
  ];
  for (const [rang, minutes] of gestes.entries()) {
    evenements.push(
      evenement(simulation, 4 + rang, "navigation_clicked", minutes, {
        ...commun,
        screen: "P1",
        activity_origin: "user",
      }),
    );
  }
  return evenements.map((evenement) => entree(evenement, options));
}

function parcoursSansIntention(simulation) {
  return [
    evenement(simulation, 1, "simulation_started", 0, {
      activity_origin: "user",
    }),
    evenement(simulation, 2, "phase_entered", 0, {
      screen: "P1",
      activity_origin: "user",
    }),
    evenement(simulation, 3, "navigation_clicked", 40, {
      screen: "P1",
      activity_origin: "user",
    }),
  ].map((evenement) => entree(evenement));
}

function signeDeVie(minutes) {
  return entree({
    event_id: `alive:${minutes}`,
    type: "alive",
    occurred_at: at(minutes),
    version: "10.2.3",
  });
}

function valeurs(resultat, cle) {
  return resultat.seuils.map((seuil) => seuil[cle]);
}

function journalDeReference() {
  const incomplet = parcours("incomplet", [40]);
  const horsContrat = parcours("hors-contrat", [40]).map((entree) => ({
    ...entree,
    event: { ...entree.event, version: "12.0.0" },
  }));
  return [
    ...parcours("douze", [12]),
    ...parcours("vingt", [20]),
    ...parcours("quarante", [40]),
    ...parcours("deux", [12, 32]),
    ...parcours("test", [40], { isTest: true }),
    ...parcours("staging", [40], { environment: "staging" }),
    ...parcoursSansIntention("sans-intention"),
    incomplet[0],
    incomplet[2],
    incomplet[3],
    ...horsContrat,
    signeDeVie(0),
    signeDeVie(30),
  ];
}

test("une pause de 12 minutes reprise ne compte qu’au seuil de 10", () => {
  const resultat = comparerLesSeuils([...parcours("douze", [12])], {
    asOf: at(60),
  });
  assert.deepEqual(valeurs(resultat, "closes_pour_inactivite"), [1, 1, 1]);
  assert.deepEqual(valeurs(resultat, "reprises"), [1, 0, 0]);
  assert.deepEqual(valeurs(resultat, "part_reprises_pourcent"), [100, 0, 0]);
  assert.deepEqual(resultat.pauses_reprises, {
    de_10_a_moins_de_15: 1,
    de_15_a_moins_de_30: 0,
  });
});

test("une pause de 20 minutes reprise compte aux seuils de 10 et 15", () => {
  const resultat = comparerLesSeuils([...parcours("vingt", [20])], {
    asOf: at(60),
  });
  assert.deepEqual(valeurs(resultat, "closes_pour_inactivite"), [1, 1, 1]);
  assert.deepEqual(valeurs(resultat, "reprises"), [1, 1, 0]);
  assert.deepEqual(resultat.pauses_reprises, {
    de_10_a_moins_de_15: 0,
    de_15_a_moins_de_30: 1,
  });
});

test("une pause de 40 minutes reprise compte aux trois seuils", () => {
  const resultat = comparerLesSeuils([...parcours("quarante", [40])], {
    asOf: at(60),
  });
  assert.deepEqual(valeurs(resultat, "closes_pour_inactivite"), [1, 1, 1]);
  assert.deepEqual(valeurs(resultat, "reprises"), [1, 1, 1]);
  assert.deepEqual(resultat.pauses_reprises, {
    de_10_a_moins_de_15: 0,
    de_15_a_moins_de_30: 0,
  });
});

test("deux pauses d’un même parcours comptent une simulation une fois", () => {
  const resultat = comparerLesSeuils([...parcours("deux", [12, 32])], {
    asOf: at(60),
  });
  const dix = resultat.seuils[0];
  assert.equal(dix.closes_pour_inactivite, 1);
  assert.equal(dix.reprises, 1);
  assert.deepEqual(resultat.pauses_reprises, {
    de_10_a_moins_de_15: 1,
    de_15_a_moins_de_30: 1,
  });
});

test("une fin de fenêtre sans reprise est dite en cours, pas close", () => {
  const resultat = comparerLesSeuils([...parcours("fin", [])], {
    asOf: at(20),
  });
  assert.deepEqual(valeurs(resultat, "closes_pour_inactivite"), [1, 1, 0]);
  assert.deepEqual(valeurs(resultat, "reprises"), [0, 0, 0]);
  assert.deepEqual(valeurs(resultat, "encore_en_cours"), [0, 0, 1]);
});

test("compare le journal exploitable hors tests au même arrêt, sans sortie par simulation", () => {
  const resultat = comparerLesSeuils(journalDeReference(), { asOf: at(60) });
  assert.deepEqual(valeurs(resultat, "closes_pour_inactivite"), [4, 4, 3]);
  assert.deepEqual(valeurs(resultat, "reprises"), [4, 3, 1]);
  assert.deepEqual(
    valeurs(resultat, "part_reprises_pourcent"),
    [100, 75, 33.3],
  );
  assert.deepEqual(valeurs(resultat, "encore_en_cours"), [0, 0, 2]);
  assert.deepEqual(resultat.recul, {
    debut: at(0),
    fin: at(60),
    jours: 1,
  });
  assert.deepEqual(resultat.couverture, {
    heures_attendues: 1,
    heures_signalees: 1,
    jours_sans_signal: [],
    parcours_incomplets: 1,
    evenements_hors_contrat: 4,
    parcours_non_qualifies: 1,
  });
  assert.equal("rows" in resultat, false);
});

test("la couverture compte les heures sans signe de vie", () => {
  const resultat = comparerLesSeuils(
    [...parcours("parcours", [12]), signeDeVie(0), signeDeVie(120)],
    { asOf: at(180) },
  );
  assert.deepEqual(resultat.couverture, {
    heures_attendues: 3,
    heures_signalees: 2,
    jours_sans_signal: [],
    parcours_incomplets: 0,
    evenements_hors_contrat: 0,
    parcours_non_qualifies: 0,
  });
});

test("refuse un arrêt non daté", () => {
  assert.throws(() => comparerLesSeuils([], {}), /arrêt explicite/);
});
