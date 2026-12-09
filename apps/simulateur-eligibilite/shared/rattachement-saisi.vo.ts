export type RattachementSaisi = {
  etabId: string;
  serviceId?: string;
  serviceEstAutre?: boolean;
  serviceLibre?: string;
  etabEstAutre?: boolean;
  etabLibre?: string;
};

export const SERVICE_AUTRE = "Autre";

export const normalise = (s: string): string =>
  s.trim().replace(/\s+/g, " ").toLowerCase();

export const estAutre = (libelle: string): boolean =>
  normalise(libelle) === normalise(SERVICE_AUTRE);

export function saisieComplete(saisie: RattachementSaisi): boolean {
  if (saisie.etabEstAutre) {
    return rempli(saisie.etabLibre) && rempli(saisie.serviceLibre);
  }
  if (!rempli(saisie.etabId)) return false;

  if (!rempli(saisie.serviceId)) return false;
  if (saisie.serviceEstAutre && !rempli(saisie.serviceLibre)) return false;
  return true;
}

export const LONGUEUR_MAX_D_UN_NOM = 150;

export function nomsDansLaLimite(saisie: RattachementSaisi): boolean {
  return [saisie.etabLibre, saisie.serviceLibre].every(
    (nom) => (nom ?? "").length <= LONGUEUR_MAX_D_UN_NOM,
  );
}

export function enrichitLeReferentiel(saisie: RattachementSaisi): boolean {
  return saisie.serviceEstAutre === true || saisie.etabEstAutre === true;
}

function rempli(v: string | undefined): boolean {
  return (v ?? "").trim() !== "";
}
