// Le côté qu'une structure de Q2.6 prend sur le trajet, tel que sa question le
// donne (`cotes-du-lieu.factory.ts`).

/** Au départ, à l'arrivée, ou aux deux. */
export type Cote = "1_DEPART" | "2_ARRIVEE" | "3_LES_DEUX";

/** La question de côté n'a pas de réponse. */
export type SansCote = undefined;
