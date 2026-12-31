export function suivreCourbe(req, res, next) {
  const bloc = req.body?.block_id;
  if (req.path !== "/query" || (bloc !== "ID08" && bloc !== "P10"))
    return next();
  const debut = performance.now();
  res.once("close", () => {
    const dureeMs = Math.round(performance.now() - debut);
    if (res.writableFinished && res.statusCode < 400 && dureeMs < 10000) return;
    console.warn("Restitution de courbe", {
      bloc,
      statut: res.writableFinished ? res.statusCode : "interrompue",
      dureeMs,
    });
  });
  next();
}
