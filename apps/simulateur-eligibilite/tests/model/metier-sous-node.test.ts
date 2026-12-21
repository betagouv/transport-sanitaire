// @vitest-environment node

import { execFileSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { racine } from "../inspection-des-sources";

it.todo("Article 80 · la seed issue-caisse se rejoue sous Node");

describe.each(readdirSync(join(racine, "core/models")))(
  "le métier du modèle %s",
  (nom) => {
    it("se charge sous Node et confirme ses seeds", () => {
      const { rejouees, dementies } = rejouerSousNode(nom);
      expect(rejouees).toBeGreaterThan(0);
      expect(
        dementies,
        "Une seed démentie sous Node l'est aussi à l'écran : " +
          "`tests/model/conformite.test.ts` dit laquelle.",
      ).toEqual([]);
    });
  },
);

type Bilan = { rejouees: number; dementies: string[] };

const SCRIPT = `
const [nom] = process.argv.slice(1);
const { model } = await import(\`./core/models/\${nom}/index.ts\`);
const { EvaluateASeed } = await import("./core/socle/simulation/index.ts");
const EN_ATTENTE = new Set(["issue-caisse"]);
const avecAttendus = (await model.seeds()).filter(
  (seed) => Object.keys(seed.expected).length > 0 && !EN_ATTENTE.has(seed.id),
);
const dementies = avecAttendus
  .filter((seed) => new EvaluateASeed(model).execute(seed).mismatches.length > 0)
  .map((seed) => seed.id);
console.log(JSON.stringify({ rejouees: avecAttendus.length, dementies }));
`;

function rejouerSousNode(nom: string): Bilan {
  const sortie = execFileSync(
    process.execPath,
    ["--input-type=module", "--eval", SCRIPT, nom],
    { cwd: racine, encoding: "utf-8" },
  );
  return JSON.parse(sortie) as Bilan;
}
