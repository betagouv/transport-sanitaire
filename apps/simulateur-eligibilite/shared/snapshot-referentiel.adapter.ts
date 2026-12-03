// Le référentiel de développement et de test : des données figées, sans Grist.

import type {
  Etablissement,
  Referentiel,
  Service,
} from "./referentiel.port.ts";

/**
 * Données factices, sans donnée personnelle. Défaut du serveur en dev et dans
 * les tests, quand il n'y a pas de clé Grist.
 */
export const snapshotReferentiel: Referentiel = {
  async listerEtablissements(): Promise<Etablissement[]> {
    return ETABLISSEMENTS;
  },
  async listerServices(etabId): Promise<{ id: string; libelle: string }[]> {
    return SERVICES.filter((service) => service.etabId === etabId).map(
      ({ id, libelle }) => ({ id, libelle }),
    );
  },
};

// ---- implémentation ----

type SnapshotService = Service & { etabId: string };

const ETABLISSEMENTS: Etablissement[] = [
  { id: "e_chu_grenoble", libelle: "CHU Grenoble Alpes" },
  { id: "e_ch_chambery", libelle: "Centre hospitalier de Chambéry" },
  { id: "e_clinique_belledonne", libelle: "Clinique Belledonne" },
  // L'établissement fourre-tout : ses services sont les structures, que l'écran
  // propose à plat sous les établissements (« Libéral », « Assurance Maladie »,
  // « Autre »). Lui-même ne s'affiche pas. Voir
  // front/socle/rattachement/structures.service.ts.
  { id: "e_liberal_cnam", libelle: "Libéral / CNAM / CPAM / Autre" },
];

// Chaque établissement a une entrée « Autre » (service non listé). C'est un
// service du référentiel comme les autres.
const SERVICES: SnapshotService[] = [
  { id: "s_grenoble_cardio", etabId: "e_chu_grenoble", libelle: "Cardiologie" },
  {
    id: "s_grenoble_dialyse",
    etabId: "e_chu_grenoble",
    libelle: "Néphrologie — dialyse",
  },
  { id: "s_grenoble_onco", etabId: "e_chu_grenoble", libelle: "Oncologie" },
  { id: "s_grenoble_autre", etabId: "e_chu_grenoble", libelle: "Autre" },
  { id: "s_chambery_urgences", etabId: "e_ch_chambery", libelle: "Urgences" },
  {
    id: "s_chambery_medecine",
    etabId: "e_ch_chambery",
    libelle: "Médecine interne",
  },
  { id: "s_chambery_autre", etabId: "e_ch_chambery", libelle: "Autre" },
  {
    id: "s_belledonne_chirurgie",
    etabId: "e_clinique_belledonne",
    libelle: "Chirurgie ambulatoire",
  },
  {
    id: "s_belledonne_autre",
    etabId: "e_clinique_belledonne",
    libelle: "Autre",
  },
  // Les structures. Leur « Autre » ouvre le simulateur sans rien demander.
  { id: "s_liberal", etabId: "e_liberal_cnam", libelle: "Libéral" },
  {
    id: "s_assurance_maladie",
    etabId: "e_liberal_cnam",
    libelle: "Assurance Maladie",
  },
  { id: "s_liberal_autre", etabId: "e_liberal_cnam", libelle: "Autre" },
];
