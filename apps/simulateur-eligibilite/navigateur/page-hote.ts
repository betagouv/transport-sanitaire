import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { ORIGINE_SIMULATEUR_SUR_UN_SITE_DISTINCT_DE_LA_PAGE_HOTE } from "./simulateur.ts";

export const PORT_HOTE = 4174;
export const ORIGINE_HOTE = `http://localhost:${PORT_HOTE}`;

export const TITRE_DE_L_IFRAME = "Simulateur d'éligibilité";

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  createServer((requete, reponse) => {
    const script =
      requete.url ===
      CHEMIN_DU_SCRIPT_SERVI_A_PART_CAR_SON_ENTETE_CITE_LA_FERMETURE;
    reponse.setHeader(
      "Content-Type",
      `${script ? "text/javascript" : "text/html"}; charset=utf-8`,
    );
    reponse.end(script ? scriptDuCms() : pageDeSitesConformesSansSandbox());
  }).listen(Number(process.env.PORT ?? PORT_HOTE));
}

function pageDeSitesConformesSansSandbox(): string {
  return `<!doctype html>
<html lang="fr" data-fr-theme="light">
  <head><meta charset="utf-8" /><title>Page hôte</title></head>
  <body>
    ${CONTENU_QUI_PLACE_L_IFRAME_SOUS_LE_HAUT_DE_LA_PAGE}
    ${LISTE_DU_PIED_OU_LE_SCRIPT_AJOUTE_SON_BOUTON}
    <script type="module" src="${CHEMIN_DU_SCRIPT_SERVI_A_PART_CAR_SON_ENTETE_CITE_LA_FERMETURE}"></script>
  </body>
</html>`;
}

const CONTENU_QUI_PLACE_L_IFRAME_SOUS_LE_HAUT_DE_LA_PAGE = `<main>
      <h1>Page hôte</h1>
      <iframe
        title="${TITRE_DE_L_IFRAME}"
        src="${ORIGINE_SIMULATEUR_SUR_UN_SITE_DISTINCT_DE_LA_PAGE_HOTE}/"
        style="width: 100%; height: 1400px; border: 1px solid"
      ></iframe>
    </main>`;

const LISTE_DU_PIED_OU_LE_SCRIPT_AJOUTE_SON_BOUTON =
  '<footer><ul class="fr-footer__bottom-list"></ul></footer>';

function scriptDuCms(): string {
  const script = readFileSync(
    new URL("../front/socle/analytics/envoi/cms.js", import.meta.url),
    "utf-8",
  );
  const avecLOrigineDuTest = script.replace(
    ORIGINE_DE_PRODUCTION_A_REMPLACER,
    ORIGINE_SIMULATEUR_SUR_UN_SITE_DISTINCT_DE_LA_PAGE_HOTE,
  );
  if (avecLOrigineDuTest === script) {
    throw new Error(
      "Le script du CMS ne déclare plus son origine à remplacer.",
    );
  }
  return avecLOrigineDuTest;
}

const CHEMIN_DU_SCRIPT_SERVI_A_PART_CAR_SON_ENTETE_CITE_LA_FERMETURE =
  "/cms.js";
const ORIGINE_DE_PRODUCTION_A_REMPLACER = "https://simulateur.example";
