import type { Cible } from "../../../socle/index.ts";
import type { IssueId } from "./noms.constants.ts";

const FAMILIES = {
  ISSUE_PMT: "accepted",
  ISSUE_S3141: "accepted",
  ISSUE_DAP_SANS_URGENCE: "accepted",
  ISSUE_DAP_URGENCE_ATTESTEE: "accepted",
  ISSUE_NON_ELIGIBLE: "refused",
  ISSUE_CAISSE: "oriented",
  ISSUE_ETABLISSEMENT: "oriented",
  ISSUE_PERMISSION_PATIENT: "oriented",
  ISSUE_CONVOCATION: "oriented",
  ISSUE_DAP_ETRANGER_A_EXAMINER: "oriented",
} as const satisfies Readonly<Record<IssueId, Family>>;

type Family = "accepted" | "refused" | "oriented";

type IdsOf<Of extends Family> = {
  [Id in IssueId]: (typeof FAMILIES)[Id] extends Of ? Id : never;
}[IssueId];

export type AcceptedIssueId = IdsOf<"accepted">;
export type RefusedIssueId = IdsOf<"refused">;
export type OrientedIssueId = IdsOf<"oriented">;

type NoIssue = undefined;

export const ACCEPTED_ISSUES = idsOf("accepted");
export const REFUSED_ISSUES = idsOf("refused");
export const ORIENTED_ISSUES = idsOf("oriented");

export class Issue<Id extends IssueId = IssueId> {
  static accepted<Id extends AcceptedIssueId>(id: Id): Issue<Id> {
    return new Issue(id, "accepted");
  }

  static refused<Id extends RefusedIssueId>(id: Id): Issue<Id> {
    return new Issue(id, "refused");
  }

  static oriented<Id extends OrientedIssueId>(id: Id): Issue<Id> {
    return new Issue(id, "oriented");
  }

  static of(cible: Cible<IssueId>): Issue | NoIssue {
    const id = cible.value;
    if (id === null || id === undefined) return undefined;
    return new Issue(id, FAMILIES[id]);
  }

  readonly id: Id;
  readonly #family: Family;

  private constructor(id: Id, family: Family) {
    this.id = id;
    this.#family = family;
    Object.freeze(this);
  }

  isAccepted(): this is Issue<AcceptedIssueId> {
    return this.#family === "accepted";
  }

  isRefused(): this is Issue<RefusedIssueId> {
    return this.#family === "refused";
  }

  isOriented(): this is Issue<OrientedIssueId> {
    return this.#family === "oriented";
  }

  equals(other: Issue): boolean {
    return this.id === other.id;
  }
}

function idsOf<Of extends Family>(family: Of): readonly IdsOf<Of>[] {
  const ids = Object.keys(FAMILIES) as IssueId[];
  return ids.filter((id): id is IdsOf<Of> => FAMILIES[id] === family);
}
