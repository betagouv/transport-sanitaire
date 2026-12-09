const ORIGINE_SIMULATEUR = "https://simulateur.example";
const CLE = "statistiques-simulateur-refusees";
const LIBELLES = {
  suivi: "Désactiver la mesure d'audience du simulateur",
  refus: "Réactiver la mesure d'audience du simulateur",
};

let refus = lireRefus();
const abonnes = [];
const abonnesAuTheme = [];

window.addEventListener("message", (e) => {
  if (e.origin !== ORIGINE_SIMULATEUR) return;
  if (e.data?.type === "statistiques-simulateur:demande") {
    abonner(abonnes, e.source);
    prevenir(e.source);
  }
  if (e.data?.type === "theme-simulateur:demande") {
    abonner(abonnesAuTheme, e.source);
    envoyerLeTheme(e.source);
  }
  if (e.data?.type === "defilement-simulateur:haut") remonterAuHaut(e.source);
});

ajouterAuPiedDePage();
suivreLeTheme();

function abonner(liste, simulateur) {
  if (!liste.includes(simulateur)) liste.push(simulateur);
}

function ajouterAuPiedDePage() {
  const liste = document.querySelector(".fr-footer__bottom-list");
  if (!liste) return;
  const item = document.createElement("li");
  item.className = "fr-footer__bottom-item";
  const bouton = document.createElement("button");
  bouton.type = "button";
  bouton.className = "fr-footer__bottom-link";
  bouton.textContent = libelle();
  bouton.addEventListener("click", () => {
    basculer();
    bouton.textContent = libelle();
  });
  item.appendChild(bouton);
  liste.appendChild(item);
}

function basculer() {
  refus = !refus;
  retenirAuDelaDeLaPageSiLeNavigateurLePermet();
  abonnes.forEach(prevenir);
}

function retenirAuDelaDeLaPageSiLeNavigateurLePermet() {
  try {
    if (refus) localStorage.setItem(CLE, "1");
    else localStorage.removeItem(CLE);
  } catch {}
}

function prevenir(simulateur) {
  simulateur.postMessage(
    { type: "statistiques-simulateur:choix", suivi: !refus },
    ORIGINE_SIMULATEUR,
  );
}

function libelle() {
  return refus ? LIBELLES.refus : LIBELLES.suivi;
}

function suivreLeTheme() {
  new MutationObserver(() => abonnesAuTheme.forEach(envoyerLeTheme)).observe(
    document.documentElement,
    { attributes: true, attributeFilter: ["data-fr-theme"] },
  );
}

function envoyerLeTheme(simulateur) {
  simulateur.postMessage(
    { type: "theme-simulateur:choix", theme: theme() },
    ORIGINE_SIMULATEUR,
  );
}

function theme() {
  const resolu = document.documentElement.getAttribute("data-fr-theme");
  return resolu === "dark" ? "dark" : "light";
}

function remonterAuHaut(simulateur) {
  const iframe = Array.from(document.querySelectorAll("iframe")).find(
    (cadre) => cadre.contentWindow === simulateur,
  );
  if (!iframe) return;
  const haut = iframe.getBoundingClientRect().top + iframe.clientTop;
  window.scrollTo({ top: window.scrollY + haut, behavior: "instant" });
}

function lireRefus() {
  try {
    return localStorage.getItem(CLE) === "1";
  } catch {
    return false;
  }
}
