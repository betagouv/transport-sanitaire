import { Cible } from "../../../core/socle/decision-engine";
import type { Validated } from "../../../core/socle/questionnaire-engine";
import { SHA_COMMIT, VERSION_APP } from "../deployed-version";
import type { DebugTraceProps } from "../questionnaire";

export function DebugTrace(props: DebugTraceProps) {
  return (
    <details style={{ marginTop: "2.5rem", fontSize: "0.8rem", color: "#555" }}>
      <summary style={{ cursor: "pointer" }}>Debug — {props.title}</summary>
      <div style={{ marginTop: "0.75rem" }}>
        <ExportLink trace={props} />
        <ShownPage {...props} />
        <strong>Pages (◀ = page courante) :</strong>
        <PageList pages={props.pages} currentPage={props.currentPage} />
        {props.draft && (
          <ValueList title="Brouillon de la page" values={props.draft} />
        )}
        <ValueList title="Réponses validées" values={props.answers} />
        {props.validated && <ValidatedList validated={props.validated} />}
        {props.faits && <ValueList title="Faits" values={props.faits} />}
        {props.cibles && (
          <ValueList title="Cibles" values={Cible.valuesOf(props.cibles)} />
        )}
      </div>
    </details>
  );
}

const UNDEFINED = "indéfinie";

function ExportLink({ trace }: { trace: DebugTraceProps }) {
  const { pages, cibles, ...rest } = trace;
  const content = {
    app: { version: VERSION_APP, commit: SHA_COMMIT },
    ...rest,
    pages: pages.map((page) => page.id),
    ...(cibles && { cibles: withUndefinedNamed(Cible.valuesOf(cibles)) }),
  };
  const file = encodeURIComponent(JSON.stringify(content, null, 2));
  return (
    <p style={{ margin: "0 0 1rem", fontSize: "inherit" }}>
      <a
        download="trace-de-debug.json"
        href={`data:application/json;charset=utf-8,${file}`}
      >
        Exporter la trace
      </a>
    </p>
  );
}

function withUndefinedNamed(cibles: Readonly<Record<string, unknown>>) {
  return Object.fromEntries(
    Object.entries(cibles).map(([id, value]) => [
      id,
      value === undefined ? UNDEFINED : value,
    ]),
  );
}

function ShownPage({ title, currentPage, questions, draft }: DebugTraceProps) {
  return (
    <>
      <strong>Page affichée :</strong> <code>{currentPage ?? title}</code>
      {questions && (
        <ul style={{ margin: "0.25rem 0 1rem" }}>
          {questions.map(({ id, label }) => (
            <li key={id}>
              <code>{id}</code> {label}{" "}
              <Reading value={draft?.[id]} absent="sans réponse" />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function PageList({
  pages,
  currentPage,
}: Pick<DebugTraceProps, "pages" | "currentPage">) {
  return (
    <ol style={{ margin: "0.25rem 0 1rem" }}>
      {pages.map((page) => (
        <li
          key={page.id}
          style={{ fontWeight: page.id === currentPage ? 700 : 400 }}
        >
          <code>{page.id}</code>
          {page.id === currentPage ? " ◀" : ""}
        </li>
      ))}
    </ol>
  );
}

function ValidatedList({ validated }: { validated: Validated }) {
  const entries = Object.entries(validated);
  return (
    <>
      <strong>Questions validées :</strong>
      <ul style={{ margin: "0.25rem 0 1rem" }}>
        {entries.length === 0 && <li>(aucune)</li>}
        {entries.map(([id, question]) => (
          <li key={id}>
            <code>{id}</code>{" "}
            <Reading value={question?.answer} absent="sans réponse" />
            {question?.offered && (
              <>
                , proposées : <code>{question.offered.join(", ")}</code>
              </>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}

function ValueList({
  title,
  values,
}: {
  title: string;
  values: Readonly<Record<string, unknown>>;
}) {
  const entries = Object.entries(values);
  return (
    <>
      <strong>{title} :</strong>
      <ul style={{ margin: "0.25rem 0 1rem" }}>
        {entries.length === 0 && <li>(aucune)</li>}
        {entries.map(([id, value]) => (
          <li key={id}>
            <code>{id}</code> <Reading value={value} absent={UNDEFINED} />
          </li>
        ))}
      </ul>
    </>
  );
}

function Reading({ value, absent }: { value: unknown; absent: string }) {
  if (value === undefined)
    return (
      <>
        : <em>{absent}</em>
      </>
    );
  return (
    <>
      = <code>{JSON.stringify(value)}</code>
    </>
  );
}
