// Ce qu'une précision lit : ce que le texte de R2 sait dire en plus de
// l'issue, quand une réponse le prouve. Chaque cas écrit les siennes
// (`precisions.constants.ts` de `acceptee/`, `orientee/` et `refusee/`) sur
// les réponses que `PrecisionsFactory` déclare.
//
// Les clés et les valeurs sont celles de l'éditeur (README, « Précisions
// éditoriales utiles »). Une précision qu'aucune réponse ne prouve n'a pas de
// clé : le texte prend alors son repli générique, et rien n'est jamais
// deviné. Elles se lisent sur les questions validées.
//
// Chaque cas a ses précisions, et chacune ne se lit que sous les issues du
// cas qui la montre. Ex. : Q2.3.3 ne dit la série qu'à la fiche
// négative ; pour une issue acceptée, elle ne compte pas.

/** Les réponses ne prouvent pas ce cas : la précision ne s'écrit pas. */
export type NonProuve = undefined;

/**
 * Un contexte de scénario du catalogue : les seuls paramètres non nuls que
 * les réponses prouvent. Le `kind` est toujours prouvé ; les autres, quand
 * une réponse les dit.
 */
export type Contexte = {
  kind: string;
  duration?: "temporary" | "permanent";
  place?: "same-site";
  extra?: string;
  device?: string;
};

/**
 * Les précisions que les réponses prouvent. Sans réponse qui les prouve : la
 * clé manque. `lineType`, `camspType`, `eventFinalityClarified` et
 * `transportExclusionRule` n'ont aucune question qui les pose : elles restent
 * absentes.
 */
export type Precisions = {
  hospitalisation?: string;
  atmp?: "ATMP";
  lineType?: "avion" | "bateau" | "both";
  camspType?: "CAMSP" | "CMPP";
  careFamily?: number;
  aldRecognized?: boolean;
  aldRelated?: boolean;
  dialysisType?: "non-hemodialyse";
  deviceCategory?: "hors-categories";
  repeatedTripsPlanned?: boolean;
  eventFinalityClarified?: boolean;
  transportExclusionRule?: {
    reference: string;
    version: string;
    conditionsVerified: true;
  };
  article80Context?: Contexte;
  permissionContext?: Contexte;
  convocationContext?: Contexte;
};
