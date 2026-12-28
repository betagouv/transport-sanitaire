const $ = (s) => document.querySelector(s),
  esc = (s) =>
    String(s ?? "").replace(
      /[<>"'&]/g,
      (c) =>
        ({
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
          "&": "&amp;",
        })[c],
    );
const ico = {
  hospital:
    '<path d="M5 21V4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17M3 21h18M10 21v-4h4v4M10 8h4m-2-2v4M9 13h.1m2.9 0h.1m2.9 0h.1"/>',
  unit: '<path d="M6 4H4v5a5 5 0 0 0 10 0V4h-2M6 3v2m6-2v2M9 14v2a5 5 0 0 0 10 0v-4"/><circle cx="19" cy="9.5" r="2.4"/>',
  social:
    '<path d="m3 10 9-7 9 7M5 9v11a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9M12 12c-3-3.5-6 1 0 5 6-4 3-8.5 0-5Z"/>',
  street:
    '<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.8"/>',
  filter:
    '<path d="M3 7h3m4 0h11M3 17h10m4 0h4"/><circle cx="8" cy="7" r="2.2"/><circle cx="15" cy="17" r="2.2"/>',
  search: '<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>',
  chev: '<path d="m9 6 6 6-6 6"/>',
  edit: '<path d="m4 16 12.5-12.5a2 2 0 0 1 3 0l1 1a2 2 0 0 1 0 3L8 20l-5 1ZM15 5l4 4"/>',
  privacy:
    '<path d="M12 2c2 2 5 3 8 3v6c0 5-4 9-8 11-4-2-8-6-8-11V5c3 0 6-1 8-3Z"/><path d="m8.6 12 2.3 2.3 4.8-5"/>',
  info: '<circle cx="12" cy="12" r="9.5"/><path d="M12 16v-5M12 7.5v.1"/>',
  plus: '<path d="M5 12h14M12 5v14"/>',
  globe:
    '<circle cx="12" cy="12" r="9.5"/><path d="M2.5 12h19M12 2.5q-8 9.5 0 19 8-9.5 0-19Z"/>',
  cross: '<path d="m6 6 12 12M18 6 6 18"/>',
  check: '<path d="m4.5 12 5 5L20 6.5"/>',
  restore: '<path d="M3 5v6h6M3 11a9 9 0 1 1 2.6 7"/>',
};
ico.practitioner = ico.unit;
ico.town = ico.street;
const I = (n) =>
  '<svg class="i" aria-hidden="true" viewBox="0 0 24 24">' + ico[n] + "</svg>";
const btn = (a, t, ic = "", cl = "link", att = "") =>
  '<button type="button" class="' +
  cl +
  '" data-cmd="' +
  esc(a) +
  '" ' +
  att +
  ">" +
  (ic ? I(ic) : "") +
  esc(t) +
  "</button>";
const note = (title, body, kind = "") =>
  '<div class="notice ' +
  kind +
  '">' +
  I(kind === "ok" ? "check" : "info") +
  "<div>" +
  (title ? "<strong>" + esc(title) + "</strong>" : "") +
  esc(body) +
  "</div></div>";
const tile = (t) => '<span class="tile ' + t + '">' + I(t) + "</span>";
const txt = (n, sub) =>
  '<span class="txt"><strong>' +
  esc(n) +
  "</strong>" +
  (sub ? "<small>" + esc(sub) + "</small>" : "") +
  "</span>";
const camel = (s) =>
  (s[0].toLocaleUpperCase("fr") + s.slice(1).toLocaleLowerCase("fr"))
    .replace(
      /\b(chu|orl|uhcd|usld|ehpad|hdj|hj|ssr|ccr|c2r|hc|hs|irm|sep|cajpad|usic|b[0-9]|[dc][0-9]|uca|avc|uci|usp|osiris|vih|ivg|smur|ide|uhcd|ecg|samu|smr|cc[i]|eeg|pti)\b/gi,
      (m) => m.toUpperCase(),
    )
    .replace(
      /^(Ch[u]|Orl|Usld|Samu|Irm|Usic|Sspi|Smur|Ehpad|Cmf|Usinv|Utic)\b/g,
      (m) => m.toUpperCase(),
    )
    .replace(/\bdijon\b/g, "Dijon")
    .replace(/^Education /, "Éducation ")
    .replace(/^Geriatrie /, "Gériatrie ")
    .replace(/^Medecine /, "Médecine ")
    .replace(/^Nephrologie /, "Néphrologie ")
    .replace(/pediatri/g, "pédiatri")
    .replace(/hepatique/g, "hépatique")
    .replace(/therapeutique/g, "thérapeutique")
    .replace(/consultation$/, "consultation");
const adresseGeneraleValideeV14 = {
  ej: "210780581",
  voie: "1 boulevard Jeanne d’Arc",
  commune: "21231",
};
const A = [],
  all = new Map(),
  full = (id) => A[id].rue + ", " + A[id].ville;
const unitCity = (u) =>
  [u.cp || u.cp_site, u.ville || u.ville_site].filter(Boolean).join(" ");
const fold = (s) =>
  String(s ?? "")
    .toLowerCase()
    .replace(/œ/g, "oe")
    .replace(/æ/g, "ae")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
const annuaire = {
  fold,
  cabinetMode(q) {
    const t = fold(q);
    return /^[a-z]{2}$/.test(t)
      ? "short"
      : t.replaceAll(" ", "").length >= 3
        ? "general"
        : "idle";
  },
};
let generation = 0,
  delayed,
  requete,
  serial = 0;
function cancelLookup() {
  ++generation;
  clearTimeout(delayed);
  requete?.abort();
  requete = null;
}
function occasion(pane, run, wait = 160) {
  cancelLookup();
  const id = generation,
    owner = S(),
    node = $("#" + pane);
  const current = () =>
    id === generation && owner === S() && node && node === $("#" + pane);
  requete = new AbortController();
  delayed = setTimeout(() => {
    if (current()) run(current);
  }, wait);
}
async function post(route, body, signal = requete?.signal) {
  const res = await fetch("/api/recherche/" + route, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
    referrerPolicy: "no-referrer",
    signal,
  });
  if (!res.ok) throw Error("Indisponible");
  const data = await res.json();
  if (!Array.isArray(data.resultats) || !Number.isInteger(data.total))
    throw Error("Réponse incomplète");
  return data;
}
function adresse(rue, ville, point, source) {
  let id = A.findIndex(
    (a) =>
      a.point[0] === point[0] &&
      a.point[1] === point[1] &&
      fold(a.rue) === fold(rue) &&
      fold(a.ville) === fold(ville),
  );
  if (id < 0) id = A.push({ rue, ville, point, source }) - 1;
  const r = { key: "a" + id, t: "street", n: rue, sub: ville, a: id, tier: 0 };
  all.set(r.key, r);
  return r;
}
function titre(v) {
  const nom =
    (v.famille !== "Sanitaire" ? v.nom_court : null) ||
    v.nom ||
    v.nom_court ||
    v.eg;
  if (v.ej && !v.eg)
    return nom
      .toLocaleLowerCase("fr")
      .replace(/(^|[ -])\p{L}/gu, (m) => m.toLocaleUpperCase("fr"))
      .replace(/\b(chu|chru|ch|ght|aphp|ap|hp)\b/gi, (m) => m.toUpperCase());
  return camel(nom).replace(/\b(samsah|ehpad|cmp|chru|ch|cattp)\b/gi, (m) =>
    m.toUpperCase(),
  );
}
function objet(route, v) {
  const key = "item" + ++serial,
    tier = v.rang ?? 2;
  if (route === "adresses") {
    if (v.type === "commune")
      return {
        key: v.cp + " " + v.ville,
        n: v.ville,
        t: "town",
        sub: v.cp,
        tier: 0,
      };
    return adresse(
      v.numero + " " + v.voie,
      v.cp + " " + v.ville,
      v.point,
      v.libelle,
    );
  }
  if (route === "cabinets") {
    const profession = v.metier ? "Masseur-kinésithérapeute" : "Médecin",
      a = adresse(v.voie, v.ville, v.point, v.voie + " " + v.ville).a;
    return {
      key,
      t: "practitioner",
      profession,
      tier,
      a,
      n: v.prenom + " " + v.nom,
      sub: profession + " · " + full(a),
      mask: v.mask,
      src: v.mask & 1 ? (v.mask & 6 ? "RPPS et ROR" : "RPPS") : "ROR",
    };
  }
  if (route === "sites") {
    const hospital = v.famille === "Sanitaire";
    return {
      ...v,
      key,
      t: hospital ? "hospital" : "social",
      tier,
      n: titre(v),
      sub: [v.ej && !v.eg ? "Hôpital public" : v.famille, v.voie, v.cp, v.ville]
        .filter(Boolean)
        .join(" · "),
    };
  }
  return {
    ...v,
    key,
    t: "unit",
    n: camel(v.nom || "Service"),
    sub: [v.site, unitCity(v)].filter(Boolean).join(" · "),
    tier,
  };
}
function sourcePage(route, body) {
  return { route, body, total: null, offset: 0, queue: [], lot: null };
}
async function charger(source) {
  const data = await post(
    source.route,
    source.route === "adresses"
      ? source.body
      : { ...source.body, offset: source.offset },
  );
  if (source.lot && data.recherche !== false && source.lot !== data.lot)
    throw Error("Changement de lot");
  if (!data.resultats.length && source.offset < data.total)
    throw Error("Page incomplète");
  source.lot = data.lot;
  source.total = data.total;
  source.offset += data.resultats.length;
  source.queue.push(
    ...data.resultats.map((v) => ({
      ...objet(source.route, v),
      lot: source.lot,
    })),
  );
}
function afficherPages(id, sources, total, keep, current) {
  const el = $("#" + id),
    service = id === "services";
  options(
    service
      ? '<div role="presentation" class="unitlist"></div>' + keep
      : '<div role="presentation"></div>',
    id,
  );
  const port = service ? el.firstElementChild : el,
    target = el.firstElementChild;
  let end = 0,
    pending = null;
  const action = el.querySelector(".keep-name");
  if (action) action.id = id + "Keep";
  async function ajouter() {
    const stop = Math.min(end + 8, total);
    while (end < stop && current()) {
      const enAttente = sources.filter(
        (x) => !x.queue.length && x.offset < x.total,
      );
      if (enAttente.length) await Promise.all(enAttente.map(charger));
      if (!current()) return;
      const source = sources
        .filter((x) => x.queue.length)
        .sort((a, b) => a.queue[0].tier - b.queue[0].tier)[0];
      if (!source) throw Error("Page incomplète");
      const r = source.queue.shift();
      if (r.t !== "town") all.set(r.key, r);
      const html = row(r, r.t === "town" ? "town" : "choose");
      target.insertAdjacentHTML(
        "beforeend",
        html.replace(
          "<button ",
          '<button tabindex="-1" id="' +
            id +
            end +
            '" aria-posinset="' +
            (end + 1) +
            '" aria-setsize="' +
            total +
            '" ',
        ),
      );
      end++;
    }
  }
  function append() {
    if (!pending)
      pending = ajouter()
        .catch(() => {
          if (current()) echec(id);
        })
        .finally(() => {
          pending = null;
        });
    return pending;
  }
  menuState.set(el, { append, more: () => end < total, size: () => end });
  port.onscroll = () => {
    if (
      port.scrollTop > 0 &&
      port.scrollHeight - port.scrollTop - port.clientHeight < 100 &&
      end < total
    )
      append();
  };
  append();
}
function echec(id) {
  if (id === "editlist") $("#editlabel").textContent = "";
  const message =
    "<p>Recherche indisponible.</p>" + btn("retry", "Réessayer", "restore");
  if (id === "services") {
    options("", "services");
    $("#serviceLabel").innerHTML = message;
  } else if (id === "editlist") {
    options("", "editlist");
    $("#editout").innerHTML = message;
  } else {
    clearMatches();
    $("#outside").innerHTML = message;
  }
  announce("Recherche indisponible.");
}
function showMatches() {
  const s = S(),
    q = s.q.trim(),
    filtre = s.filter,
    p = plan(q, filtre);
  cancelLookup();
  clearMatches();
  if (!p.active) return;
  occasion("match", async (current) => {
    $("#resultsLabel").textContent = "Recherche en cours…";
    const sources = [];
    if (p.structures) sources.push(sourcePage("sites", { q, filtre }));
    if (p.services) sources.push(sourcePage("services-directs", { q }));
    if (
      p.directory &&
      (filtre === "cab" ||
        !/\b(chu|chru|hopital|ehpad|samsah|clinique)\b/.test(fold(q)))
    )
      sources.push(sourcePage("cabinets", { q, filtre }));
    if (p.address) sources.push(sourcePage("adresses", { q }));
    try {
      const retour = await Promise.allSettled(sources.map(charger));
      if (!current()) return;
      const incomplet = retour.some((v) => v.status === "rejected");
      if (incomplet && !sources.some((x) => x.total)) return echec("match");
      if (
        new Set(
          sources
            .filter(
              (x) => ["sites", "services-directs"].includes(x.route) && x.lot,
            )
            .map((x) => x.lot),
        ).size > 1
      )
        throw Error();
      const n = sources.reduce((sum, v) => sum + v.total, 0);
      if (!n && p.silent) return clearMatches();
      $("#resultsLabel").textContent = resultCount(n);
      if (n) afficherPages("match", sources, n, "", current);
      else
        options(
          empty(
            "Aucun lieu trouvé",
            "Précisez le nom ou la commune, ou recherchez directement une adresse.",
          ),
          "match",
        );
      const libre =
        !incomplet &&
        validName(q) &&
        /[a-z]/.test(fold(q)) &&
        !p.address &&
        (!p.silent || p.general);
      $("#outside").innerHTML =
        (libre ? keepName(q, "manualName", filtre === "unit") : "") +
        (!n && p.general
          ? btn("set~foreign", "Lieu à l’étranger", "globe")
          : "");
      if (incomplet)
        $("#outside").innerHTML +=
          "<p>Une partie des résultats est indisponible.</p>" +
          btn("retry", "Réessayer", "restore");
      if (sources.some((x) => x.route === "cabinets" && x.total))
        $("#outside").innerHTML +=
          '<details class="sources"><summary>Voir les données sources</summary><p>Cabinets de médecins et kinésithérapeutes libéraux. RPPS · Annuaire Santé du 18 décembre 2026. ROR · Extraits régionaux. Adresses contrôlées avec l’IGN.</p></details>';
      announce(resultCount(n));
    } catch {
      if (current()) echec("match");
    }
  });
}
function showUnits() {
  const s = S(),
    q = s.unitQ.trim();
  cancelLookup();
  options("", "services");
  $("#serviceLabel").textContent = "";
  announce("");
  const keep = validName(q) ? keepName(q, "free", true) : "";
  if (!s.entry || s.entry.manual) {
    options(keep, "services");
    return;
  }
  occasion(
    "services",
    async (current) => {
      $("#serviceLabel").textContent = "Recherche en cours…";
      try {
        const source = sourcePage("services", {
          q,
          ...(s.entry.ej ? { ej: s.entry.ej } : { eg: s.entry.eg }),
        });
        source.lot = s.entry.lot;
        await charger(source);
        if (!current()) return;
        const n = source.total;
        $("#serviceLabel").textContent = n ? resultCount(n) : "";
        if (n) afficherPages("services", [source], n, keep, current);
        else options(keep, "services");
        announce(resultCount(n));
      } catch {
        if (current()) echec("services");
      }
    },
    q ? 160 : 0,
  );
}
async function implantations(e, q) {
  const source = await post("implantations", {
    ej: e.ej,
    q: q.slice(0, 120),
    offset: 0,
  });
  if (e.lot && source.lot !== e.lot) throw Error();
  return source;
}
async function alternatives(s, q, current) {
  const { resultats } = await implantations(s.entry, q);
  const choix = new Map();
  for (const site of resultats) {
    if (!current()) return [];
    if (
      !site.voie ||
      [...choix.values()].some(
        (x) => x.voie === site.voie && x.commune === site.commune,
      )
    )
      continue;
    const id = await controle(site);
    if (id === null || id === s.chosen || choix.has(id)) continue;
    choix.set(id, {
      ...site,
      t: "street",
      a: id,
      key: "a" + id,
      n:
        [site.nom, site.nom_court].find(
          (v) => q && fold(v).includes(fold(q)),
        ) ||
        site.nom ||
        site.nom_court,
      siteChoice: true,
      sub: full(id),
    });
  }
  return [...choix.values()];
}
function showAddress() {
  const s = S(),
    q = s.editQ.trim();
  cancelLookup();
  options("", "editlist");
  $("#editlabel").textContent = "";
  $("#editout").innerHTML = "";
  if (s.reject) return showEdits(s, q, []);
  const multisite = s.entry?.ej && hasAddr(s);
  if (!multisite && (!q || !addressReady(q))) return;
  occasion("editlist", async (current) => {
    $("#editlabel").textContent = "Recherche en cours…";
    try {
      const sites =
        multisite && !looksAddress(q) ? await alternatives(s, q, current) : [];
      if (!current()) return;
      if (sites.length || !q) return showEdits(s, q, sites);
      if (!addressReady(q)) {
        $("#editlabel").textContent = "";
        return;
      }
      const result = await post("adresses", { q });
      if (!current()) return;
      showEdits(
        s,
        q,
        result.resultats.map((v) => objet("adresses", v)),
      );
    } catch {
      if (current()) echec("editlist");
    }
  });
}
function voie(s) {
  return fold(s)
    .replace(/\bbd\b/g, "boulevard")
    .replace(/\br\b/g, "rue")
    .replace(/\bav\b/g, "avenue")
    .replace(/\bche\b/g, "chemin")
    .replace(/\brte\b/g, "route")
    .replace(/\bst\b/g, "saint");
}
async function controle(v, cedex = false) {
  if (
    !v?.voie ||
    !/^\s*\d/.test(v.voie) ||
    !v.ville ||
    /\b(bp|cs)\s*\d/i.test(v.voie)
  )
    return null;
  const ville = v.ville.replace(/\s+cedex.*$/i, "").trim();
  const q = [v.voie, /cedex/i.test(v.ville) ? "" : v.cp, ville]
    .filter(Boolean)
    .join(" ");
  const retour = await post("adresses", { q });
  const exact = retour.resultats.filter((x) => {
    if (x.type !== "numero") return false;
    const ligne = voie(x.numero + " " + x.voie);
    const memeCommune = v.commune
      ? x.commune === v.commune
      : fold(ville) === fold(x.ville) &&
        (x.cp === v.cp ||
          (cedex &&
            v.cp?.length === 5 &&
            x.cp.slice(0, 2) === v.cp.slice(0, 2)));
    return (
      memeCommune &&
      (ligne === voie(v.voie) ||
        (v.commune &&
          v.voie.length === 40 &&
          ligne.startsWith(voie(v.voie)) &&
          ligne.length - voie(v.voie).length <= 5))
    );
  });
  return exact.length === 1 ? objet("adresses", exact[0]).a : null;
}
async function choisirAdresse(patch) {
  cancelLookup();
  requete = new AbortController();
  const ticket = generation;
  const r = patch.unit,
    e = patch.entry;
  state[step] = patch;
  patch.pending = true;
  refresh("panelStart");
  try {
    let id = null,
      src = "FINESS+",
      level = "site";
    if (e?.famille === "SAMSAH") {
      const extra = await post("adresses-sociales", { eg: e.eg });
      if (ticket !== generation || patch !== S()) return;
      if (extra.lot !== e.lot) throw Error();
      if (extra.total === 1) {
        const unite = extra.resultats[0],
          lieuUnite = await controle(unite, true);
        if (ticket !== generation || patch !== S()) return;
        const lieuSite = await controle(e);
        if (ticket !== generation || patch !== S()) return;
        if (lieuSite !== null && lieuUnite !== null && lieuSite !== lieuUnite) {
          Object.assign(patch, {
            pending: false,
            mode: "sam",
            lieuSite,
            lieuUnite,
            uniteSociale: unite,
          });
          return refresh("panelStart", true);
        }
        if (lieuUnite !== null && lieuSite === null) {
          id = lieuUnite;
          src = "ROR";
          level = "service";
          patch.uniteSociale = unite;
        }
      }
    }
    if (r) {
      id = await controle(r);
      if (ticket !== generation || patch !== S()) return;
      if (id !== null) {
        const memeSite =
          voie(r.voie_site) === voie(r.voie) &&
          fold(r.ville_site).replace(/ cedex.*$/, "") ===
            fold(r.ville).replace(/ cedex.*$/, "");
        src = "ROR";
        level = memeSite ? "site" : "service";
      }
    }
    if (
      !r &&
      e?.ej === adresseGeneraleValideeV14.ej &&
      !e.eg &&
      patch.mode === "free"
    ) {
      const { resultats } = await implantations(e, "");
      if (ticket !== generation || patch !== S()) return;
      const reference = adresseGeneraleValideeV14;
      const site = resultats.find(
        (v) =>
          reference.ej === e.ej &&
          v.commune === reference.commune &&
          voie(v.voie) === voie(reference.voie),
      );
      if (site) {
        id = await controle(site);
        if (id !== null) {
          level = "establishment";
          patch.generale = site;
        }
      }
    }
    if (id === null)
      id = await controle(
        r
          ? {
              voie: r.voie_site,
              ville: r.ville_site,
              cp: r.cp_site,
              commune: r.commune_site,
            }
          : e,
      );
    if (ticket !== generation || patch !== S()) return;
    Object.assign(patch, {
      pending: false,
      chosen: id,
      original: id,
      src,
      level,
      correct: id === null,
    });
    refresh(
      patch.correct ? "replace" : r ? "selectedService" : "panelStartRight",
      true,
    );
  } catch {
    if (ticket !== generation || patch !== S()) return;
    patch.pending = false;
    patch.panne = true;
    right();
    sync();
  }
}
function selected(r) {
  if (!r) return;
  const s = S();
  if (
    s.mode === "units" &&
    !s.previousService?.pending &&
    !s.previousService?.panne &&
    s.previousService?.unit?.uid === r.uid &&
    r.uid &&
    s.previousService.unit.eg === r.eg
  ) {
    state[step] = s.previousService;
    return refresh("selectedService", true);
  }
  cancelLookup();
  let patch = { ...initial(), mode: r.t, entry: r, q: s.q, filter: s.filter };
  if (r.t === "hospital") patch.mode = "units";
  else if (r.t === "unit") {
    const entry =
      s.mode === "units"
        ? s.entry
        : {
            t: "hospital",
            n: r.site,
            eg: r.eg,
            voie: r.voie_site,
            cp: r.cp_site,
            ville: r.ville_site,
            commune: r.commune_site,
            date_source: r.date_site,
            lot: r.lot,
          };
    return choisirAdresse({ ...patch, unit: r, entry });
  } else if (r.t === "social") return choisirAdresse(patch);
  else {
    if (!usable(r.a)) return;
    Object.assign(patch, { original: r.a, chosen: r.a, src: r.src || "IGN" });
  }
  state[step] = patch;
  refresh(patch.mode === "units" ? "service" : "panelStart", true);
}
function sourceInfo(s) {
  const r = s.unit,
    e = s.entry;
  let info = "";
  if (e?.t === "practitioner") {
    if (e.mask & 1)
      info +=
        "<dt>RPPS · Annuaire Santé · 18 décembre 2026</dt><dd>" +
        esc(e.n) +
        "</dd>";
    if (e.mask & 6)
      info +=
        "<dt>ROR · " +
        (e.mask & 2 ? "10 décembre 2026" : "12 octobre 2026") +
        "</dt><dd>" +
        esc(e.n) +
        "</dd>";
  }
  if (s.generale)
    info +=
      "<dt>FINESS+ · " +
      esc(s.generale.date_source) +
      "</dt><dd>" +
      esc(s.generale.eg + " · " + s.generale.nom) +
      "</dd>";
  else if (e?.date_source)
    info +=
      "<dt>FINESS+ · " +
      esc(e.date_source) +
      "</dt><dd>" +
      esc((r?.eg || e.eg || e.ej) + " · " + (r?.site || e.n)) +
      "</dd>";
  if (r)
    info +=
      "<dt>ROR · " +
      esc(r.date_source) +
      "</dt><dd>" +
      esc([r.nom, r.voie, r.cp, r.ville].filter(Boolean).join(" · ")) +
      "</dd>";
  if (s.uniteSociale)
    info +=
      "<dt>ROR · " +
      esc(s.uniteSociale.date_source) +
      "</dt><dd>" +
      esc(
        [s.uniteSociale.voie, s.uniteSociale.cp, s.uniteSociale.ville]
          .filter(Boolean)
          .join(" "),
      ) +
      "</dd>";
  if (s.mode === "free")
    info += "<dt>Service</dt><dd>Service saisi librement</dd>";
  return info;
}

