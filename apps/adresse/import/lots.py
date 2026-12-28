import argparse
import csv
import json
import os
import re
import sys
import tempfile
import zipfile
from pathlib import Path

import extraction
import ijson
import psycopg
import ror
import sources
from lxml import etree
from psycopg import sql
from psycopg.types.json import Jsonb

DOSSIER = Path(__file__).parent
TABLES = {
    "site": "sites.csv",
    "organisme": "entites.csv",
    "rattachement": "org*.csv",
    "offre": "unites*.csv",
    "lieu": "lieux*.csv",
    "professionnel": "professionnels*.csv",
    "activite": "cabinets.csv",
}


def schema(nom):
    if not re.fullmatch(r"[a-z0-9][a-z0-9_]{0,35}", nom):
        raise ValueError("Identifiant de lot invalide")
    return sql.Identifier("adresse_lot_" + nom)


def extraire(dossier, catalogue, cache):
    bilan = {}
    for cle, source in catalogue.items():
        fichier, somme = source.charger(cache)
        if cle == "finess":
            lignes = extraction.finess(fichier, dossier, source.publication.isoformat())
        elif cle == "rpps":
            lignes = extraction.rpps(fichier, dossier)
        else:
            lignes = ror.ror(fichier, dossier)
        bilan[cle] = {"sha256": somme, **lignes}
    return bilan


def verifier(dossier, bilan):
    if set(bilan) != sources.ATTENDUS:
        raise ValueError("Lot incomplet")
    for table, motif in TABLES.items():
        attendus = (
            {motif}
            if "*" not in motif
            else {motif.replace("*", region) for region in sources.REGIONS}
        )
        if {f.name for f in dossier.glob(motif)} != attendus:
            raise ValueError(f"Fichiers manquants ou inattendus pour {table}")


def copier(cur, table, fichier):
    requete = sql.SQL("COPY {} FROM STDIN WITH (FORMAT CSV)").format(
        sql.Identifier(table)
    )
    with fichier.open("rb") as flux, cur.copy(requete) as copie:
        while bloc := flux.read(1024 * 1024):
            copie.write(bloc)


def mesurer(cur):
    return cur.execute("""
        SELECT (SELECT count(*) FROM site), (SELECT count(*) FROM unite),
               (SELECT count(*) FROM activite), (SELECT count(*) FROM professionnel),
               (SELECT count(*) FROM cabinet_candidat WHERE source <> 'rpps'),
               (SELECT count(*) FROM perimetre), (SELECT count(*) FROM perimetre WHERE rapproche),
               (SELECT count(DISTINCT region) FROM unite),
               (SELECT count(*) FROM offre), (SELECT count(*) FROM cabinet_candidat)
    """).fetchone()


def controler(cur, bilan):
    volumes = mesurer(cur)
    (
        sites,
        unites,
        activites,
        pros,
        cabinets_ror,
        cibles,
        trouves,
        regions,
        offres,
        cabinets,
    ) = volumes
    if sites != bilan["finess"]["ouverts"] or activites != bilan["rpps"]["activites"]:
        raise ValueError("Nombre de sites ou d’activités incohérent")
    attendues = sum(bilan["ror" + r]["unites_avec_eg"] for r in sources.REGIONS)
    if offres != attendues or regions != len(sources.REGIONS):
        raise ValueError("Offres régionales incomplètes")
    if (
        min(volumes) <= 0
        or cur.execute("""
        SELECT EXISTS(SELECT FROM professionnel p
        WHERE NOT EXISTS (SELECT FROM lieu l WHERE (p.region,p.fichier,p.id)=(l.region,l.fichier,l.id)))
    """).fetchone()[0]
    ):
        raise ValueError("Lot vide ou rattachement à vérifier")
    return {
        "sites": sites,
        "unites": unites,
        "activites_rpps": activites,
        "relations_ror": pros,
        "candidats_ror": cabinets_ror,
        "perimetre": cibles,
        "rapproches": trouves,
        "candidats": cabinets,
    }


