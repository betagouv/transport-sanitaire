import capacites from "../reference/capacites-par-bloc.json" with {
  type: "json",
};

export function suivreRestitution(req, res, next) {
  const debut = performance.now();
  res.once("close", () => {
    const dureeMs = Math.round(performance.now() - debut);
    const statut = res.writableFinished ? res.statusCode : "interrompue";
    if (!res.locals.compte) {
      if (statut === 503)
        console.warn("Accès à la restitution", { statut, dureeMs });
      return;
    }
    const bloc = req.body?.block_id;
    if (bloc === "ID08" || bloc === "P10") {
      if (!res.writableFinished || res.statusCode >= 400 || dureeMs >= 10000)
        console.warn("Restitution de courbe", { bloc, statut, dureeMs });
      return;
    }
    if (statut === 503)
      console.warn("Restitution du dashboard", {
        bloc: capacites.some((c) => c.block_id === bloc) ? bloc : "inconnu",
        statut,
        dureeMs,
      });
  });
  next();
}
