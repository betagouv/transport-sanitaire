import { useEffect, useState } from "react";
import type {
  Etablissement,
  Referentiel,
  Service,
} from "../../../shared/referentiel.port";
import {
  type StructureAffichee,
  StructuresService,
} from "./structures.service";

export type Listes = {
  etablissements: Etablissement[];
  structures: StructureAffichee[];
  fourreTout: Etablissement | null;
  services: Service[];
  indisponible: boolean;
};

export function useListes(referentiel: Referentiel, etabId: string): Listes {
  const [tete, setTete] = useState<Tete>(TETE_VIDE);
  const [services, setServices] = useState<Service[]>([]);
  const [indisponible, setIndisponible] = useState(false);

  useEffect(() => {
    chargerTete(referentiel)
      .then(setTete)
      .catch(() => setIndisponible(true));
  }, [referentiel]);

  useEffect(() => {
    setServices([]);
    if (etabId) {
      referentiel
        .listerServices(etabId)
        .then((l) => setServices(triParLibelle(l)))
        .catch(() => setIndisponible(true));
    }
  }, [referentiel, etabId]);

  return { ...tete, services, indisponible };
}

export function estAutre(libelle: string): boolean {
  return libelle.trim().toLowerCase() === "autre";
}

type Tete = Pick<Listes, "etablissements" | "structures" | "fourreTout">;

const TETE_VIDE: Tete = {
  etablissements: [],
  structures: [],
  fourreTout: null,
};

async function chargerTete(referentiel: Referentiel): Promise<Tete> {
  const liste = await referentiel.listerEtablissements();
  const fourreTout =
    liste.find(StructuresService.estEtablissementFourreTout) ?? null;
  const structures = fourreTout
    ? await referentiel.listerServices(fourreTout.id)
    : [];
  return {
    etablissements: triParLibelle(liste.filter((e) => e !== fourreTout)),
    structures: StructuresService.structuresAffichees(structures),
    fourreTout,
  };
}

function triParLibelle<T extends { libelle: string }>(liste: T[]): T[] {
  return [...liste].sort((a, b) => {
    if (estAutre(a.libelle) !== estAutre(b.libelle)) {
      return estAutre(a.libelle) ? 1 : -1;
    }
    return a.libelle.localeCompare(b.libelle, "fr", { sensitivity: "base" });
  });
}
