import type { Cibles } from "../cibles/noms.constants.ts";
import type { DtoS3138g } from "./s3138g.types.ts";
import type { DtoS3139h } from "./s3139h.types.ts";
import type { DtoS3141 } from "./s3141.types.ts";

export type Support = Exclude<
  NonNullable<Cibles["cible_support_id"]["value"]>,
  "AUCUN"
>;

export type DtosDesDocuments = {
  readonly S3138g: DtoS3138g;
  readonly S3139h: DtoS3139h;
  readonly S3141: DtoS3141;
};
