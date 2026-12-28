import copy
import csv
import os
import tempfile
import unittest
from datetime import date
from pathlib import Path

import lots
import psycopg
import sources


def ecrire(dossier, nom, *lignes):
    with (dossier / nom).open("w", newline="") as fichier:
        csv.writer(fichier).writerows(lignes)


def exemple(dossier, nom):
    bilan = {cle: {"sha256": "0" * 64} for cle in sources.ATTENDUS}
    bilan["finess"]["ouverts"] = 1
    bilan["rpps"]["activites"] = 1
    ecrire(dossier, "entites.csv", ["2", "Test", "Test public", "test public", "13"])
    ecrire(
        dossier,
        "sites.csv",
        [
            "1",
            "2",
            "101",
            "Sanitaire",
            nom,
            "Test",
            "Rue",
            "21000",
            "Dijon",
            "21231",
            "",
            "",
            "test",
        ],
    )
    ecrire(
        dossier,
        "cabinets.csv",
        [
            "test",
            "10",
            "Exemple",
            "Test",
            "1",
            "",
            "Rue",
            "Fictive",
            "21000",
            "21231",
            "Dijon",
        ],
    )
    for region in sources.REGIONS:
        bilan["ror" + region]["unites_avec_eg"] = 1
        ecrire(dossier, f"org{region}.csv", [region, "exemple", "1", "101"])
        ecrire(
            dossier,
            f"unites{region}.csv",
            [
                region,
                "exemple",
                "1",
                region + "/1",
                "Service",
                "",
                "",
                "",
                "1",
                "1",
                "service",
            ],
        )
        ecrire(
            dossier,
            f"lieux{region}.csv",
            [region, "exemple", "site", "1", "Rue", "Fictive", "21000", "Dijon"],
        )
        ecrire(
            dossier,
            f"professionnels{region}.csv",
            [region, "exemple", "site", "test", "10", "Exemple", "Test"],
        )
    return bilan


@unittest.skipUnless(
    os.environ.get("ADRESSE_TEST_URL"), "Base PostgreSQL de test non renseignée"
)
class Bascule(unittest.TestCase):
    def test_isole_le_chargement_et_retablit_les_donnees_precedentes(self):
        with (
            tempfile.TemporaryDirectory() as temporaire,
            psycopg.connect(os.environ["ADRESSE_TEST_URL"], autocommit=True) as db,
            db.transaction(force_rollback=True),
        ):
            self.assertIsNone(
                db.execute("SELECT to_regnamespace('adresse_recette')").fetchone()[0]
            )
            dossier = Path(temporaire)
            catalogue = {
                cle: sources.Source(
                    cle, "test", date(2026, 1, 1), 4, "test", "sha256", "0" * 64
                )
                for cle in sources.ATTENDUS
            }
            bilan = exemple(dossier, "Premier")
            lots.installer(db, "premier", dossier, catalogue, bilan)
            lots.choisir(db, "premier")
            requete = "SELECT nom FROM adresse_recette.site"
            bilan = exemple(dossier, "Second")
            lots.installer(db, "second", dossier, catalogue, bilan)
            self.assertEqual(db.execute(requete).fetchone()[0], "Premier")
            lots.choisir(db, "second")
            self.assertEqual(db.execute(requete).fetchone()[0], "Second")
            faux = copy.deepcopy(bilan)
            faux["finess"]["ouverts"] = 2
            with self.assertRaisesRegex(ValueError, "incohérent"):
                lots.installer(db, "invalide", dossier, catalogue, faux)
            with self.assertRaisesRegex(ValueError, "non contrôlé"):
                lots.choisir(db, "invalide")
            self.assertEqual(db.execute(requete).fetchone()[0], "Second")
            self.assertIsNone(
                db.execute("SELECT to_regnamespace('adresse_lot_invalide')").fetchone()[
                    0
                ]
            )
            lots.choisir(db, "premier")
            self.assertEqual(db.execute(requete).fetchone()[0], "Premier")


if __name__ == "__main__":
    unittest.main()
