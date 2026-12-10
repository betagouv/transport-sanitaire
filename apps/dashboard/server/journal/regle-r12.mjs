export function seuilDeRegle(regle) {
  if (!regle || typeof regle.id !== "string" || !regle.id) return null;
  if (!Number.isSafeInteger(regle.seuil_minutes)) return null;
  if (regle.seuil_minutes <= 0) return null;
  return regle.seuil_minutes * 60000;
}
