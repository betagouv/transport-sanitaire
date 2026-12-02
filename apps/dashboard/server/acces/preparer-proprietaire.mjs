// Produit le vérificateur de démarrage à partir d’un mot de passe fourni sur stdin.
import { stdin, stdout } from "node:process";
import { MotDePasse } from "./mot-de-passe.mjs";

async function preparer() {
  if (stdin.isTTY)
    throw new Error(
      "Fournir le mot de passe sur l’entrée standard depuis une saisie masquée.",
    );
  stdin.setEncoding("utf8");
  let saisie = "";
  for await (const partie of stdin) {
    saisie += partie;
    if (saisie.length > 130) throw new Error("Mot de passe trop long.");
  }
  stdout.write(`${await MotDePasse.empreinte(saisie.replace(/\r?\n$/, ""))}\n`);
}
preparer().catch((err) => {
  process.stderr.write(`${err.message}\n`);
  process.exitCode = 1;
});
