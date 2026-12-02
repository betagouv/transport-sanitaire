// La connexion ouvre une session nominative ; seul le propriétaire gère les comptes.
import { Router } from "express";

const cookie = "__Host-dashboard";
const cookieOptions = {
  httpOnly: true,
  secure: true,
  sameSite: "strict",
  path: "/",
};
export function accesRoutes(comptes, origin) {
  const routes = Router();
  routes.use((req, res, next) => {
    res.set("Cache-Control", "private, no-store");
    if (
      req.method !== "GET" &&
      (req.get("origin") !== origin || !req.is("application/json"))
    ) {
      return res
        .status(403)
        .json({ title: "Origine ou format de requête refusé." });
    }
    next();
  });
  routes.post("/auth/login", login(comptes));
  routes.use(async (req, res, next) => {
    const cle = cookieDe(req);
    const compte = await comptes.session(cle);
    if (!compte) return res.status(401).json({ title: "Connexion requise." });
    res.locals.compte = compte;
    res.locals.cle = cle;
    next();
  });
  routes.get("/session", (_req, res) =>
    res.json({ account: res.locals.compte }),
  );
  routes.post("/auth/logout", async (_req, res) => {
    await comptes.fermer(res.locals.cle);
    res.clearCookie(cookie, cookieOptions).sendStatus(204);
  });
  routes.use("/admin", admin(comptes));
  return routes;
}
// ---- implémentation ----
function cookieDe(req) {
  return (req.headers.cookie ?? "")
    .split(";")
    .map((v) => v.trim())
    .find((v) => v.startsWith(`${cookie}=`))
    ?.slice(cookie.length + 1);
}
function login(comptes) {
  return async (req, res) => {
    const { email, password } = req.body ?? {};
    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      password.length > 128
    ) {
      return res
        .status(401)
        .json({ title: "Adresse e-mail ou mot de passe incorrect." });
    }
    const autorise =
      (await comptes.limite(`ip-${req.ip}`, 60)) &&
      (await comptes.limite(`email-${email.trim().toLowerCase()}`, 10));
    if (!autorise)
      return res
        .set("Retry-After", "900")
        .status(429)
        .json({ title: "Trop de tentatives. Réessayez dans 15 minutes." });
    const cle = await comptes.connecter(email, password);
    if (!cle)
      return res
        .status(401)
        .json({ title: "Adresse e-mail ou mot de passe incorrect." });
    res
      .cookie(cookie, cle, { ...cookieOptions, maxAge: 8 * 3600000 })
      .sendStatus(204);
  };
}
function admin(comptes) {
  const routes = Router();
  routes.use((_req, res, next) =>
    res.locals.compte.proprietaire
      ? next()
      : res.status(403).json({ title: "Accès réservé à l’administrateur." }),
  );
  routes.get("/accounts", async (_req, res) =>
    res.json(await comptes.lister()),
  );
  routes.post("/accounts", async (req, res) => {
    const ok = await comptes.creer(req.body?.email, req.body?.password);
    res
      .status(ok ? 201 : 409)
      .json(ok ? {} : { title: "Cette adresse possède déjà un compte." });
  });
  routes.post("/accounts/:id/password", async (req, res) => {
    const ok = await comptes.reinitialiser(req.params.id, req.body?.password);
    res.status(ok ? 200 : 404).json(ok ? {} : { title: "Compte introuvable." });
  });
  routes.post("/accounts/:id/revoke", async (req, res) => {
    const ok = await comptes.retirer(req.params.id);
    res
      .status(ok ? 200 : 409)
      .json(ok ? {} : { title: "Ce compte ne peut pas être retiré." });
  });
  return routes;
}
