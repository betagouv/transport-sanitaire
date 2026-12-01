// Les documents du second résultat (R3) : leurs supports, et le DTO de chacun.

import type { Cibles } from "../cibles/noms.constants.ts";
import type { DtoS3138g } from "./s3138g.types.ts";
import type { DtoS3139h } from "./s3139h.types.ts";
import type { DtoS3141 } from "./s3141.types.ts";

/** Les supports qui ont un document à compléter. */
export type Support = Exclude<
  NonNullable<Cibles["cible_support_id"]["value"]>,
  "AUCUN"
>;

/** Le DTO de chaque document, par son support : ce que l'écran doit placer. */
export type DtosDesDocuments = {
  readonly S3138g: DtoS3138g;
  readonly S3139h: DtoS3139h;
  readonly S3141: DtoS3141;
};
