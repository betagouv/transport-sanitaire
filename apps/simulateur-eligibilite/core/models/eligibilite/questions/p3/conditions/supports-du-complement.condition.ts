import { given } from "../../question.ts";

const support = given.cible("cible_support_id");

export const pmtOuDap = support.is("S3138g").or(support.is("S3139h"));

export const uneDap = support.is("S3139h");

export const unS3141 = support.is("S3141");

export const avecUnDocument = support.is("AUCUN").not();