const resultCount = (n) =>
  n ? n + " résultat" + (n > 1 ? "s" : "") : "Aucun résultat";
const textOrder = new Intl.Collator("fr", {
  sensitivity: "base",
  numeric: true,
});
const isPostcode = (q) => /^\d{5}$/.test(q);
const finessNumber = (q) => /^(?:[0-9]{2}|2[AB])[0-9]{7}$/i.test(q);
const roadLead =
  /^(?:ru|rue|av|avenue|bd|bvd|boulevard|ch|chemin|rte|route|place|pl|allee|impasse|quai|cours|cour|square|passage|voie|lotissement|lieu dit)(?: |$)/;
function addressReady(q) {
  const value = annuaire.fold(q);
  return (
    isPostcode(value) || /^\d+ [a-z]/.test(value) || /[a-z]{2}/.test(value)
  );
}
function looksAddress(q) {
  const key = annuaire.fold(q);
  return (
    !finessNumber(key) &&
    (/^\d/.test(key) || (key !== "ch" && roadLead.test(key)))
  );
}
function plan(q, filter) {
  const value = annuaire.fold(q),
    length = value.replace(/ /g, "").length;
  const general = filter === "all",
    digits = /^\d+$/.test(value);
  const street = filter === "street" || (general && looksAddress(q));
  const mode = annuaire.cabinetMode(q);
  const directory =
    (filter === "cab" || (general && !street)) &&
    !digits &&
    !finessNumber(value) &&
    mode !== "idle";
  const enough = length >= 2 && (!digits || finessNumber(value));
  const structures =
    !street &&
    (general || filter === "hospital" || filter === "social") &&
    (enough || (general && length === 1 && !digits));
  const services =
    !street &&
    (general || filter === "unit") &&
    enough &&
    !digits &&
    !finessNumber(value);
  const address = street && addressReady(q);
  return {
    general,
    structures,
    services,
    address,
    directory,
    silent:
      filter === "cab" ? mode !== "general" : general && length < 3 && !address,
    active: !!value && (structures || services || address || directory),
  };
}
const menuState = new WeakMap();
function options(html, id) {
  const el = $("#" + id);
  cursor = -1;
  menuState.delete(el);
  el.onscroll = null;
  el.innerHTML = html;
  el.scrollTop = 0;
  el.hidden = !html;
  el.querySelectorAll(".option").forEach((o, i) => (o.id = id + i));
  document
    .querySelectorAll('input[aria-controls="' + id + '"]')
    .forEach((x) => {
      x.removeAttribute("aria-activedescendant");
      x.setAttribute("aria-expanded", String(!!html));
    });
}
function listOptions(id, items, renderRow, keep = "") {
  const el = $("#" + id);
  const service = id === "services";
  options(
    service
      ? '<div role="presentation" class="unitlist"></div>' + keep
      : '<div role="presentation"></div>',
    id,
  );
  const port = service ? el.firstElementChild : el;
  const target = el.firstElementChild;
  let end = 0;
  function append() {
    if (end >= items.length) return;
    const stop = Math.min(end + 8, items.length);
    const batch = [];
    for (; end < stop; end++) {
      const r = items[end].materialize?.() || items[end];
      if (r.t === "practitioner") all.set(r.key, r);
      const html = renderRow(r);
      batch.push(
        html.replace(
          "<button ",
          '<button tabindex="-1" id="' +
            id +
            end +
            '" aria-posinset="' +
            (end + 1) +
            '" aria-setsize="' +
            items.length +
            '" ',
        ),
      );
    }
    target.insertAdjacentHTML("beforeend", batch.join(""));
  }
  const state = { append, more: () => end < items.length, size: () => end };
  menuState.set(el, state);
  const action = el.querySelector(".keep-name");
  if (action) action.id = id + "Keep";
  append();
  port.onscroll = () => {
    if (
      port.scrollTop > 0 &&
      port.scrollHeight - port.scrollTop - port.clientHeight < 110
    )
      append();
  };

  while (
    port.clientHeight > 0 &&
    port.scrollHeight <= port.clientHeight &&
    state.more()
  )
    append();
}
function keepName(q, command, service = false) {
  return (
    '<button type="button" class="option keep-name" ' +
    (command === "free" ? 'role="option" aria-selected="false" ' : "") +
    'data-cmd="' +
    command +
    '">' +
    I("plus") +
    "<span>Utiliser <strong>« " +
    esc(q) +
    " »</strong> comme nom" +
    (service ? " de service" : "") +
    "</span></button>"
  );
}
function empty(title, body) {
  return (
    '<div class="empty"><h3>' +
    esc(title) +
    '</h3><p class="muted">' +
    esc(body) +
    "</p></div>"
  );
}
function clearMatches() {
  $("#resultsLabel").textContent = "";
  $("#outside").innerHTML = "";
  options("", "match");
  announce("");
}
const countries = (() => {
  const codes =
    "AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS XK YE YT ZA ZM ZW".split(
      " ",
    );
  const french = new Set("FR BL GF GP MF MQ NC PF PM RE TF WF YT".split(" "));
  const aliases = {
    GB: [
      "Angleterre",
      "Grande Bretagne",
      "Écosse",
      "Pays de Galles",
      "Irlande du Nord",
      "UK",
      "United Kingdom",
    ],
    US: ["USA", "États Unis d’Amérique", "United States", "Etatsunis"],
    CH: ["Schweiz", "Svizzera"],
    BE: ["België", "Belgien"],
    DE: ["Deutschland"],
    NL: ["Hollande", "Nederland"],
    ES: ["España"],
    IT: ["Italia"],
    AT: ["Österreich"],
    GR: ["Hellas"],
    LU: ["Luxemburg"],
    CZ: ["République tchèque"],
    CI: ["Cote dIvoire"],
    CD: ["RDC", "République démocratique du Congo"],
    CG: ["République du Congo"],
    VA: ["Vatican"],
    AE: ["Émirats", "EAU"],
    TR: ["Türkiye"],
    VN: ["Vietnam"],
    PS: ["Palestine"],
    KR: ["Corée du Sud"],
    MK: ["Macédoine"],
    FR: ["France métropolitaine", "République française", "Métropole", "FRA"],
    GF: ["Guyane"],
    RE: ["Réunion"],
  };
  const fr = new Intl.DisplayNames("fr", { type: "region" }),
    en = new Intl.DisplayNames("en", { type: "region" });
  const fold = annuaire.fold;
  const entries = codes.map((key) => {
    const n = { HK: "Hong Kong", MO: "Macao" }[key] || fr.of(key);
    return {
      key,
      n,
      t: "globe",
      label: fold(n),
      domestic: french.has(key),
      names: [n, en.of(key), ...(aliases[key] || [])].map(fold),
    };
  });
  const find = (text) => {
    const name = fold(text);
    return entries.find((c) => c.label === name);
  };
  const isFrance = (text) => {
    const q = fold(text);
    return (
      !!q &&
      entries.some(
        (c) => c.domestic && (c.names.includes(q) || c.key.toLowerCase() === q),
      )
    );
  };
  function search(text) {
    const q = fold(text),
      terms = q.split(" ");
    const matches = entries
      .filter((c) => !c.domestic)
      .map((c) => {
        const tier = !q
          ? 1
          : c.label === q
            ? 0
            : c.label.startsWith(q)
              ? 1
              : c.key.toLowerCase() === q
                ? 2
                : c.names.includes(q)
                  ? 2
                  : terms.every((t) =>
                        c.label.split(" ").some((x) => x.startsWith(t)),
                      )
                    ? 3
                    : c.names.some((v) => v.startsWith(q))
                      ? 4
                      : 5;
        return { ...c, tier };
      })
      .filter((c) => c.tier < 5)
      .sort((a, b) => a.tier - b.tier || textOrder.compare(a.n, b.n));

    return matches.some((c) => c.tier < 4)
      ? matches.filter((c) => c.tier < 4)
      : matches;
  }
  return {
    find,
    isFrance,
    search,
    byCode: (code) => entries.find((c) => c.key === code && !c.domestic),
  };
})();
function closeCountryList() {
  options("", "countryList");
  $("#countryCount").textContent = "";
  announce("");
}
function suggestCountries(browse = false) {
  const q = S().country.trim();
  closeCountryList();
  if (!browse && !q) return;
  const list = countries.search(q);
  if (!list.length && countries.isFrance(q)) return;
  const label = resultCount(list.length);
  $("#countryCount").textContent = label;
  announce(label);
  if (list.length) listOptions("countryList", list, (r) => row(r, "country"));
}
function useCountry(key) {
  const item = countries.byCode(key);
  if (!item || S().mode !== "foreign") return;
  const s = S();

  if (s.addressCountryKey !== key) s.foreign = "";
  s.addressCountryKey = key;
  s.countryKey = key;
  s.country = item.n;
  $("#country").value = item.n;
  s.validated = false;
  closeCountryList();
  right();
  sync();
  focus("foreign");
}
const filters = {
  all: "Tous les lieux",
  hospital: "Établissements sanitaires",
  unit: "Services de soins",
  social: "Ville et médico-social",
  street: "Adresses",
  cab: "Cabinet libéral",
  foreign: "À l’étranger",
};
const steps = ["Départ", "Arrivée", "Résumé"];
const pageTitles = ["Lieu de prise en charge", "Lieu de destination", "Résumé"];
const initial = () => ({
  mode: "lookup",
  q: "",
  filter: "all",
  entry: null,
  unit: null,
  unitQ: "",
  free: "",
  extra: "",
  extraOpen: false,
  country: "",
  countryKey: "",
  addressCountryKey: "",
  foreign: "",
  chosen: null,
  original: null,
  src: "",
  correct: false,
  editQ: "",
  reject: false,
  choice: "",
  validated: false,
});
let state = [initial(), initial()],
  step = 0,
  fromReview = false,
  cursor = -1;
