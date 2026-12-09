import type { DtosDesDocuments } from "../../../../core/models/eligibilite/r3/r3.types";
import type { Cerfa } from "../../../socle";
import { S3138G } from "./s3138g/s3138g";
import { S3139H } from "./s3139h/s3139h";
import { S3141 } from "./s3141/s3141";

export const ENDROITS: {
  readonly [Support in keyof DtosDesDocuments]: Cerfa<
    DtosDesDocuments[Support]
  >;
} = {
  S3138g: S3138G,
  S3139h: S3139H,
  S3141,
};
