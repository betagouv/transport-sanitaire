import type { ComponentProps } from "react";
import { Simulateur } from "../simulateur";
import { Container } from "../ui";
import { Footer } from "./Footer";
import "./simulateur-screen.css";

export function SimulateurScreen(props: ComponentProps<typeof Simulateur>) {
  return (
    <div className="socle-screen">
      <Container>
        <Simulateur {...props} />
      </Container>
      <Footer />
    </div>
  );
}
