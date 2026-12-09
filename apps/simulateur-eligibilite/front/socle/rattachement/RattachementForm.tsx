import { useState } from "react";
import { LONGUEUR_MAX_D_UN_NOM } from "../../../shared/rattachement-saisi.vo";
import type { Referentiel } from "../../../shared/referentiel.port";
import { Container, SelectField, TextField } from "../ui";
import { ChoixService } from "./choix.service";
import type {
  Derivation,
  SaisieRattachement,
} from "./saisie-rattachement.hook";
import { useSaisieRattachement } from "./saisie-rattachement.hook";
import type { Structure } from "./structures.service";

type Props = {
  referentiel: Referentiel;
  onValide: (
    saisie: SaisieRattachement["saisie"],
    structure: Structure | null,
  ) => void | Promise<void>;
};

export function RattachementForm({ referentiel, onValide }: Props) {
  const saisie = useSaisieRattachement(referentiel);
  const [enCours, setEnCours] = useState(false);
  const { entrer, modifier } = entrees(saisie, async (...validee) => {
    if (enCours) return;
    setEnCours(true);
    await onValide(...validee);
  });

  return (
    <Container etroit sansMargeHaute>
      <h1 className="fr-h3">
        Faites une simulation pour prescrire le transport adapté
      </h1>
      <PhaseExperimentale />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          entrer(saisie);
        }}
      >
        <ProgressiveFields saisie={saisie} modifier={modifier} />
        <EntreeDansLApplication saisie={saisie} enCours={enCours} />
      </form>
    </Container>
  );
}

type Modifier = (
  champ: Parameters<SaisieRattachement["modifier"]>[0],
  valeur: string,
) => void;

type FieldsProps = { saisie: SaisieRattachement; modifier: Modifier };

function entrees(saisie: SaisieRattachement, onValide: Props["onValide"]) {
  const entrer = (derivation: Derivation) => {
    if (derivation.valide) {
      void onValide(derivation.saisie, derivation.structure);
    }
  };
  const modifier: Modifier = (champ, valeur) => {
    const suite = saisie.modifier(champ, valeur);
    if (suite.entreeImmediate) entrer(suite);
  };
  return { entrer, modifier };
}

function ProgressiveFields(props: FieldsProps) {
  if (props.saisie.indisponible) return <ReferentielIndisponible />;
  return (
    <>
      <ChoixField {...props} />
      <ServiceField {...props} />
      <EtablissementLibreField {...props} />
      <ServiceLibreField {...props} />
    </>
  );
}

function ReferentielIndisponible() {
  return (
    <div className="fr-alert fr-alert--warning fr-alert--sm fr-mb-2w">
      <p>
        La liste des établissements est momentanément indisponible. Vous pouvez
        tout de même accéder au simulateur.
      </p>
    </div>
  );
}

function PhaseExperimentale() {
  return (
    <p>
      <span aria-hidden="true">🙏</span> Phase expérimentale : partagez vos
      retours via le bouton orange « Faire une remarque », à droite ou « Donner
      mon avis » en haut de l'écran
    </p>
  );
}

function ChoixField({ saisie, modifier }: FieldsProps) {
  return (
    <SelectField
      id="etablissement"
      label="Établissement"
      placeholder="Sélectionnez un établissement"
      value={saisie.champs.choix}
      options={ChoixService.optionsDuChoix(
        saisie.etablissements,
        saisie.structures,
      )}
      onChange={(v) => modifier("choix", v)}
    />
  );
}

function ServiceField({ saisie, modifier }: FieldsProps) {
  if (!saisie.etabChoisi) return null;
  return (
    <SelectField
      id="service"
      label="Nom du service et du site"
      placeholder="Sélectionnez le nom de votre service"
      value={saisie.champs.serviceId}
      options={saisie.services.map((s) => ({ value: s.id, label: s.libelle }))}
      onChange={(v) => modifier("serviceId", v)}
    />
  );
}

function EtablissementLibreField({ saisie, modifier }: FieldsProps) {
  if (!saisie.etabEstAutre) return null;
  return (
    <TextField
      id="etablissement-libre"
      label="Renseignez le nom de votre établissement"
      value={saisie.champs.etabLibre}
      maxLength={LONGUEUR_MAX_D_UN_NOM}
      onChange={(v) => modifier("etabLibre", v)}
    />
  );
}

function ServiceLibreField({ saisie, modifier }: FieldsProps) {
  if (!saisie.serviceEstAutre && !saisie.etabEstAutre) return null;
  return (
    <TextField
      id="service-libre"
      label="Renseignez le nom de votre service"
      value={saisie.champs.serviceLibre}
      maxLength={LONGUEUR_MAX_D_UN_NOM}
      onChange={(v) => modifier("serviceLibre", v)}
    />
  );
}

function EntreeDansLApplication({
  saisie,
  enCours,
}: {
  saisie: SaisieRattachement;
  enCours: boolean;
}) {
  const bouton =
    saisie.indisponible || saisie.serviceEstAutre || saisie.etabEstAutre;
  if (!bouton) return null;
  return (
    <div
      className="fr-btns-group fr-btns-group--inline"
      style={{ marginTop: "2rem" }}
    >
      <button
        type="submit"
        className="fr-btn"
        disabled={!saisie.valide || enCours}
      >
        {enCours ? "Ouverture du simulateur…" : "Accéder au simulateur"}
      </button>
    </div>
  );
}
