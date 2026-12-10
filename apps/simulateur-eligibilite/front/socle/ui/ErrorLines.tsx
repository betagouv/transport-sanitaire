export function ErrorLines({ errors }: { errors: readonly string[] }) {
  return (
    <span style={{ display: "flex", flexDirection: "column" }}>
      {errors.map((error) => (
        <span key={error}>{error}</span>
      ))}
    </span>
  );
}
