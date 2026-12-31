import json
import os
import urllib.request
from collections import Counter

import psycopg


REQUETE = """
    SELECT m.ej, m.sites, count(DISTINCT p.eg),
           count(u.uid), count(DISTINCT u.eg),
           count(DISTINCT CASE WHEN left(p.commune, 2) = '97'
                               THEN left(p.commune, 3) ELSE left(p.commune, 2) END),
           count(u.uid) FILTER (WHERE p.famille <> 'Sanitaire')
    FROM adresse_recette.multisite m
    JOIN adresse_recette.perimetre p ON p.gestionnaire = m.ej
    LEFT JOIN adresse_recette.unite u ON u.eg = p.eg AND u.activites > 0
    GROUP BY m.ej, m.sites ORDER BY m.ej
"""


def lire(port, route, corps, lot):
    url = f"http://127.0.0.1:{port}/api/recherche/{route}"
    demande = urllib.request.Request(
        url, data=json.dumps(corps).encode(), headers={"Content-Type": "application/json"}
    )
    with urllib.request.urlopen(demande, timeout=10) as reponse:
        data = json.load(reponse)
    if data["lot"] != lot or not data["recherche"]:
        raise RuntimeError("Lot incohérent ou recherche inactive")
    return data


def verifier(port, lot, groupe):
    ej, annonces, sites, unites, couverts, departements, autres = groupe
    entree = lire(port, "sites", {"q": ej, "offset": 0, "filtre": "hospital"}, lot)
    if entree["total"] != 1 or entree["resultats"][0]["ej"] != ej:
        raise RuntimeError(f"Résultat absent ou multiple pour le FINESS juridique {ej}")
    if annonces != sites or entree["resultats"][0]["sites"] != sites:
        raise RuntimeError(f"Nombre de sites incohérent pour le FINESS juridique {ej}")
    page = lire(port, "services", {"ej": ej, "q": "", "offset": 0}, lot)
    if page["total"] != unites or len(page["resultats"]) != min(8, unites):
        raise RuntimeError(f"Nombre d’unités incohérent pour le FINESS juridique {ej}")
    return Counter(
        groupes=1,
        sites=sites,
        sites_avec_offre=couverts,
        unites=unites,
        unites_medico_sociales=autres,
        groupes_sur_plusieurs_departements=int(departements > 1),
        groupes_avec_plusieurs_sites_offreurs=int(couverts > 1),
        groupes_sans_unite=int(unites == 0),
    )


def main():
    port = int(os.environ.get("PORT", "4173"))
    with psycopg.connect(os.environ["ADRESSE_RECHERCHE_URL"]) as base:
        base.execute("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY")
        lot = base.execute("SELECT nom FROM adresse_recette.courant").fetchone()[0]
        groupes = base.execute(REQUETE).fetchall()
    if not groupes:
        raise RuntimeError("Aucun établissement multisite dans le lot")
    bilan = Counter()
    for groupe in groupes:
        bilan.update(verifier(port, lot, groupe))
    print(json.dumps({"lot": lot, **bilan}, ensure_ascii=False))


if __name__ == "__main__":
    main()
