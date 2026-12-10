import type {
  Etablissement,
  Referentiel,
  Service,
} from "./referentiel.port.ts";

export const snapshotReferentiel: Referentiel = {
  async listerEtablissements() {
    return ETABLISSEMENTS;
  },
  async listerServices(etabId) {
    return SERVICES.filter((service) => service.etabId === etabId).map(
      ({ id, libelle }) => ({ id, libelle }),
    );
  },
};

type SnapshotService = Service & { etabId: string };

const ETABLISSEMENTS: Etablissement[] = [
  { id: "e_chu_grenoble", libelle: "CHU Grenoble Alpes" },
  { id: "e_ch_chambery", libelle: "Centre hospitalier de Chambéry" },
  { id: "e_clinique_belledonne", libelle: "Clinique Belledonne" },
  { id: "e_liberal_cnam", libelle: "Libéral / CNAM / CPAM / Autre" },
];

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
  { id: "s_liberal", etabId: "e_liberal_cnam", libelle: "Libéral" },
  {
    id: "s_assurance_maladie",
    etabId: "e_liberal_cnam",
    libelle: "Assurance Maladie",
  },
  { id: "s_liberal_autre", etabId: "e_liberal_cnam", libelle: "Autre" },
];
