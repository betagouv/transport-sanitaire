// Les mots de passe attribués ne quittent pas la création ou la vérification.
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const derive = promisify(scrypt);
export class MotDePasse {
  static async empreinte(secret) {
    if (
      typeof secret !== "string" ||
      secret.length < 12 ||
      secret.length > 128
    ) {
      throw new Error("Choisissez un mot de passe de 12 à 128 caractères.");
    }
    const sel = randomBytes(16).toString("hex");
    return `${sel}:${(await deriveCle(secret, sel)).toString("hex")}`;
  }
  static async correspond(secret, empreinte) {
    if (typeof secret !== "string" || secret.length > 128) return false;
    const [sel, cle] = empreinte.split(":");
    const calcule = await deriveCle(secret, sel);
    const attendu = Buffer.from(cle, "hex");
    return (
      attendu.length === calcule.length && timingSafeEqual(attendu, calcule)
    );
  }
  static formatValide(value) {
    return /^[0-9a-f]{32}:[0-9a-f]{128}$/.test(value);
  }
}
// ---- implémentation ----
function deriveCle(secret, sel) {
  return derive(secret, sel, 64, {
    N: 32768,
    r: 8,
    p: 3,
    maxmem: 64 * 1024 * 1024,
  });
}