const S = () => state[step];
function usable(id) {
  const a = Number.isInteger(id) ? A[id] : null;
  if (
    !a?.rue?.trim() ||
    !a.ville?.trim() ||
    /^(bp|cs|boîte postale)\b/i.test(a.rue.trim())
  )
    return false;
  const [lon, lat] = a.point || [];
  return (
    Number.isFinite(lon) &&
    Number.isFinite(lat) &&
    Math.abs(lon) <= 180 &&
    Math.abs(lat) <= 90 &&
    (lon !== 0 || lat !== 0)
  );
}
const hasAddr = (s) => usable(s.chosen);
const countryReady = (s) =>
  !!s.countryKey && countries.byCode(s.countryKey)?.n === s.country;
const foreignOk = (s) =>
  countryReady(s) &&
  s.addressCountryKey === s.countryKey &&
  s.foreign.trim().length > 3;
const validName = (value) => value.trim().length >= 2;
const manualLabels = {
  cab: ["Nom du cabinet", "Précisez l’adresse du cabinet", "Cabinet libéral"],
  unit: ["Nom du service", "Précisez l’adresse du service", "Service de soins"],
  social: [
    "Nom du lieu",
    "Précisez l’adresse du lieu",
    "Ville et médico-social",
  ],
  all: ["Nom du lieu", "Précisez l’adresse du lieu", ""],
};
const manualInfo = (s) => manualLabels[s.filter] || manualLabels.all;
const valid = (s) =>
  s.mode === "foreign"
    ? foreignOk(s)
    : !s.correct &&
      hasAddr(s) &&
      (!(s.mode === "free" || s.mode === "cab") || validName(s.free));