def installer(connexion, nom, dossier, catalogue, bilan):
    verifier(dossier, bilan)
    with connexion.transaction(), connexion.cursor() as cur:
        cur.execute(sql.SQL("CREATE SCHEMA {}").format(schema(nom)))
        cur.execute(sql.SQL("SET LOCAL search_path TO {}, pg_temp").format(schema(nom)))
        cur.execute((DOSSIER / "tables.sql").read_text())
        for cle, details in bilan.items():
            source = catalogue[cle]
            cur.execute(
                "INSERT INTO source VALUES (%s,%s,%s,%s,%s)",
                (
                    cle,
                    source.publication,
                    source.url,
                    details["sha256"],
                    Jsonb(details),
                ),
            )
        for table, motif in TABLES.items():
            for fichier in sorted(dossier.glob(motif)):
                copier(cur, table, fichier)
        cur.execute((DOSSIER / "index.sql").read_text())
        volumes = controler(cur, bilan)
        volumes["organismes_multisites"] = cur.execute(
            "SELECT count(*) FROM multisite"
        ).fetchone()[0]
        cur.execute("""
            DROP TABLE pg_temp.rattachement, pg_temp.offre, pg_temp.lieu,
                       pg_temp.professionnel, pg_temp.activite
        """)
        cur.execute("CREATE SCHEMA IF NOT EXISTS adresse_recette")
        cur.execute("""CREATE TABLE IF NOT EXISTS adresse_recette.lots (
            nom text PRIMARY KEY, volumes jsonb NOT NULL, cree timestamptz NOT NULL DEFAULT now()
        )""")
        cur.execute(
            "INSERT INTO adresse_recette.lots (nom, volumes) VALUES (%s,%s)",
            (nom, Jsonb(volumes)),
        )
    return volumes


def choisir(connexion, nom):
    with connexion.transaction(), connexion.cursor() as cur:
        cur.execute("LOCK TABLE adresse_recette.lots IN EXCLUSIVE MODE")
        if not cur.execute(
            "SELECT 1 FROM adresse_recette.lots WHERE nom=%s", (nom,)
        ).fetchone():
            raise ValueError("Lot non contrôlé")
        disponible = cur.execute(
            "SELECT to_regclass(%s)", ("adresse_lot_" + nom + ".multisite",)
        ).fetchone()[0]
        if disponible:
            cur.execute(
                sql.SQL(
                    "CREATE OR REPLACE VIEW adresse_recette.multisite AS SELECT * FROM {}.multisite"
                ).format(schema(nom))
            )
        else:
            cur.execute("""
                CREATE OR REPLACE VIEW adresse_recette.multisite AS
                SELECT NULL::text AS ej, NULL::text AS nom, NULL::text AS nom_long,
                    NULL::text AS cle, NULL::integer AS sites WHERE false
            """)
        for table in (
            "source",
            "site",
            "perimetre",
            "organisation",
            "unite",
            "cabinet_candidat",
        ):
            cur.execute(
                sql.SQL(
                    "CREATE OR REPLACE VIEW adresse_recette.{0} AS SELECT * FROM {1}.{0}"
                ).format(sql.Identifier(table), schema(nom))
            )
        cur.execute(
            sql.SQL(
                "CREATE OR REPLACE VIEW adresse_recette.courant AS SELECT * FROM adresse_recette.lots WHERE nom={}"
            ).format(sql.Literal(nom))
        )


def executer():
    options = argparse.ArgumentParser()
    options.add_argument("commande", choices=["preparer", "choisir"])
    options.add_argument("nom")
    arguments = options.parse_args()
    schema(arguments.nom)
    url = os.environ["ADRESSE_RECETTE_URL"]
    if not url.strip():
        raise ValueError("Base de recette absente")
    if arguments.commande == "choisir":
        with psycopg.connect(url, autocommit=True) as db:
            choisir(db, arguments.nom)
        return
    with tempfile.TemporaryDirectory() as temporaire:
        dossier = Path(temporaire)
        catalogue = sources.consulter()
        bilan = extraire(dossier, catalogue, dossier)
        with psycopg.connect(url, autocommit=True) as db:
            volumes = installer(db, arguments.nom, dossier, catalogue, bilan)
        print(json.dumps(volumes))


if __name__ == "__main__":
    try:
        executer()
    except (
        ValueError,
        KeyError,
        OSError,
        TypeError,
        csv.Error,
        zipfile.BadZipFile,
        ijson.JSONError,
        etree.XMLSyntaxError,
        psycopg.Error,
    ) as erreur:
        sys.exit(
            f"Échec du traitement ({type(erreur).__name__}). Contrôler les sources et la base de recette."
        )
