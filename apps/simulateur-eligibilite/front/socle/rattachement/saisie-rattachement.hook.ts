import { useState } from "react";
import {
  estAutre,
  type RattachementSaisi,
  saisieComplete,
} from "../../../shared/rattachement-saisi.vo";
import type { Referentiel } from "../../../shared/referentiel.port";
import { ChoixService } from "./choix.service";
import { type Listes, useListes } from "./listes.hook";
import type { Structure } from "./structures.service";

type Champs = {
  choix: string;
  serviceId: string;
  serviceLibre: string;
  etabLibre: string;
};

export type Derivation = {
  saisie: RattachementSaisi;
  valide: boolean;
  etabChoisi: boolean;
  serviceEstAutre: boolean;
  etabEstAutre: boolean;
  entreeImmediate: boolean;
  structure: Structure | null;
};

export type SaisieRattachement = Derivation &
  Listes & {
    champs: Champs;
    modifier: (champ: keyof Champs, valeur: string) => Derivation;
  };

export function useSaisieRattachement(
  referentiel: Referentiel,
): SaisieRattachement {
  const [champs, setChamps] = useState<Champs>(CHAMPS_VIDES);
  const listes = useListes(referentiel, etabChoisiDans(champs.choix));

  return {
    ...listes,
    ...deriver(champs, listes),
    champs,
    modifier: (champ, valeur) => {
      const suivants = avecDependantsEffaces(
        { ...champs, [champ]: valeur },
        champ,
      );
      setChamps(suivants);
      return deriver(suivants, listes);
    },
  };
}

function etabChoisiDans(choix: string): string {
  const decode = ChoixService.decoderChoix(choix);
  return decode?.type === "etablissement" ? decode.etabId : "";
}

function deriver(champs: Champs, listes: Listes): Derivation {
  if (listes.indisponible) return { ...AUCUNE, valide: true };
  const choix = ChoixService.decoderChoix(champs.choix);
  switch (choix?.type) {
    case "etablissement":
      return deriverService(choix.etabId, champs, listes);
    case "structure":
      return deriverStructure(choix.serviceId, listes);
    case "autre-etablissement":
      return deriverEtablissementSaisi(champs);
    default:
      return AUCUNE;
  }
}

function deriverService(
  etabId: string,
  champs: Champs,
  listes: Listes,
): Derivation {
  const saisie: RattachementSaisi = { etabId };
  const service = listes.services.find((s) => s.id === champs.serviceId);
  if (!service) return { ...AUCUNE, saisie, etabChoisi: true };

  saisie.serviceId = service.id;
  const serviceEstAutre = estAutre(service.libelle);
  if (serviceEstAutre) {
    saisie.serviceEstAutre = true;
    saisie.serviceLibre = champs.serviceLibre;
  }
  return {
    ...AUCUNE,
    saisie,
    valide: saisieComplete(saisie),
    etabChoisi: true,
    serviceEstAutre,
    entreeImmediate: !serviceEstAutre,
  };
}

function deriverStructure(serviceId: string, listes: Listes): Derivation {
  const service = listes.structures.find((s) => s.id === serviceId);
  if (!service || !listes.fourreTout) return AUCUNE;
  return {
    ...AUCUNE,
    saisie: { etabId: listes.fourreTout.id, serviceId },
    valide: true,
    entreeImmediate: true,
    structure: service.libelle,
  };
}

function deriverEtablissementSaisi(champs: Champs): Derivation {
  const saisie: RattachementSaisi = {
    etabId: "",
    etabEstAutre: true,
    etabLibre: champs.etabLibre,
    serviceLibre: champs.serviceLibre,
  };
  return {
    ...AUCUNE,
    saisie,
    valide: saisieComplete(saisie),
    etabEstAutre: true,
  };
}

function avecDependantsEffaces(champs: Champs, modifie: keyof Champs): Champs {
  const dependants = DEPENDANTS[modifie];
  if (!dependants) return champs;
  return { ...champs, ...Object.fromEntries(dependants.map((c) => [c, ""])) };
}

const AUCUNE: Derivation = {
  saisie: { etabId: "" },
  valide: false,
  etabChoisi: false,
  serviceEstAutre: false,
  etabEstAutre: false,
  entreeImmediate: false,
  structure: null,
};

const CHAMPS_VIDES: Champs = {
  choix: "",
  serviceId: "",
  serviceLibre: "",
  etabLibre: "",
};

const DEPENDANTS: Partial<Record<keyof Champs, Array<keyof Champs>>> = {
  choix: ["serviceId", "serviceLibre", "etabLibre"],
  serviceId: ["serviceLibre"],
};