const label = (s) =>
  s.unit
    ? s.unit.n
    : s.mode === "free" || s.mode === "cab"
      ? s.free.trim()
      : s.entry?.t === "street"
        ? ""
        : s.entry?.n || "";
const lookup = (id, value, placeholder, description, ctrl) =>
  '<div class="search">' +
  I("search") +
  '<input autocomplete="off" type="text" inputmode="search" autocorrect="off" spellcheck="false" maxlength="' +
  (["query", "service"].includes(id) ? 120 : 160) +
  '" id="' +
  id +
  '" value="' +
  esc(value) +
  '" placeholder="' +
  esc(placeholder) +
  '" aria-label="' +
  esc(description) +
  '" aria-controls="' +
  ctrl +
  '" aria-autocomplete="list" aria-expanded="true" role="combobox">' +
  btn(
    "clear-" + id,
    "",
    "cross",
    "close",
    'id="clear-' +
      id +
      '" aria-label="Effacer la recherche" ' +
      (!value ? "hidden" : ""),
  ) +
  "</div>";
const row = (r, cmd = "choose", sub = null) =>
  '<button role="option" aria-selected="false" type="button" class="option" data-cmd="' +
  cmd +
  "~" +
  esc(r.key) +
  '">' +
  tile(r.t) +
  txt(r.n, sub || r.sub) +
  I("chev") +
  "</button>";
