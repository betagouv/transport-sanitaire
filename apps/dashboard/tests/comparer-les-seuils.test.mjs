import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { motifExclusionDuParcours } from "../server/journal/cohorte.mjs";
import {
  comparerLesSeuils,
  mesurerLeRecul,
} from "../server/recette/comparer-les-seuils.mjs";

const debut = Date.parse("2026-01-01T10:00:00.000Z");
const at = (minutes) => new Date(debut + minutes * 60000).toISOString();
const production = "simulateur-transports-sanitaires-production";

function entree(evenement, options = {}) {
  const {
    environment = production,
    reception = evenement.occurred_at,
    schema = 5,
  } = options;
  return {
    environment,
    received_at: reception,
    schema_version: schema,
    event: evenement,
  };
}

function evenement(simulation, sequence, type, minutes, extra = {}) {
  return {
    event_id: `${simulation}:${sequence}`,
    simulation_id: simulation,
    sequence,
    type,
    occurred_at: at(minutes),
    version: "10.2.3",
    model_version: "10.2.3",
    ...extra,
  };
}

function parcours(simulation, gestes, options = {}) {
  const {
    intention = "eligibilite_et_prescription",
    isTest = false,
    schema = 5,
    modele = "10.2.3",
    depart = 0,
  } = options;
  const commun = { is_test: isTest, model_version: modele };
  const evenements = [
    evenement(simulation, 1, "simulation_started", depart, {
      ...commun,
      activity_origin: "user",
    }),
    evenement(simulation, 2, "phase_entered", depart, {
      ...commun,
      screen: "P1",
      activity_origin: "user",
    }),
    evenement(simulation, 3, "intent_selected", depart, {
      ...commun,
      intent: intention,
      activity_origin: "user",
    }),
  ];
  for (const [rang, minutes] of gestes.entries()) {
    evenements.push(
      evenement(simulation, 4 + rang, "navigation_clicked", depart + minutes, {
        ...commun,
        screen: "P1",
        activity_origin: "user",
      }),
    );
  }
  return evenements.map((evenement) =>
    entree(evenement, { ...options, schema }),
  );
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
    ...parcours("schema-inconnu", [40], { schema: 999 }),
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

test("un schéma inconnu écarte le parcours entier", () => {
  const resultat = comparerLesSeuils(
    [...parcours("schema-inconnu", [40], { schema: 999 })],
    { asOf: at(60) },
  );
  assert.deepEqual(valeurs(resultat, "closes_pour_inactivite"), [0, 0, 0]);
  assert.equal(resultat.couverture.parcours_hors_contrat, 1);
  assert.deepEqual(resultat.recul, { debut: null, fin: at(60), jours: 0 });
});

test("un modèle non qualifié écarte le parcours entier", () => {
  const resultat = comparerLesSeuils(
    [...parcours("modele-inconnu", [40], { modele: "99.0.0" })],
    { asOf: at(60) },
  );
  assert.deepEqual(valeurs(resultat, "closes_pour_inactivite"), [0, 0, 0]);
  assert.equal(resultat.couverture.parcours_de_modele_non_qualifie, 1);
});

test("un dernier événement hors contrat écarte tout le parcours", () => {
  const entrees = parcours("dernier-hors-contrat", [40]);
  const journal = [
    ...entrees.slice(0, -1),
    { ...entrees.at(-1), schema_version: 999 },
  ];
  const resultat = comparerLesSeuils(journal, { asOf: at(60) });
  assert.deepEqual(valeurs(resultat, "closes_pour_inactivite"), [0, 0, 0]);
  assert.equal(resultat.couverture.parcours_hors_contrat, 1);
});

test("la couverture part du premier signe de vie, même sans simulation", () => {
  const resultat = comparerLesSeuils([signeDeVie(0), signeDeVie(1440)], {
    asOf: at(1500),
  });
  assert.deepEqual(resultat.recul, { debut: null, fin: at(1500), jours: 0 });
  assert.equal(resultat.couverture.heures_attendues, 25);
  assert.equal(resultat.couverture.heures_signalees, 2);
  assert.deepEqual(resultat.couverture.jours_sans_signal, []);
});

test("la couverture garde les jours qui précèdent le premier parcours", () => {
  const resultat = comparerLesSeuils(
    [...parcours("tardif", [0], { depart: 60 }), signeDeVie(0)],
    { asOf: at(180) },
  );
  assert.equal(resultat.recul.debut, at(60));
  assert.equal(resultat.couverture.heures_attendues, 3);
  assert.equal(resultat.couverture.heures_signalees, 1);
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
  assert.deepEqual(resultat.recul, { debut: at(0), fin: at(60), jours: 1 });
  assert.deepEqual(resultat.couverture, {
    heures_attendues: 1,
    heures_signalees: 1,
    jours_sans_signal: [],
    parcours_hors_contrat: 1,
    parcours_incomplets: 1,
    parcours_de_modele_non_qualifie: 0,
    parcours_indetermines: 1,
  });
  assert.equal("rows" in resultat, false);
});

test("calcule le recul d’un journal volumineux sans dépasser la pile", () => {
  const evenements = Array.from({ length: 150000 }, () => ({
    occurred_at: at(0),
  }));
  assert.equal(mesurerLeRecul(evenements, debut + 60000).debut, at(0));
});

test("qualifie un parcours volumineux sans dépasser la pile", () => {
  const journal = Array.from({ length: 150000 }, (_, rang) => ({
    simulation_id: "gros",
    sequence: rang + 1,
    type: rang === 0 ? "simulation_started" : "navigation_clicked",
    model_version: "10.2.3",
  }));
  assert.equal(motifExclusionDuParcours(journal), null);
});

test("la CLI exige la date d’arrêt", () => {
  const script = fileURLToPath(
    new URL("../server/recette/comparer-les-seuils.mjs", import.meta.url),
  );
  const resultat = spawnSync(process.execPath, [script], { encoding: "utf8" });
  assert.equal(resultat.status, 1);
  assert.match(resultat.stderr, /--as-of est requis/);
});

test("refuse un arrêt non daté", () => {
  assert.throws(() => comparerLesSeuils([], {}), /arrêt explicite/);
});
