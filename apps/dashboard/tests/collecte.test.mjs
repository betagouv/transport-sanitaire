import assert from "node:assert/strict";
import { test } from "node:test";
import { construire } from "../server/journal/cohorte.mjs";
import { Collecte } from "../server/journal/collecte.mjs";
import { indicateurs } from "../server/journal/indicateurs.mjs";

test("reprend au curseur précédent sans doubler une entrée de la dernière page", async () => {
  const asked = [];
  const provider = { pages: ({ after }) => pages(asked, after) };
  const collecte = new Collecte(provider);
  await collecte.actualiser();
  await collecte.actualiser();
  const stored = await collecte.lire();
  assert.equal(stored.events.length, 2);
  assert.deepEqual(asked, [undefined, "première-page"]);
});
async function* pages(asked, after) {
  asked.push(after);
  if (!after) yield { entries: [entree(1)], next: "première-page" };
  yield { entries: [entree(2)], next: null };
}
function entree(id) {
  const date = "2026-01-01T10:00:00Z";
  return {
    environment: "simulateur-transports-sanitaires-production",
    received_at: date,
    event: { type: "alive", occurred_at: date, event_id: `heure-${id}` },
  };
}

test("réserve les mesures aux cohortes couvertes par le schéma et le contrat du journal", async () => {
  const date = "2026-01-02";
  const entries = [
    ...signesHoraires(),
    depuis("courant", 4, "10.2.2"),
    depuis("ancien-schema", 3, "10.2.2"),
    depuis("autre-contrat", 4, "12.0.0"),
    depuis("autre-modele", 4, "10.2.2", "11.0.0"),
  ];
  const collecte = new Collecte({
    async *pages() {
      yield { entries, next: null };
    },
  });
  await collecte.actualiser();
  const source = collecte.lire();
  const cohorte = (jour, id) =>
    construire(
      source,
      { from: jour, to: jour },
      { establishment_ids: id ? [id] : [] },
    );
  assert.equal(cohorte(date, "courant").rows.length, 1);
  const mixte = cohorte(date);
  assert.equal(mixte.rows.length, 1);
  assert.match(mixte.note, /2 parcours hors contrat/);
  assert.match(mixte.note, /1 parcours de version non qualifiée/);
  for (const id of ["ancien-schema", "autre-contrat"]) {
    assert.match(cohorte(date, id).reason, /contrat/);
  }
  assert.match(cohorte(date, "autre-modele").reason, /Version non qualifiée/);
  assert.equal(cohorte("2026-01-03").rows.length, 0);
});

test("lit et affiche un événement du modèle en préversion semver", async () => {
  const entree = depuis("preversion", 5, "10.2.3", "10.2.4-rc.1");
  const collecte = new Collecte({
    async *pages() {
      yield { entries: [entree], next: null };
    },
  });
  await collecte.actualiser();
  const source = collecte.lire();
  assert.equal(source.events[0].contrat_incompatible, undefined);
  assert.equal(source.events[0].model_version, "10.2.4-rc.1");
  const cohorte = construire(
    source,
    { from: "2026-01-02", to: "2026-01-02" },
    { version_ids: ["10.2.4-rc.1"] },
  );
  assert.deepEqual(
    cohorte.rows.map((r) => r.id),
    ["preversion"],
  );
});

function signesHoraires() {
  const debut = Date.parse("2026-01-01T23:00:00Z");
  return Array.from({ length: 48 }, (_, heure) => {
    const instant = new Date(debut + heure * 3600000).toISOString();
    return {
      ...entree(heure),
      received_at: instant,
      event: {
        type: "alive",
        event_id: `heure-${heure}`,
        occurred_at: instant,
      },
    };
  });
}
function depuis(id, schema_version, version, model_version = "10.2.2") {
  const date = "2026-01-02";
  return {
    ...entree(id),
    received_at: `${date}T10:00:00Z`,
    schema_version,
    event: {
      type: "simulation_started",
      event_id: id,
      simulation_id: id,
      sequence: 1,
      occurred_at: `${date}T10:00:00Z`,
      version,
      model_version,
      establishment_id: id,
      activity_origin: "user",
      is_test: false,
    },
  };
}