const announce = (str) => {
  $("#live").textContent = str;
};
const focus = (id, end = false) => {
  const el = $("#" + id);
  if (!el) return;
  el.focus({ preventScroll: true });
  if (end && el.setSelectionRange)
    el.setSelectionRange(el.value.length, el.value.length);
};
function syncPresentation() {
  const s = S(),
    left = $("#left"),
    grid = $(".grid");
  $("#view").dataset.mode = s ? s.mode : "summary";
  grid.classList.toggle("summary-grid", !s);
  if (!s) return;
  left.classList.toggle("form-context", !!s.entry);
}
function ensureAddressVisible() {
  if (step === 2 || !$("#right").firstElementChild) return;
  const address = $("#right");
  const start = $("#left");
  const box = address.getBoundingClientRect();
  const top =
    document.querySelector("header").getBoundingClientRect().height + 18;
  const upper = box.top < top && window.scrollY > 70;
  if (box.top + Math.min(190, box.height) > window.innerHeight || upper) {
    if (start.getBoundingClientRect().height + top + 218 < window.innerHeight)
      start.scrollIntoView({ block: "start" });
    else address.scrollIntoView({ block: "start" });
  }
}
function go(to, review = false) {
  cancelLookup();
  step = to;
  fromReview = review;
  render();
  window.scrollTo(0, 0);
  focus("titlePage");
}
function render() {
  cursor = -1;
  $("#stepper").innerHTML = steps
    .map((t, i) => {
      const b = "<b>" + (i < step ? I("check") : i + 1) + "</b>" + t;
      return (
        '<li class="' +
        (i < step ? "done" : "") +
        '">' +
        (i < step
          ? '<button class="step" type="button" data-cmd="go~' +
            i +
            '">' +
            b +
            "</button>"
          : '<span class="step" ' +
            (i === step ? 'aria-current="step"' : "") +
            ">" +
            b +
            "</span>") +
        "</li>"
      );
    })
    .join("");
  const title = pageTitles[step];
  document.title = title + " · Référentiel d’adresses";
  $("#live").textContent = "";
  $("#main").classList.toggle("is-summary", step === 2);
  const lead =
    step === 2
      ? '<h1 id="titlePage" class="lead" tabindex="-1">' + title + "</h1>"
      : "";
  const back = step === 1 && !fromReview ? btn("back", "Précédent") : "";
  const next =
    step === 2
      ? btn("reset", "Recommencer", "restore", "btn")
      : btn(
          "next",
          fromReview
            ? "Revenir au résumé"
            : step === 0
              ? "Passer à l’arrivée"
              : "Voir le résumé",
          "",
          "btn",
          'id="next" disabled',
        );
  $("#view").innerHTML =
    lead +
    '<div class="grid"><section id="left" class="panel" aria-label="' +
    (step === 2 ? steps[0] : title) +
    '"></section><section id="right" class="panel" aria-label="' +
    (step === 2 ? steps[1] : "Vérification de l’adresse") +
    '"></section></div><div class="foot"><div class="actions">' +
    back +
    next +
    "</div></div>";
  if (step === 2) {
    review();
    syncPresentation();
    return;
  }
  if (S().pending) return choisirAdresse({ ...S() });
  left();
  right();
  sync();
}
function sync() {
  const s = S();
  $("#next").disabled = !valid(s);
  if ($("#clear-country")) $("#clear-country").hidden = !s.country;
  if ($("#clear-query")) $("#clear-query").hidden = !s.q;
  if ($("#clear-service")) $("#clear-service").hidden = !s.unitQ;
  if ($("#clear-replace")) $("#clear-replace").hidden = !s.editQ;
  syncPresentation();
}
function left() {
  const s = S(),
    el = $("#left");
  if (s.mode === "lookup") {
    el.innerHTML =
      '<div class="title"><h1 id="titlePage" tabindex="-1">' +
      pageTitles[step] +
      '</h1><div class="filterwrap">' +
      btn(
        "filter",
        s.filter === "all"
          ? "Filtrer"
          : {
              hospital: "Sanitaire",
              unit: "Services",
              social: "Médico-social",
              street: "Adresses",
              cab: "Cabinet libéral",
            }[s.filter],
        "filter",
        "link filterbtn" + (s.filter === "all" ? "" : " active"),
        'id="filter" aria-expanded="false" aria-controls="menu"',
      ) +
      '<div id="menu" hidden class="pop" role="group" aria-label="Filtrer par type de lieu">' +
      Object.entries(filters)
        .map(([v, n]) =>
          btn(
            "set~" + v,
            n,
            s.filter === v ? "check" : "",
            "",
            'aria-pressed="' + (s.filter === v) + '"',
          ),
        )
        .join("") +
      "</div></div></div>" +
      lookup(
        "query",
        s.q,
        "Établissement, service, professionnel ou adresse",
        "Établissement, service, professionnel ou adresse",
        "match",
      ) +
      '<div class="subhead" id="resultsLabel"></div><div id="match" role="listbox" aria-labelledby="resultsLabel"></div><div id="outside"></div>';
    showMatches();
    return;
  }
  const title =
    s.mode === "foreign"
      ? "Lieu à l’étranger"
      : s.mode === "cab"
        ? manualInfo(s)[2] || "Lieu sélectionné"
        : s.mode === "street"
          ? "Adresse sélectionnée"
          : "Lieu sélectionné";
  el.innerHTML =
    '<h1 id="titlePage" class="sr" tabindex="-1">' +
    pageTitles[step] +
    '</h1><div class="title"><h2 id="panelStart" tabindex="-1">' +
    title +
    "</h2>" +
    btn("other", "Modifier le lieu", "edit") +
    "</div>";
  if (s.mode === "foreign") {
    el.insertAdjacentHTML(
      "beforeend",
      '<label class="field" for="country">Pays</label>' +
        lookup(
          "country",
          s.country,
          "Par exemple, Belgique",
          "Pays",
          "countryList",
        ) +
        '<div class="subhead" id="countryCount"></div><div id="countryList" role="listbox" aria-label="Pays" hidden></div><div id="errorCountry"></div><div id="foreignField"></div>',
    );
    options("", "countryList");
    return;
  }
  if (s.entry) {
    el.insertAdjacentHTML(
      "beforeend",
      '<div class="pick">' +
        tile(s.entry.t) +
        txt(
          s.entry.n,
          s.mode === "practitioner" ? s.entry.profession : s.entry.sub,
        ) +
        "</div>",
    );
  }
  if (s.mode === "units") {
    el.insertAdjacentHTML(
      "beforeend",
      '<label for="service" class="field">Précisez le service concerné</label>' +
        lookup(
          "service",
          s.unitQ,
          "Nom du service",
          "Précisez le service concerné",
          "services",
        ) +
        '<div class="subhead" id="serviceLabel"></div><div id="services" role="listbox" aria-label="Suggestions de services" hidden></div>',
    );
    showUnits();
    return;
  }
  if (s.mode === "unit" || s.mode === "free") {
    const detail = s.unit
      ? [s.unit.site, unitCity(s.unit)].filter(Boolean).join(" · ")
      : "";
    el.insertAdjacentHTML(
      "beforeend",
      '<div class="pick" id="selectedService" tabindex="-1">' +
        tile("unit") +
        txt(label(s), detail) +
        "</div>" +
        btn("units", "Modifier le service", "edit"),
    );
  }
  if (s.mode === "sam" && hasAddr(s))
    el.insertAdjacentHTML(
      "beforeend",
      btn("samagain", "Comparer à nouveau les adresses"),
    );
  if (s.mode === "cab") {
    el.insertAdjacentHTML(
      "beforeend",
      '<label class="field" for="free">' +
        manualInfo(s)[0] +
        '</label><input class="text" id="free" autocomplete="off" maxlength="160" value="' +
        esc(s.free) +
        '" placeholder="' +
        manualInfo(s)[0] +
        '">',
    );
  }
}
function reference(id) {
  const a = A[id];
  return (
    '<div class="reference">' +
    I("street") +
    '<div><div class="place">' +
    esc(a.rue) +
    '</div><div class="city">' +
    esc(a.ville) +
    "</div></div></div>"
  );
}
function source(s) {
  const id = s.chosen,
    modified = id !== s.original,
    mode = s.mode;
  const origin = modified
    ? "Adresse modifiée"
    : mode === "practitioner"
      ? "Adresse du cabinet"
      : s.mode === "sam"
        ? s.choice
        : s.level === "service"
          ? "Adresse de l’unité"
          : s.level === "site"
            ? "Adresse générale du site"
            : s.level === "establishment"
              ? "Adresse générale de l’établissement"
              : s.src === "IGN"
                ? "Adresse sélectionnée"
                : "Adresse de l’établissement";
  const src = modified ? s.correctionSrc || "IGN" : s.src;
  return {
    origin,
    via: src === "IGN" ? "IGN" : src + " · Coordonnées IGN",
    modified,
  };
}
function tag(t) {
  return '<span class="tag">' + esc(t) + "</span>";
}
function extraFields(s) {
  const open = s.extraOpen || !!s.extra.trim();
  const action = btn(
    "extra-toggle",
    "Ajouter un complément",
    "",
    "extra-action",
    'id="toggle-extra" aria-controls="extra-field" aria-expanded="' +
      open +
      '"',
  );
  return (
    action +
    '<div class="extra-field" id="extra-field"' +
    (open ? "" : " hidden") +
    '><label class="sr" for="extra">Complément d’accès (facultatif)</label><input id="extra" class="text" type="text" autocomplete="off" maxlength="150" value="' +
    esc(s.extra) +
    '" placeholder="Bâtiment, entrée, étage…"></div><p id="extra-preview" class="extra-preview" hidden></p>'
  );
}
function addrContent(s, review = false) {
  if (s.mode === "foreign")
    return (
      '<div class="reference">' +
      I("globe") +
      '<div><div dir="auto" class="place foreign-lines">' +
      esc(s.foreign.trim()) +
      '</div><div class="city">' +
      esc(countries.find(s.country)?.n || s.country.trim()) +
      "</div></div></div>" +
      (review
        ? ""
        : '<p class="via">Adresse au format local, sans vérification automatique.</p>')
    );
  const { origin, via, modified } = source(s),
    id = s.chosen;
  let html = reference(id);
  if (review) {
    const extra = s.extra.trim();
    if (extra)
      html +=
        '<p class="complement"><span class="sr">Complément d’accès, </span>' +
        esc(extra) +
        "</p>";
  } else {
    html += extraFields(s);
  }
  if (modified)
    html +=
      '<div class="original"><strong class="muted">Proposition initiale</strong><p>' +
      esc(full(s.original)) +
      "</p>" +
      (review ? "" : btn("restore", "Rétablir l’adresse initiale", "restore")) +
      "</div>";
  if (!review)
    html +=
      '<details class="sources"><summary>Voir les données sources</summary><dl><dt>' +
      esc(origin) +
      "</dt><dd>" +
      esc(via) +
      "</dd>" +
      sourceInfo(s) +
      "<dt>Localisation IGN</dt><dd>" +
      esc(A[id].source) +
      "</dd><dd>Latitude " +
      A[id].point[1] +
      " · Longitude " +
      A[id].point[0] +
      "</dd></dl></details>";
  return html;
}
function right() {
  const s = S(),
    el = $("#right");
  if (s.mode === "lookup" || s.mode === "units") {
    el.replaceChildren();
    return;
  }
  if (s.mode === "foreign") {
    const slot = $("#foreignField");
    if (!countryReady(s)) slot.replaceChildren();
    else if (!$("#foreign"))
      slot.innerHTML =
        '<label class="field" for="foreign">Adresse complète</label><textarea class="text" id="foreign" rows="4" maxlength="260" placeholder="Nom du lieu, voie, commune, code postal si nécessaire" autocomplete="off">' +
        esc(s.foreign) +
        '</textarea><p class="hint">Utilisez le format d’adresse du pays indiqué.</p>';
    const ok = foreignOk(s),
      fr = countries.isFrance(s.country);
    $("#errorCountry").innerHTML =
      fr && s.country.trim().length > 1
        ? note(
            "Pays à vérifier",
            "Pour une adresse en France, revenez à la recherche de lieu.",
            "warn",
          ) + btn("all", "Rechercher en France")
        : "";
    el.innerHTML = ok
      ? '<h2 class="title">Adresse à vérifier</h2>' + addrContent(s)
      : "";
    return;
  }

  if (s.pending) {
    el.innerHTML = '<p role="status">Vérification de l’adresse…</p>';
    return;
  }
  if (s.panne) {
    el.innerHTML =
      '<p role="status">Recherche d’adresse indisponible.</p>' +
      btn("retenterAdresse", "Réessayer", "restore");
    return;
  }
  if (s.mode === "sam" && !hasAddr(s) && !s.correct) {
    el.innerHTML =
      "<h2>Deux lieux possibles</h2>" +
      [
        [s.lieuUnite, "Unité du SAMSAH", "Choisir l’unité"],
        [s.lieuSite, "Établissement", "Choisir l’établissement"],
      ]
        .map(
          ([id, t, a]) =>
            '<div class="suggestion">' +
            tag(t) +
            reference(id) +
            btn("samaddr~" + id, a, "", "btn secondary small") +
            "</div>",
        )
        .join("");
    return;
  }
  if (s.correct) {
    el.innerHTML =
      '<div class="title"><h2>' +
      (s.original !== null
        ? "Éditer l’adresse"
        : s.mode === "cab"
          ? manualInfo(s)[1]
          : manualLabels.unit[1]) +
      "</h2>" +
      (hasAddr(s) ? btn("cancel", "Annuler") : "") +
      "</div>" +
      (hasAddr(s)
        ? '<p class="hint">Adresse actuelle · ' + esc(full(s.chosen)) + "</p>"
        : "") +
      lookup(
        "replace",
        s.editQ,
        s.entry?.ej ? "Site, voie ou commune" : "Numéro, voie ou commune",
        s.entry?.ej
          ? "Rechercher un site ou une adresse"
          : "Rechercher une adresse",
        "editlist",
      ) +
      '<div class="subhead" id="editlabel"></div><div id="editlist" role="listbox" class="editlist" aria-labelledby="editlabel"></div><div id="editout"></div>';
    showAddress();
    return;
  }
  const noName = s.mode === "cab" && !validName(s.free);
  el.innerHTML =
    '<div class="title"><h2 id="panelStartRight" tabindex="-1">Adresse retenue</h2>' +
    btn("edit", "Éditer l’adresse", "edit") +
    "</div>" +
    addrContent(s) +
    '<p class="muted" id="required" ' +
    (noName ? "" : "hidden") +
    ">Saisissez un nom pour poursuivre.</p>";
}
function showEdits(s, q, rows, err = false) {
  const count = rows.length;
  const title =
    err && !count
      ? "Recherche incomplète"
      : s.reject
        ? "Sélection à préciser"
        : !q && s.entry?.ej
          ? fold(s.entry.n).startsWith("chu ")
            ? "Autres adresses du CHU"
            : "Autres adresses de l’établissement"
          : resultCount(count);
  $("#editlabel").textContent = title;
  const missing = empty(
    s.reject ? "Aucune proposition retenue" : "Aucune adresse trouvée",
    "Précisez le numéro ou la commune. Sélectionnez une adresse proposée pour continuer.",
  );
  if (count)
    listOptions("editlist", rows, (r) =>
      r.t === "town"
        ? row(r, "town")
        : r.siteChoice
          ? row(r, "siteaddr")
          : row(r, "replace", A[r.a].ville),
    );
  else options(err ? "" : missing, "editlist");
  announce(title);
  if (err) {
    $("#editout").innerHTML =
      "<p>Recherche d’adresse indisponible.</p>" +
      btn("retry", "Réessayer", "restore");
    return;
  }
  if (!q) {
    $("#editout").innerHTML = "";
    return;
  }
  $("#editout").innerHTML = count
    ? btn(
        "reject",
        "Aucune de ces adresses ne convient",
        "",
        "link service-link",
      )
    : '<div class="repair">' +
      btn("resetedit", "Effacer la recherche", "restore") +
      "</div>";
}
function review() {
  state.forEach((s, i) => {
    const el = $(i ? "#right" : "#left");
    el.innerHTML =
      '<div class="title"><h2>' +
      steps[i] +
      "</h2>" +
      btn(
        "revise~" + i,
        "Modifier",
        "edit",
        "link",
        'aria-label="Modifier ' + (i ? "l’arrivée" : "le départ") + '"',
      ) +
      "</div>" +
      (label(s)
        ? '<div class="pick">' +
          tile(
            s.mode === "cab"
              ? s.filter === "social"
                ? "social"
                : "unit"
              : s.mode === "free"
                ? "unit"
                : s.entry.t,
          ) +
          txt(
            label(s),
            s.unit
              ? [...new Set([s.entry.n, s.unit.site])]
                  .filter(Boolean)
                  .join(" · ")
              : s.mode === "free"
                ? s.entry.n + " · Service saisi librement"
                : s.mode === "cab"
                  ? manualInfo(s)[2]
                  : s.mode === "practitioner"
                    ? s.entry.profession
                    : "",
          ) +
          "</div>"
        : "") +
      addrContent(s, true);
  });
}
function refresh(target, scroll = false) {
  left();
  right();
  sync();
  if (target) focus(target, true);
  if (scroll && matchMedia("(max-width:780px)").matches)
    $("#right").scrollIntoView({ block: "start" });
  else if (scroll) ensureAddressVisible();
  if (hasAddr(S())) announce("Adresse retenue. " + full(S().chosen));
}
function closeMenu() {
  if ($("#menu")) {
    $("#menu").hidden = true;
    $("#filter").setAttribute("aria-expanded", "false");
  }
}
function confirmReset() {
  const dialog = $("#modal");
  dialog.innerHTML =
    '<div class="bar"><h2 id="titreDialogue">Recommencer la recherche ?</h2>' +
    btn("close", "", "cross", "close", 'aria-label="Fermer"') +
    '</div><p>Les lieux de départ et d’arrivée et leurs compléments seront effacés.</p><div class="actions">' +
    btn("close", "Annuler") +
    btn("restart", "Recommencer", "", "btn") +
    "</div>";
  dialog.showModal();
}
document.addEventListener("click", (e) => {
  if (!e.target.closest(".filterwrap")) closeMenu();
  const b = e.target.closest("button[data-cmd]");
  if (!b) return;
  const [cmd, arg] = b.dataset.cmd.split("~"),
    s = S();
  if (cmd === "reset") return confirmReset();
  if (cmd === "extra-toggle") {
    const field = $("#extra-field"),
      preview = $("#extra-preview");
    s.extraOpen = field.hidden;
    b.setAttribute("aria-expanded", String(s.extraOpen));
    field.hidden = !s.extraOpen;
    preview.textContent = s.extra.trim();
    preview.hidden = s.extraOpen || !preview.textContent;
    if (s.extraOpen) {
      focus("extra", true);
      $("#extra").scrollIntoView({ block: "nearest" });
    }
    return;
  }
  if (cmd === "close") return $("#modal").close();
  if (cmd === "restart") {
    cancelLookup();
    $("#modal").close();
    all.clear();
    A.length = 0;
    state = [initial(), initial()];
    return go(0);
  }
  if (cmd === "go" || cmd === "revise") return go(+arg, step === 2);
  if (cmd === "back") return go(0);
  if (cmd === "next" && valid(s)) {
    s.validated = true;
    return go(fromReview && valid(state[1 - step]) ? 2 : step + 1);
  }
  if (cmd === "filter") {
    const p = $("#menu");
    p.hidden = !p.hidden;
    b.setAttribute("aria-expanded", String(!p.hidden));
    if (!p.hidden) p.querySelector("button").focus();
    return;
  }
  if (cmd === "country") return useCountry(arg);
  if (cmd === "town") {
    const id = s.correct ? "replace" : "query",
      input = $("#" + id);
    input.value = arg + " ";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    focus(id, true);
    return;
  }
  if (cmd === "manualName" && s.mode === "lookup" && validName(s.q)) {
    const name = s.q.trim();
    if (s.filter === "hospital") {
      state[step] = {
        ...initial(),
        mode: "units",
        entry: { t: "hospital", key: "manual", manual: true, n: name },
        filter: s.filter,
        q: name,
      };
      return refresh("service");
    }
    state[step] = {
      ...initial(),
      mode: "cab",
      correct: true,
      free: name,
      q: name,
      filter: s.filter,
    };
    return refresh("replace");
  }

  if (cmd === "retry")
    return s.correct
      ? showAddress()
      : s.mode === "units"
        ? showUnits()
        : showMatches();
  if (cmd === "retenterAdresse") return choisirAdresse({ ...s, panne: false });
  if (cmd === "set") {
    if (arg === "foreign") {
      state[step] = { ...initial(), mode: arg };
      return refresh("country");
    }
    s.filter = arg;
    left();
    sync();
    focus("query", true);
    return;
  }
  if (cmd === "all" || cmd === "other") {
    cancelLookup();
    state[step] = initial();
    if (cmd === "other" && s.q) {
      state[step].q = s.mode === "cab" ? s.free : s.q;
      state[step].filter = s.filter;
    }
    refresh("query", true);
    if (s.q) $("#query").select();
    $("#left").scrollIntoView({ block: "nearest" });
    return;
  }
  if (cmd.startsWith("clear-")) {
    const input = $("#" + cmd.slice(6));
    input.value = "";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.focus();
    return;
  }
  if (cmd === "choose") return selected(all.get(arg));
  if (cmd === "units") {
    cancelLookup();
    state[step] = {
      ...initial(),
      mode: "units",
      entry: s.entry,
      unitQ: s.free,
      q: s.q,
      filter: s.filter,
      previousService: s,
    };
    refresh("service");
    if (s.free) $("#service").select();
    $("#service").scrollIntoView({ block: "nearest" });
    return;
  }
  if (cmd === "free" && s.mode === "units" && validName(s.unitQ)) {
    const name = s.unitQ.trim();
    if (
      s.previousService?.free === name &&
      !s.previousService?.pending &&
      !s.previousService?.panne
    ) {
      state[step] = s.previousService;
      return refresh(S().correct ? "replace" : "panelStartRight", true);
    }
    return choisirAdresse({
      ...initial(),
      entry: s.entry,
      mode: "free",
      free: name,
      q: s.q,
      filter: s.filter,
    });
  }
  if (cmd === "edit") {
    s.correct = true;
    s.editQ = "";
    s.reject = false;
    right();
    sync();
    focus("replace");
    ensureAddressVisible();
    return;
  }
  if (
    cmd === "samaddr" &&
    s.mode === "sam" &&
    [s.lieuSite, s.lieuUnite].includes(+arg)
  ) {
    s.chosen = s.original = +arg;
    s.src = +arg === s.lieuUnite ? "ROR" : "FINESS+";
    s.choice =
      +arg === s.lieuUnite
        ? "Adresse de l’unité"
        : "Adresse de l’établissement";
    return refresh("panelStartRight", true);
  }
  if (cmd === "samagain") return selected(s.entry);
  if (cmd === "resetedit") {
    s.editQ = "";
    s.reject = false;
    right();
    sync();
    focus("replace", true);
    return;
  }
  if (cmd === "reject") {
    s.reject = true;
    showAddress();
    sync();
    focus("replace", true);
    return;
  }
  if (["cancel", "replace", "siteaddr", "restore"].includes(cmd)) {
    if (cmd === "replace" || cmd === "siteaddr") {
      const r = all.get(arg);
      if (r?.t !== "street" || !usable(r.a)) return;
      const src = cmd === "siteaddr" ? "FINESS+" : "IGN";
      s.chosen = r.a;
      if (s.original === null) {
        s.original = r.a;
        s.src = src;
        if (src === "FINESS+") s.level = "site";
      }
      s.correctionSrc = r.a === s.original ? null : src;
      if (s.mode === "street") s.entry = r;
    }
    if (cmd === "restore") {
      s.chosen = s.original;
      s.correctionSrc = null;
      if (s.mode === "street") s.entry = all.get("a" + s.chosen);
    }
    cancelLookup();
    s.correct = false;
    s.reject = false;
    s.editQ = "";
    return refresh("panelStartRight", true);
  }
});
document.addEventListener("input", (e) => {
  const s = S(),
    field = e.target.id,
    value = e.target.value;
  if (!s) return;
  s.validated = false;
  if (field === "query") {
    s.q = value;
    showMatches();
  }
  if (field === "service") {
    s.unitQ = value;
    showUnits();
  }
  if (field === "replace") {
    s.editQ = value;
    s.reject = false;
    showAddress();
  }
  if (["foreign", "country", "free", "extra"].includes(field)) {
    s[field] = value;
    if (field === "country") {
      s.countryKey = "";
      suggestCountries();
    }
    if (field === "country" || field === "foreign") right();
    if (field === "free" && $("#required"))
      $("#required").hidden = validName(value);
  }
  sync();
});
document.addEventListener("keydown", async (e) => {
  if ($("#modal").open) return;
  if ($("#menu") && !$("#menu").hidden) {
    const btns = [...$("#menu").querySelectorAll("button")];
    if (e.key === "Escape") {
      closeMenu();
      focus("filter");
      e.preventDefault();
      return;
    }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      btns[
        (btns.indexOf(e.target) +
          (e.key === "ArrowDown" ? 1 : -1) +
          btns.length) %
          btns.length
      ].focus();
      return;
    }
  }
  const c = e.target;
  if (e.isComposing || c.getAttribute("role") !== "combobox") return;
  const list = $("#" + c.getAttribute("aria-controls"));
  if (e.key === "Escape") {
    e.preventDefault();
    cancelLookup();
    if (c.id === "country") closeCountryList();
    else if (c.id === "query") clearMatches();
    else {
      options("", list.id);
      announce("");
      if (c.id === "service") $("#serviceLabel").textContent = "";
      else {
        $("#editlabel").textContent = "";
        $("#editout").innerHTML = "";
      }
    }
    return;
  }
  if (!["ArrowDown", "ArrowUp", "Enter"].includes(e.key)) return;
  if (list.hidden && e.key !== "Enter") {
    if (c.id === "country") suggestCountries(true);
    else if (c.id === "service") showUnits();
    else if (c.id === "query") showMatches();
    else showAddress();
    return;
  }
  const paged = menuState.get(list);
  if (e.key === "ArrowDown" && paged?.more() && cursor + 1 >= paged.size()) {
    e.preventDefault();
    await paged.append();
    if (!list.isConnected || menuState.get(list) !== paged) return;
  }
  const rows = Array.from(list.querySelectorAll(".option"));
  if (!rows.length) return;
  if (e.key === "Enter") {
    e.preventDefault();
    if (cursor >= 0) rows[cursor]?.click();
    else if (c.id === "country") useCountry(countries.find(c.value)?.key);
    else if (
      c.id === "service" &&
      rows.length === 1 &&
      rows[0].dataset.cmd === "free"
    )
      rows[0].click();
    return;
  }
  e.preventDefault();
  cursor =
    e.key === "ArrowDown"
      ? Math.min(cursor + 1, rows.length - 1)
      : cursor < 0
        ? rows.length - 1
        : Math.max(cursor - 1, 0);
  rows.forEach((o, k) => {
    o.classList.toggle("mark", k === cursor);
    o.setAttribute("aria-selected", String(k === cursor));
  });
  if (cursor >= 0) {
    c.setAttribute("aria-activedescendant", rows[cursor].id);
    rows[cursor].scrollIntoView({ block: "nearest" });
  } else c.removeAttribute("aria-activedescendant");
});
document.addEventListener("focusin", (e) => {
  if (!e.target.closest(".filterwrap")) closeMenu();
  if (e.target.id === "country" && e.target.value && !countryReady(S()))
    suggestCountries();
  if (
    $("#countryList") &&
    !e.target.closest("#countryList,#country,#clear-country")
  )
    closeCountryList();
});
document.addEventListener("click", (e) => {
  if (
    $("#countryList") &&
    !e.target.closest("#countryList,#country,#clear-country")
  )
    closeCountryList();
});
render();
