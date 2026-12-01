// Le lexique d'un texte de la fiche patient positive : les repères
// `{cadre_hospitalisation}` et `{lien_atmp}` du catalogue, remplis par ses
// définitions, avec les autres termes de l'accord préalable
// (`autres-termes-du-lexique.service.ts`). Un calcul pur de la trace, sans
// React.
//
// Une précision que les réponses ne prouvent pas prend le repli du catalogue
// (`H-GENERIQUE`, `ATMP`) : rien n'est jamais deviné. Il déclare ce qu'il lit
// des cibles (`ce-que-lit-un-bloc.types.ts`).

import { AutresTermesDuLexique } from "./autres-termes-du-lexique.service.ts";
import type { IssuePositive } from "./catalogue.types.ts";
import { CeQueLitUnBlocFactory } from "./ce-que-lit-un-bloc.factory.ts";
import type { TraceDe } from "./ce-que-lit-un-bloc.types.ts";
import { SansBlancsDeTrop } from "./sans-blancs-de-trop.service.ts";

export class LexiqueDuTexte {
  /** Ce que lit le lexique d'un texte. */
  static readonly LU = CeQueLitUnBlocFactory.lecture(
    {},
    AutresTermesDuLexique.LU,
  );

  /**
   * Ce texte, ses repères remplis : `{cadre_hospitalisation}` et `{lien_atmp}`
   * se lisent dans le lexique, avec le repli du catalogue pour une précision
   * que les réponses ne prouvent pas (`H-GENERIQUE`, `ATMP`). Les autres
   * termes de l'accord préalable viennent de
   * `autres-termes-du-lexique.service.ts`.
   */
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

// ---- implémentation ----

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
