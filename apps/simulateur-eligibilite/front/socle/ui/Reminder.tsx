type LabelledValue = { label: string; value: string };

type Props = { reminder?: string | readonly LabelledValue[] };

export function Reminder({ reminder }: Props) {
  if (!reminder || reminder.length === 0) return null;
  return typeof reminder === "string" ? (
    <Sentence text={reminder} />
  ) : (
    <LabelledValues values={reminder} />
  );
}

function Sentence({ text }: { text: string }) {
  return (
    <div className="fr-highlight" style={{ margin: "0 0 1.5rem" }}>
      <p className="fr-text--sm">{text}</p>
    </div>
  );
}

function LabelledValues({ values }: { values: readonly LabelledValue[] }) {
  return (
    <dl
      className="fr-text--sm"
      style={{
        margin: "0 0 1rem",
        padding: "0.75rem 1rem",
        background: "var(--background-alt-grey)",
        borderLeftWidth: "2px",
        borderLeftStyle: "solid",
        borderLeftColor: "var(--border-default-grey)",
      }}
    >
      {values.map(({ label, value }) => (
        <div key={label} style={{ display: "flex", gap: "0.5rem" }}>
          <dt>{label} :</dt>
          <dd style={{ margin: 0, fontWeight: 700 }}>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
