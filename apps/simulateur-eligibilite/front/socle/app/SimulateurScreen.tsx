// L'écran du simulateur : le simulateur, et le pied de page en bas.
//
// À l'écran, la page fait au moins la hauteur de la fenêtre. Le pied de page
// reste donc en bas, même quand le contenu est court. À l'impression, non : la
// feuille ne laisse pas de page blanche derrière elle (simulateur-screen.css).

import type { ComponentProps, ReactElement } from "react";
import { Simulateur } from "../simulateur";
import { Container } from "../ui";
import { Footer } from "./Footer";
import "./simulateur-screen.css";

export function SimulateurScreen(
  props: ComponentProps<typeof Simulateur>,
): ReactElement {
  return (
    <div className="socle-screen">
      <Container>
        <Simulateur {...props} />
      </Container>
      <Footer />
    </div>
  );
}
