import type { ReactNode } from "react";
import { Commande } from "../../../core/models/fake/cibles/commande.service";
import type { Cibles } from "../../../core/models/fake/cibles/noms.types";
import type { LuParLeResultat } from "../../../core/models/fake/r2/r2.service";
import {
  Disclosure,
  type FirstResult,
  type IllustratedCard,
  IllustratedCards,
  NumberedCards,
  NumberedSteps,
  Panel,
  type ResultatProps,
  SheetFollowUp,
} from "../../socle";
import grandeTasse from "./illustrations/grande-tasse.svg";
import tasse from "./illustrations/tasse.svg";
import verreGlace from "./illustrations/verre-glace.svg";

export function pageDeR2({
  reading,
}: ResultatProps<LuParLeResultat>): FirstResult {
  if (reading.commande.is(Commande.AUCUNE)) return RIEN_A_SERVIR;
  return {
    title: "La commande est prête à être complétée",
    intro: `Commande : ${reading.commande.value}.`,
    body: <PageDeLaCommande {...reading} />,
  };
}

const RIEN_A_SERVIR: FirstResult = {
  title: "Rien à servir",
  intro: "Aucune boisson n'est commandée : il n'y a rien à compléter.",
  body: (
    <NumberedCards
      title="Que faire maintenant ?"
      items={[
        "Remettre la fiche ci-dessous au client.",
        "Faire une nouvelle simulation s'il change d'avis.",
      ]}
    />
  ),
  sheet: {
    title: "Votre commande est vide",
    intro: "Vous n'avez choisi aucune boisson : rien ne vous sera servi.",
    body: <FicheDuClient />,
  },
};

const ETAPES_DU_CLIENT = [
  {
    title: "Choisissez votre boisson",
    content: <p>La carte est affichée au comptoir.</p>,
  },
  {
    title: "Revenez au comptoir",
    content: <p>Un serveur prendra votre commande.</p>,
  },
];

function FicheDuClient() {
  return (
    <>
      <section>
        <h3>Les façons de servir</h3>
        <IllustratedCards cards={SANS_FACON_CHOISIE} titleLevel={4} />
      </section>
      <SheetFollowUp>
        <section>
          <h3>Que pouvez-vous faire maintenant ?</h3>
          <NumberedSteps steps={ETAPES_DU_CLIENT} titleLevel={4} />
        </section>
        <Panel variant="framed" label="Un rappel sur l'attente">
          <p>Le service peut prendre quelques minutes aux heures de pointe.</p>
        </Panel>
        <Panel variant="outlined" label="Un conseil sur le lait">
          <p>
            <strong>Important :</strong> le lait tourne au contact du citron.
          </p>
        </Panel>
        <Panel variant="white" title="À propos des prix" titleLevel={3}>
          <p>La carte et ses prix sont affichés au comptoir.</p>
        </Panel>
      </SheetFollowUp>
    </>
  );
}

function PageDeLaCommande({ commande, tourne, service }: LuParLeResultat) {
  return (
    <>
      <Pourquoi commande={commande} tourne={tourne} />
      {tourne.isInconnue() && (
        <Panel variant="blue" title="Questions à poser au service">
          <ul>
            <li>Le thé sera-t-il servi avec du citron ?</li>
          </ul>
        </Panel>
      )}
      <h2 className="fr-h5 fr-mt-5w">Les façons de servir</h2>
      <IllustratedCards
        cards={facons(service)}
        selectedLabel="Votre commande"
      />
      <NumberedCards
        title="Que faire maintenant ?"
        items={[
          "Vérifier la commande avec le client.",
          "Compléter la quantité et le retrait.",
          "Télécharger et imprimer le bon de commande.",
        ]}
      />
    </>
  );
}

function Pourquoi({
  commande,
  tourne,
}: Pick<LuParLeResultat, "commande" | "tourne">) {
  return (
    <Panel variant="grey" title="Pourquoi ce résultat ?" divided>
      <Element titre="La commande">
        Les réponses demandent : {commande.value}.
      </Element>
      <MiseEnGarde tourne={tourne} />
      <Disclosure summary="Ce que la commande a pris en compte">
        <ul>
          <li>Boisson : {commande.value}</li>
          <li>Lait et citron : {etatDuLait(tourne)}</li>
        </ul>
      </Disclosure>
    </Panel>
  );
}

const SANS_FACON_CHOISIE = facons([]).map((facon) => ({
  ...facon,
  selected: false,
}));

function facons(service: readonly string[]): readonly IllustratedCard[] {
  const grande = service.includes("grande-tasse");
  const glacee = !grande && service.includes("glacee");
  return [
    {
      title: "En tasse",
      text: "La boisson chaude, servie à table.",
      image: tasse,
      selected: !grande && !glacee,
    },
    {
      title: "En grande tasse",
      text: "Le double de la tasse, pour les grandes soifs.",
      image: grandeTasse,
      selected: grande,
    },
    {
      title: "En verre glacé",
      text: "Servie froide, avec des glaçons.",
      image: verreGlace,
      selected: glacee,
    },
  ];
}

function MiseEnGarde({ tourne }: { tourne: Cibles["lait_tourne"] }) {
  if (tourne.isNon()) return null;
  return (
    <Element titre="Lait et citron">
      {tourne.isOui()
        ? "Attention : le lait tourne au contact du citron."
        : "Lait et citron : rien n'est décidé. On ne sait pas encore s'il y aura du citron, et ce n'est pas un « non »."}
    </Element>
  );
}

function etatDuLait(tourne: Cibles["lait_tourne"]): string {
  if (tourne.isInconnue()) return "non décidé";
  return tourne.isOui() ? "le lait tourne" : "rien à craindre";
}

function Element({ titre, children }: { titre: string; children: ReactNode }) {
  return (
    <div>
      <h3 className="fr-text--md fr-text--bold fr-mb-1v">{titre}</h3>
      <p className="fr-mb-0">{children}</p>
    </div>
  );
}
