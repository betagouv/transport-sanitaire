import { AutresTermesDuLexique } from "./autres-termes-du-lexique.service.ts";
import type { IssuePositive } from "./catalogue.types.ts";
import { CeQueLitUnBlocFactory } from "./ce-que-lit-un-bloc.factory.ts";
import type { TraceDe } from "./ce-que-lit-un-bloc.types.ts";
import { SansBlancsDeTrop } from "./sans-blancs-de-trop.service.ts";

export class LexiqueDuTexte {
  static readonly LU = CeQueLitUnBlocFactory.lecture(
    {},
    AutresTermesDuLexique.LU,
  );

  static texte(
    issue: IssuePositive,
    trace: TraceDe<typeof LexiqueDuTexte.LU>,
    texte: string,
  ): string {
    const { hospitalisation, atmp } = issue.lexicon;
    const cadre = definition(
      hospitalisation,
      trace.precisions.hospitalisation,
      "H-GENERIQUE",
    );
    const lien = definition(atmp, trace.precisions.atmp, "ATMP");
    return SansBlancsDeTrop.texte(
      AutresTermesDuLexique.texte(
        issue,
        trace,
        texte
          .replaceAll("{cadre_hospitalisation}", cadre)
          .replaceAll("{lien_atmp}", lien),
      ),
    );
  }
}

function definition(
  entrees: readonly { id: string; text: string }[],
  id: string | undefined,
  repli: string,
): string {
  const trouvee =
    entrees.find((entree) => entree.id === id) ??
    entrees.find((entree) => entree.id === repli);
  return trouvee?.text ?? "";
}