test("garde sur l’événement les noms que le journal donne à son rattachement", async () => {
  const entries = [
    {
      ...depuis("nomme", 4, "10.2.2"),
      establishment_name: "CH de Voiron",
      service_name: "Urgences",
    },
    { ...depuis("hors-contrat", 3, "10.2.2"), establishment_name: "CHU" },
  ];
  const collecte = new Collecte({
    async *pages() {
      yield { entries, next: null };
    },
  });
  await collecte.actualiser();
  const [nomme, horsContrat] = collecte.lire().events;
  assert.equal(nomme.contrat_incompatible, undefined);
  assert.equal(nomme.establishment_name, "CH de Voiron");
  assert.equal(nomme.service_name, "Urgences");
  assert.equal(horsContrat.contrat_incompatible, true);
  assert.equal(horsContrat.establishment_name, "CHU");
});

test("garde les entrées de l’ancien et du nouveau schéma, avec leur rang", async () => {
  const entries = [
    depuis("version-4", 4, "10.2.2"),
    depuis("version-5", 5, "10.2.3", "10.2.3"),
  ];
  const collecte = new Collecte({
    async *pages() {
      yield { entries, next: null };
    },
  });
  await collecte.actualiser();
  const [v4, v5] = collecte.lire().events;
  assert.equal(v4.contrat_incompatible, undefined);
  assert.equal(v4.version, "10.2.2");
  assert.equal(v4.sequence, 1);
  assert.equal(v5.contrat_incompatible, undefined);
  assert.equal(v5.version, "10.2.3");
  assert.equal(v5.sequence, 1);
});

test("calcule les indicateurs quand le journal nomme l’établissement et le service", async () => {
  const depart = depuis("site", 4, "10.2.2");
  depart.event.service_id = "service";
  const phase = {
    ...depart,
    event: {
      ...depart.event,
      type: "phase_entered",
      event_id: "phase",
      sequence: 2,
      screen: "P1",
    },
    establishment_name: "Établissement témoin",
    service_name: "Service témoin",
  };
  const collecte = new Collecte({
    async *pages() {
      yield { entries: [...signesHoraires(), depart, phase], next: null };
    },
  });
  await collecte.actualiser();
  const source = collecte.lire();
  const date = "2026-01-02";
  const cohorte = construire(
    source,
    { from: date, to: date },
    { service_ids: ["service"] },
  );
  assert.equal(indicateurs(cohorte).values.S01.metrics[0].cell.value, 1);
  assert.equal(source.events.at(-1).service_name, "Service témoin");
});

function entreesAvecRangsHeterogenes() {
  const depart = depuis("site", 4, "10.2.2");
  const evenement = (id, sequence) => ({
    ...depart,
    event: {
      ...depart.event,
      type: "phase_entered",
      event_id: id,
      sequence,
      screen: "P1",
    },
  });
  const invalide = evenement("contenu-invalide", 2);
  invalide.event.screen = "hors-catalogue";
  const versionInconnue = depuis("ancienne-version", 4, "7.0.0");
  versionInconnue.event.sequence = 4;
  const schemaInconnu = depuis("ancien-schema", 3, "10.2.2");
  schemaInconnu.event.sequence = 2;
  const orphelin = evenement("orphelin", 2);
  orphelin.event.simulation_id = "sans-demarrage";
  return [
    depart,
    evenement("phase", 3),
    invalide,
    versionInconnue,
    schemaInconnu,
    orphelin,
    ...signesHoraires(),
  ];
}

test("vérifie la continuité sur les rangs identifiables du contrat courant", async () => {
  const collecte = new Collecte({
    async *pages() {
      yield { entries: entreesAvecRangsHeterogenes() };
    },
  });
  await collecte.actualiser();
  const source = collecte.lire();
  const autre = construire(
    source,
    { from: "2026-01-03", to: "2026-01-03" },
    {},
  );
  assert.equal(
    autre.noteBandeau,
    "1 parcours incomplet exclu sur l’ensemble du journal.",
  );
  assert.equal(autre.note, null);
});
