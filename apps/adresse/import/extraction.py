import csv
import gzip
import re
import unicodedata
from collections import Counter

import ijson

SAN = {
    "101",
    "106",
    "109",
    "114",
    "122",
    "127",
    "128",
    "129",
    "131",
    "141",
    "146",
    "156",
    "161",
    "292",
    "355",
    "362",
    "365",
    "366",
    "412",
    "415",
    "425",
    "430",
    "444",
    "696",
    "697",
    "698",
}


def norm(s):
    v = unicodedata.normalize("NFKD", s.lower().replace("œ", "oe"))
    v = "".join(c for c in v if not unicodedata.combining(c))
    return " ".join(
        "chu" if t == "chru" else t
        for t in re.findall("[a-z0-9]+", v)
        if t not in ("de", "du", "des", "la", "le", "les", "d", "l", "a", "en", "et")
    )


def join(*args):
    return " ".join(str(s).strip() for s in args if s and str(s).strip())


def csvout(p):
    return p.open("w", encoding="utf8", newline="")


def finess(z, dest, date):
    count = Counter()
    with (
        gzip.open(z, "rb") as src,
        csvout(dest / "sites.csv") as out,
        csvout(dest / "entites.csv") as organismes,
    ):
        w = csv.writer(out)
        entites = csv.writer(organismes)
        for pm in ijson.items(src, "pmej.item"):
            p = pm["informationsGeneralesPMEJ"]
            ej = p.get("numFinessPm")
            court = p.get("denominationPm")
            long = p.get("denominationLonguePmSmsse")
            if ej and (court or long) and (p.get("dateFermeture") or "9999") > date:
                entites.writerow(
                    [ej, court or long, long, norm(join(court, long)), p.get("statutJuridique")]
                )
            for e in pm.get("ege") or []:
                count["ege_lues"] += 1
                g = e["informationsGeneralesEGE"]
                if (
                    not g.get("dateOuverture")
                    or g["dateOuverture"] > date
                    or (g.get("dateFermeture") or "9999") <= date
                ):
                    continue
                fid = g["numFinessEge"]
                cat = str(e.get("categorieentiteGeographiqueExercice") or "").zfill(3)
                a = next(
                    (
                        v
                        for v in (e.get("adresse") or [])
                        if v.get("usageAdresse") == "03"
                    ),
                    {},
                )
                street = a.get("ligneQuatre") or join(
                    a.get("numeroVoie"), a.get("typeVoie"), a.get("libelleVoie")
                )
                addr = join(street, a.get("codePostal"), a.get("ligneAcheminement"))
                co = a.get("coordonneesGeographique") or {}
                scope = (
                    "Sanitaire"
                    if cat in SAN
                    else {"500": "EHPAD", "445": "SAMSAH"}.get(cat, "Autres")
                )
                name = g.get("nomEgeLong") or g.get("nomEgeCourt")
                key = norm(
                    join(
                        name,
                        g.get("nomEgeCourt"),
                        p.get("denominationLonguePmSmsse"),
                        p.get("denominationPm"),
                        addr,
                        scope if scope != "Autres" else None,
                    )
                )
                w.writerow(
                    [
                        fid,
                        p.get("numFinessPm"),
                        cat,
                        scope,
                        name,
                        g.get("nomEgeCourt"),
                        street,
                        a.get("codePostal"),
                        a.get("ligneAcheminement"),
                        a.get("cogCommune"),
                        co.get("directionLatitude"),
                        co.get("directionLongitude"),
                        key,
                    ]
                )
                count["ouverts"] += 1
                if not street:
                    count["sans_voie"] += 1
    if not count["ouverts"]:
        raise ValueError("Aucune implantation ouverte")
    return dict(count)


CHAMPS = [
    "Identifiant PP",
    "Nom d'exercice",
    "Prénom d'exercice",
    "Code profession",
    "Code mode exercice",
    "Code genre activité",
    "Code secteur d'activité",
    "Identifiant technique de la structure",
    "Numéro Voie",
    "Indice répétition voie",
    "Code type de voie",
    "Libellé type de voie",
    "Libellé Voie",
    "Code postal",
    "Code commune",
    "Libellé commune",
    "Code pays",
]


def rpps(source, dest):
    compte = 0
    with (
        source.open(encoding="utf-8-sig", newline="") as entree,
        csvout(dest / "cabinets.csv") as f,
    ):
        lignes = csv.reader(entree, delimiter="|", quoting=csv.QUOTE_NONE)
        champs = [c.removesuffix(" (coord. structure)") for c in next(lignes)]
        if any(champs.count(c) != 1 for c in CHAMPS):
            raise ValueError("Colonnes du RPPS à vérifier")
        indices = [champs.index(c) for c in CHAMPS]
        sortie = csv.writer(f)
        for ligne in lignes:
            if len(ligne) != len(champs):
                raise ValueError("Format RPPS inattendu")
            (
                identite,
                nom,
                prenom,
                prof,
                mode,
                genre,
                secteur,
                site,
                numero,
                rep,
                typ,
                lib,
                voie,
                cp,
                cog,
                ville,
                pays,
            ) = (ligne[i] for i in indices)
            if prof not in {"10", "70"} or mode != "L" or genre != "GENR01":
                continue
            if (
                not site
                or secteur not in {"SA07", "SA08", "SA09"}
                or pays not in {"", "99000"}
            ):
                continue
            if identite and nom and prenom:
                sortie.writerow(
                    [
                        identite,
                        prof,
                        nom,
                        prenom,
                        numero,
                        rep,
                        lib or typ,
                        voie,
                        cp,
                        cog,
                        ville,
                    ]
                )
                compte += 1
    if not compte:
        raise ValueError("Aucune activité libérale")
    return {"activites": compte}
