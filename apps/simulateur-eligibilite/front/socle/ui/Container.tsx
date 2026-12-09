import type { ReactNode } from "react";

type Props = {
  etroit?: boolean;
  sansMargeHaute?: boolean;
  children: ReactNode;
};

export function Container({
  etroit = false,
  sansMargeHaute = false,
  children,
}: Props) {
  return (
    <main
      className="fr-container"
      style={{
        flex: "1 0 auto",
        paddingTop: sansMargeHaute ? 0 : "2rem",
        paddingBottom: "4rem",
        ...(etroit ? { maxWidth: "60rem" } : {}),
      }}
    >
      {children}
    </main>
  );
}
