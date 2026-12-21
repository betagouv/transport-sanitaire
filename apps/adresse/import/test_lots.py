import csv
import hashlib
import tempfile
import unittest
from datetime import date
from pathlib import Path

import extraction
import lots
import sources


def ressource(nom):
    return {
        "title": nom,
        "url": "https://static.data.gouv.fr/" + nom,
        "last_modified": "2026-01-02T03:04:05",
        "checksum": {"type": "sha256", "value": hashlib.sha256(b"test").hexdigest()},
        "filesize": 4,
    }


def catalogue():
    regions = [
        ressource(f"offres-de-sante-de-la-region-test-{region}.zip")
        for region in sources.REGIONS
    ]
    return {
        "ror": {"resources": regions},
        "finess": {
            "resources": [ressource("finess-structures-journalier-20260102.json.gz")]
        },
        "rpps": {"resources": [ressource("ps-libreacces-personne-activite.txt")]},
    }


class SourcesNationales(unittest.TestCase):
    def test_selectionne_les_vingt_fichiers_et_ignore_le_mensuel(self):
        exemple = catalogue()
        exemple["finess"]["resources"].append(
            ressource("finess-structures-mensuel-202512.json.gz")
        )
        lot = sources.selection(exemple)
        self.assertEqual(len(lot), 20)
        self.assertEqual(lot["ror06"].publication, date(2026, 1, 2))
        self.assertIn("journalier", lot["finess"].nom)

    def test_refuse_une_region_absente(self):
        exemple = catalogue()
        exemple["ror"]["resources"].pop()
        with self.assertRaisesRegex(ValueError, "Périmètre"):
            sources.selection(exemple)

    def test_refuse_une_region_comptee_deux_fois(self):
        exemple = catalogue()
        regions = exemple["ror"]["resources"]
        regions[0] = regions[1]
        with self.assertRaisesRegex(ValueError, "ambiguë"):
            sources.selection(exemple)

    def test_detecte_un_fichier_modifie_de_meme_taille(self):
        with tempfile.TemporaryDirectory() as dossier:
            source = sources.selection(catalogue())["rpps"]
            fichier = Path(dossier) / source.nom
            fichier.write_bytes(b"test")
            self.assertEqual(source.controler(fichier), source.empreinte)
            fichier.write_bytes(b"faux")
            with self.assertRaisesRegex(ValueError, "Empreinte"):
                source.controler(fichier)

    def test_refuse_une_extraction_partielle(self):
        with (
            tempfile.TemporaryDirectory() as dossier,
            self.assertRaisesRegex(ValueError, "manquants"),
        ):
            lots.verifier(Path(dossier), sources.selection(catalogue()))

    def test_restreint_les_noms_de_lots(self):
        self.assertEqual(lots.schema("lot_01").as_string(), '"adresse_lot_lot_01"')
        with self.assertRaises(ValueError):
            lots.schema("../autre")

    def test_accepte_les_colonnes_reordonnees_et_ne_retient_que_le_perimetre(self):
        with tempfile.TemporaryDirectory() as dossier:
            source = Path(dossier) / "exemple.txt"
            champs = [*reversed(extraction.CHAMPS), "Téléphone", "Adresse e-mail"]
            with source.open("w", newline="") as f:
                sortie = csv.DictWriter(f, fieldnames=champs, delimiter="|")
                sortie.writeheader()
                for profession, mode, pays in [
                    ("10", "L", "99000"),
                    ("70", "L", ""),
                    ("10", "S", "99000"),
                    ("60", "L", "99000"),
                    ("10", "L", "99101"),
                ]:
                    sortie.writerow(
                        {
                            "Identifiant PP": "exemple",
                            "Code profession": profession,
                            "Code mode exercice": mode,
                            "Code pays": pays,
                            "Nom d'exercice": "Exemple",
                            "Prénom d'exercice": "Test",
                            "Code genre activité": "GENR01",
                            "Code secteur d'activité": "SA08",
                            "Identifiant technique de la structure": "lieu",
                            "Téléphone": "exclu",
                            "Adresse e-mail": "exclu",
                        }
                    )
            self.assertEqual(extraction.rpps(source, Path(dossier)), {"activites": 2})
            with (Path(dossier) / "cabinets.csv").open() as fichier:
                lignes = list(csv.reader(fichier))
            self.assertEqual([ligne[1] for ligne in lignes], ["10", "70"])
            self.assertTrue(
                all(len(ligne) == 11 and "exclu" not in ligne for ligne in lignes)
            )


if __name__ == "__main__":
    unittest.main()
