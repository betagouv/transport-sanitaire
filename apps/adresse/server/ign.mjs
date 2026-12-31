const ENDPOINT = "https://data.geopf.fr/geocodage/search";
const MAXIMUM_PAR_SECONDE = 40;

function admissible(q) {
  return (
    typeof q === "string" &&
    q.length <= 160 &&
    !/[\r\n@]/u.test(q) &&
    !/\b(?:BP|CS|bo[iî]te postale)\s*\d+/iu.test(q)
  );
}

function proposition(item) {
  const p = item?.properties;
  if (!p?.city || !p.postcode || !p.citycode) return null;
  const lieu = { ville: p.city, cp: p.postcode, commune: p.citycode };
  if (p.type === "municipality") return { ...lieu, type: "commune" };
  if (
    p.type !== "housenumber" ||
    !p.housenumber ||
    !p.street ||
    !p.id ||
    !p.label
  )
    return null;
  return auNumero(item, lieu, p);
}

function auNumero(item, lieu, p) {
  const point = item.geometry?.coordinates;
  if (
    item.geometry?.type !== "Point" ||
    !Array.isArray(point) ||
    point.length !== 2 ||
    !point.every(Number.isFinite) ||
    Math.abs(point[0]) > 180 ||
    Math.abs(point[1]) > 90 ||
    !point.some(Boolean)
  )
    return null;
  return {
    ...lieu,
    type: "numero",
    id: p.id,
    numero: p.housenumber,
    voie: p.street,
    libelle: p.label,
    point,
  };
}

export class Ign {
  constructor(appel = fetch) {
    this.appel = appel;
    this.envois = [];
    this.reprise = 0;
  }

  async chercher(q) {
    const maintenant = Date.now();
    this.envois = this.envois.filter((t) => maintenant - t < 1000);
    if (this.reprise > maintenant || this.envois.length >= MAXIMUM_PAR_SECONDE)
      throw new Error();
    this.envois.push(maintenant);
    const url = new URL(ENDPOINT);
    url.search = new URLSearchParams({
      q,
      index: "address",
      limit: "8",
    }).toString();
    const reponse = await this.appel(url, {
      signal: AbortSignal.timeout(6000),
      redirect: "error",
      referrerPolicy: "no-referrer",
    });
    if (reponse.status === 429)
      this.reprise =
        Date.now() +
        Math.max(5, Number(reponse.headers.get("retry-after")) || 5) * 1000;
    if (!reponse.ok) throw new Error();
    const corps = await reponse.json();
    if (!Array.isArray(corps.features)) throw new Error();
    const rows = corps.features.map(proposition).filter(Boolean);
    return rows.filter((r) => !/^\d{5}$/.test(q) || r.type === "commune");
  }

  route() {
    return async (req, res) => {
      res.set("Cache-Control", "no-store");
      if (!admissible(req.body?.q) || Object.keys(req.body).length !== 1)
        return res.status(400).json({ erreur: "Adresse invalide." });
      const q = req.body.q.trim();
      if (q.length < 2 || (/^\d+$/.test(q) && q.length !== 5))
        return res.json({ resultats: [], total: 0, recherche: false });
      try {
        const resultats = await this.chercher(q);
        return res.json({
          resultats,
          total: resultats.length,
          recherche: true,
        });
      } catch {
        return res
          .status(503)
          .json({ erreur: "Recherche d’adresse indisponible." });
      }
    };
  }
}
