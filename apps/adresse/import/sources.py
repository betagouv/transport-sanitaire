import hashlib
import json
import re
import ssl
import urllib.request
from dataclasses import dataclass
from datetime import date
from pathlib import Path
from urllib.parse import urlsplit

REGIONS = frozenset(
    [
        "01",
        "02",
        "03",
        "04",
        "06",
        "11",
        "24",
        "27",
        "28",
        "32",
        "44",
        "52",
        "53",
        "75",
        "76",
        "84",
        "93",
        "94",
    ]
)
CATALOGUES = {
    "finess": "finess-structures-1",
    "ror": "offres-de-sante-sanitaire-medico-social-et-de-ville-en-france-metropolitaine-et-drom-1",
    "rpps": "annuaire-sante-extractions-des-donnees-en-libre-acces-des-professionnels-intervenant-dans-le-systeme-de-sante-rpps",
}
ATTENDUS = {"finess", "rpps"} | {"ror" + r for r in REGIONS}


def ouvrir(url):
    cible = urlsplit(url)
    if cible.scheme != "https" or cible.netloc not in {
        "www.data.gouv.fr",
        "static.data.gouv.fr",
    }:
        raise ValueError("Origine inattendue")
    return urllib.request.build_opener(
        urllib.request.HTTPSHandler(context=ssl.create_default_context()),
        SansRedirection(),
    ).open(url, timeout=180)


class SansRedirection(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


@dataclass(frozen=True)
class Source:
    cle: str
    nom: str
    publication: date
    taille: int
    url: str
    algorithme: str
    empreinte: str

    def controler(self, fichier):
        if fichier.stat().st_size != self.taille:
            raise ValueError(f"Taille incorrecte pour {self.cle}")
        attendu = hashlib.new(self.algorithme)
        trace = hashlib.sha256()
        with fichier.open("rb") as flux:
            while bloc := flux.read(1024 * 1024):
                attendu.update(bloc)
                trace.update(bloc)
        if attendu.hexdigest() != self.empreinte:
            raise ValueError(f"Empreinte incorrecte pour {self.cle}")
        return trace.hexdigest()

    def charger(self, dossier):
        chemin = dossier / self.nom
        if not chemin.exists():
            temporaire = chemin.with_suffix(".part")
            with ouvrir(self.url) as flux, temporaire.open("xb") as sortie:
                while bloc := flux.read(1024 * 1024):
                    sortie.write(bloc)
                    if sortie.tell() > self.taille:
                        raise ValueError(f"Taille dépassée pour {self.cle}")
            empreinte = self.controler(temporaire)
            temporaire.rename(chemin)
        else:
            empreinte = self.controler(chemin)
        return chemin, empreinte


def identifiant(famille, nom):
    if famille == "ror":
        match = re.fullmatch(
            r"offres-de-sante-de-la-region-[a-z0-9-]+-(\d{2})\.zip", nom
        )
        if match:
            return "ror" + match[1]
    if famille == "finess" and re.fullmatch(
        r"finess-structures-journalier-\d{8}\.json\.gz", nom
    ):
        return famille
    if famille == "rpps" and nom == "ps-libreacces-personne-activite.txt":
        return famille
    return None


def selection(catalogues):
    sources = {}
    for famille, catalogue in catalogues.items():
        for r in catalogue["resources"]:
            nom = r["title"]
            cle = identifiant(famille, nom)
            if not cle:
                continue
            if cle in sources or Path(nom).name != nom:
                raise ValueError("Ressource ambiguë")
            somme = r["checksum"]
            if somme["type"] not in {"sha1", "sha256"} or not r["filesize"]:
                raise ValueError("Métadonnées de contrôle absentes")
            sources[cle] = Source(
                cle,
                nom,
                date.fromisoformat(r["last_modified"][:10]),
                r["filesize"],
                r["url"],
                somme["type"],
                somme["value"],
            )
    if sources.keys() != ATTENDUS:
        raise ValueError("Périmètre incomplet ou modifié")
    return sources


def consulter():
    catalogues = {}
    for nom, slug in CATALOGUES.items():
        with ouvrir(f"https://www.data.gouv.fr/api/1/datasets/{slug}/") as reponse:
            catalogues[nom] = json.load(reponse)
    return selection(catalogues)
