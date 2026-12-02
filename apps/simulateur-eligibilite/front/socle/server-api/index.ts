import { Module } from "../../../shared/module.vo";

export class ServerApiModule extends Module {
  readonly title = "Client du backend";
  readonly description = "Le client HTTP du backend, et son erreur.";
  readonly components = [];
  readonly uses = [];
}

export { ServerApiClient, ServerApiError } from "./server-api.client";
