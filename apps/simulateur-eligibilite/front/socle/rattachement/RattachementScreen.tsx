import { useMemo } from "react";
import type { Referentiel } from "../../../shared/referentiel.port";
import { RattachementForm } from "./RattachementForm";
import { RattachementSessionService } from "./rattachement-session.service";
import { RegisterTheRattachement } from "./register-the-rattachement.usecase";
import type { Structure } from "./structures.service";

type Props = {
  referentiel: Referentiel;
  onRattache: (structure: Structure | null) => void;
};

export function RattachementScreen({ referentiel, onRattache }: Props) {
  const enregistrement = useMemo(
    () => new RegisterTheRattachement(referentiel),
    [referentiel],
  );
  return (
    <RattachementForm
      referentiel={referentiel}
      onValide={async (saisie, structure) => {
        RattachementSessionService.ranger(await enregistrement.execute(saisie));
        onRattache(structure);
      }}
    />
  );
}
