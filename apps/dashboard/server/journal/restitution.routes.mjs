import { randomUUID } from "node:crypto";
import { Router } from "express";
import capacites from "../reference/capacites-par-bloc.json" with {
  type: "json",
};
import profils from "../reference/profils-compatibilite.json" with {
  type: "json",
};
import { construire } from "./cohorte.mjs";
import { dimensions } from "./dimensions.mjs";
import { etablissements } from "./etablissements.mjs";
import { membresEtablissements } from "./etablissements-series.mjs";
import { evolution, masquerIntervallesExclus } from "./evolution.mjs";
import { indicateurs } from "./indicateurs.mjs";
import {
  projectionIssuesVehicules,
  referencesIssuesVehicules,
} from "./issues-vehicules.mjs";
import { jalonsProduit, produit } from "./produit.mjs";
import { perimetreValide, requeteValide } from "./requetes-de-restitution.mjs";
import { suivreCourbe } from "./suivi-des-courbes.mjs";

const pages = new Set(capacites.map((c) => c.page));
const blocsTransports = new Set(["ID07", "ID08", "V08", "V09", "V10"]);
const blocsProduit = new Set(["K09", "K10", "K11", "P07", "P08", "P09"]);
export function restitutionRoutes(
  collecte,
  referentiel = null,
  diffusions = null,
) {
  const r = Router(),
    snapshots = new Map(),
    references = creerCatalogue(referentiel);
  r.get("/catalog", async (_req, res) => {
    const source = await collecte.lire();
    res.json({ references: await references(source), blocks: capacites });
  });
  r.post(
    "/snapshots",
    figer(collecte, { references, diffusions, referentiel }, snapshots),
  );
  r.post(["/query", "/members"], suivreCourbe, interroger(snapshots));
  return r;
}
function creerCatalogue(referentiel) {
  const catalogues = new WeakMap();
  return async function references(source) {
    if (!catalogues.has(source)) {
      const resultat = dimensions(source.events, referentiel).then((dims) => ({
        ...dims,
        ...referencesIssuesVehicules(source.events),
        milestones: jalonsProduit,
      }));
      catalogues.set(source, resultat);
      resultat.catch(() => catalogues.delete(source));
    }
    return catalogues.get(source);
  };
}
function figer(collecte, lectures, snapshots) {
  return async (req, res) => {
    const { page, period, filters } = req.body ?? {};
    if (!pages.has(page) || !perimetreValide(period, filters))
      return res.status(422).json({ title: "Période ou filtres invalides." });
    const source = await collecte.lire(),
      id = randomUUID(),
      expires = Date.now() + 900000;
    for (const [key, s] of snapshots)
      if (s.expires <= Date.now()) snapshots.delete(key);
    const c = construire(source, period, filters);
    const totals = c.available ? indicateurs(c) : null;
    snapshots.set(id, {
      c,
      period,
      source,
      filters,
      ...(await lireLaPeriode(source, period, filters, lectures)),
      owner: res.locals.compte.id,
      page,
      expires,
      totals,
      parVersion: new Map(),
    });
    res.json(decrireSnapshot(id, snapshots.get(id)));
  };
}
async function lireLaPeriode(
  source,
  period,
  filters,
  { references, diffusions, referentiel },
) {
  const [catalogue, lues] = await Promise.all([
    references(source),
    diffusions?.lire(),
  ]);
  const retenues =
    lues?.diffusions?.dansLaSelection(filters, catalogue.services) ?? null;
  return {
    references: await avecLesDeployesJamaisObserves(
      catalogue,
      retenues?.deployesAu(period.to) ?? [],
      referentiel,
    ),
    diffusions: retenues,
  };
}
async function avecLesDeployesJamaisObserves(catalogue, deployes, referentiel) {
  const observes = new Set(catalogue.establishments.map((e) => String(e.id)));
  const absents = deployes
    .filter((id) => !observes.has(id))
    .map((id) => ({ id, label: id }));
  if (!absents.length) return catalogue;
  if (referentiel) await referentiel.completer(absents, []);
  return {
    ...catalogue,
    establishments: [...catalogue.establishments, ...absents],
  };
}
function decrireSnapshot(
  id,
  { c, totals, period, page, filters, source, expires },
) {
  return {
    snapshot_id: id,
    initiated: totals?.values.S01.metrics[0].cell.value ?? null,
    coverage_note: c.noteBandeau,
    selection_coverage_note: c.note,
    page,
    period,
    filters,
    as_of: source.asOf,
    data_watermark: source.asOf,
    expires_at: new Date(expires).toISOString(),
  };
}
function interroger(snapshots) {
  return (req, res) => {
    const q = req.body ?? {};
    const s = snapshots.get(q.snapshot_id);
    if (!s || s.expires <= Date.now() || s.owner !== res.locals.compte.id)
      return res.status(409).json({ title: "Période à actualiser." });
    const cap = capacites.find(
      (b) => b.page === s.page && b.block_id === q.block_id,
    );
    if (!cap || !requeteValide(q, cap))
      return res
        .status(422)
        .json({ title: "Indicateur ou paramètres hors périmètre." });
    if (req.path === "/members") {
      if (q.block_id !== "A12" || !s.c.available)
        return res.status(422).json({ title: "Détail indisponible." });
      const membres = membresEtablissements(s.c, q, s.references, s.diffusions);
      if (!membres)
        return res
          .status(422)
          .json({ title: "Intervalle ou mesure invalide." });
      return res.json(membres);
    }
    res.json(reponse(s, q, cap));
  };
}
function reponse(s, q, cap) {
  const { data, quality } = projection(s, q, cap);
  const meta = {
    snapshot_id: q.snapshot_id,
    block_id: q.block_id,
    definition_revision: cap.definition_revision,
    as_of: s.source.asOf,
    data_watermark: s.source.asOf,
    period: s.period,
    time_basis: cap.time_bases[0],
    comparison: { mode: "consolidated" },
    quality,
  };
  const versions = s.filters.version_ids.length
    ? s.filters.version_ids
    : s.c.versions;
  if (q.block_id === "P09" && versionsParProfil(versions).size > 1)
    return reponseParVersion(s, q, cap, meta, versions);
  if (q.block_id === "P09" && s.totals)
    meta.abandonDetails = abandonDetailsPour(s.totals.abandon, versions);
  if (["S03", "S04"].includes(q.block_id) && data)
    meta.abandonDetails = abandonDetailsPour(s.totals.abandon, versions);
  return { meta, data };
}
function versionsParProfil(versions) {
  return Map.groupBy(versions, cleDeProfil);
}
function cleDeProfil(version) {
  const profil = profils.profiles[version];
  return JSON.stringify([
    profil?.questionFunnel ?? null,
    profil?.abandonAfterInvalidation ?? null,
  ]);
}
function abandonDetailsPour(abandon, versions) {
  const signatures = new Set(
    versions.map(
      (version) => profils.profiles[version]?.abandonAfterInvalidation,
    ),
  );
  if (signatures.size <= 1 && !signatures.has(undefined)) return abandon;
  return {
    ...abandon,
    afterResultInvalidation: {
      status: "unavailable",
      value: null,
      unit: "count",
      reason_code: "compatibility_missing",
    },
  };
}
function reponseParVersion(s, q, cap, meta, versions) {
  const version_payloads = [...versionsParProfil(versions).values()].map(
    (version_ids) => payloadDeVersion(s, q, cap, version_ids),
  );
  meta.comparison = { mode: "by_version" };
  const qualites = version_payloads.map((v) => v.quality);
  meta.quality = {
    status: qualites.every((v) => v.status === "unavailable")
      ? "unavailable"
      : qualites.every((v) => v.status === "complete")
        ? "complete"
        : "partial",
    warnings: [...new Set(qualites.flatMap((v) => v.warnings))],
  };
  return { meta, data: null, version_payloads };
}
function payloadDeVersion(s, q, cap, version_ids) {
  const cle = JSON.stringify(version_ids);
  if (!s.parVersion.has(cle)) {
    const c = construire(s.source, s.period, { ...s.filters, version_ids });
    s.parVersion.set(cle, {
      ...s,
      c,
      totals: c.available ? indicateurs(c) : null,
    });
  }
  const source = s.parVersion.get(cle);
  return {
    version_id: version_ids.join(" · "),
    version_ids,
    ...projection(source, q, cap),
    ...(q.block_id === "P09" && source.totals
      ? {
          abandonDetails: abandonDetailsPour(
            source.totals.abandon,
            version_ids,
          ),
        }
      : {}),
  };
}
function projection(s, q, cap) {
  const result = projeterBloc(s, q, cap);
  if (!s.c.note) return result;
  return {
    data: masquerIntervallesExclus(result.data, s.c, q.grain),
    quality: {
      status: result.data ? "partial" : "unavailable",
      warnings: [...result.quality.warnings, s.c.note],
    },
  };
}
function projeterBloc(s, q, cap) {
  if (!s.c.available)
    return {
      data: null,
      quality: { status: "unavailable", warnings: [s.c.reason] },
    };
  if (blocsTransports.has(q.block_id))
    return projectionIssuesVehicules(s.c, q, cap);
  if (blocsProduit.has(q.block_id)) return produit(s.c, q, cap, s);
  if (cap.page === "establishments") {
    const { data, warnings } = etablissements(s.c, q, s);
    return {
      data,
      quality: {
        status: data
          ? warnings.length
            ? "partial"
            : "complete"
          : "unavailable",
        warnings,
      },
    };
  }
  const data =
    cap.kind === "series"
      ? evolution(s.c, q, cap, s.totals.values)
      : s.totals.values[q.block_id];
  return {
    data: data ?? null,
    quality: {
      status: data ? "complete" : "unavailable",
      warnings: data ? [] : ["Mesure indisponible pour cette sélection."],
    },
  };
}
