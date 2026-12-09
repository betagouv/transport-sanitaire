import type { Page } from "../question/question.types.ts";
import { QuestionnaireDeclarationError } from "../questionnaire-declaration.error.ts";

export class QuestionPositions {
  readonly #places: ReadonlyMap<string, readonly QuestionPosition[]>;

  constructor(pages: readonly Page[]) {
    const places = new Map<string, QuestionPosition[]>();
    for (const [rank, page] of pages.entries()) {
      for (const [index, question] of page.questions.entries()) {
        const earlier = places.get(question.id) ?? [];
        checkPlace(question, { page, rank }, earlier, pages);
        places.set(question.id, [...earlier, { page: rank, index }]);
      }
    }
    this.#places = places;
  }

  of(id: string): QuestionPosition | NotOnAnyPage {
    return this.#places.get(id)?.[0];
  }

  hasPlaceAfter(id: string, page: number): boolean {
    return (this.#places.get(id) ?? []).some((place) => place.page > page);
  }
}

export type QuestionPosition = {
  readonly page: number;
  readonly index: number;
};

type NotOnAnyPage = undefined;

function checkPlace(
  question: Page["questions"][number],
  { page, rank }: { readonly page: Page; readonly rank: number },
  earlier: readonly QuestionPosition[],
  pages: readonly Page[],
): void {
  const { id, isLaterPlace } = question;
  const [first] = earlier;
  if (first === undefined) {
    if (isLaterPlace)
      throw new QuestionnaireDeclarationError(
        `${id} est une place suivante (\`unlessAskedBefore()\`) sur la page ${page.id}, mais aucune page d'avant ne la déclare.`,
      );
    return;
  }
  if (earlier.some((place) => place.page === rank))
    throw new QuestionnaireDeclarationError(
      `${id} a deux places sur la page ${page.id}.`,
    );
  if (!isLaterPlace)
    throw new QuestionnaireDeclarationError(
      `${id} se déclare deux fois. Sur la page ${page.id}, c'est une place suivante : déclare-la par \`unlessAskedBefore()\`.`,
    );
  if (pages[first.page]?.afterLock !== page.afterLock)
    throw new QuestionnaireDeclarationError(
      `${id} a une place de chaque côté du verrou : le verrou fige sa réponse, elle ne se pose plus après lui.`,
    );
}
