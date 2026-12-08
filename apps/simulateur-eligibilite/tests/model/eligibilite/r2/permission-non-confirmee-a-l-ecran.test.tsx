// La permission d'un adulte à sa charge dont l'établissement ne confirme pas la
// facturation (Q2.7 = 4, Q2.7.a = Non), comme à l'écran : le vrai simulateur,
// du rattachement au résultat. La recette de production du 19 novembre 2026 y
// obtenait une PMT, l'hospitalisation l'ouvrant à une permission ordinaire.
// Le résultat attendu est celui de la caisse, sans fiche patient ni rien à
// compléter. Le moteur se teste dans `p2/permission.test.ts`, et la seed
// `permission-non-confirmee` dans `metier-sous-node.test.ts`.

import { screen } from "@testing-library/react";
import type userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { R2 } from "../../../../core/models/eligibilite/r2/r2.service";
import { SEEDS } from "../../../../core/models/eligibilite/seeds-catalogue";
import { model } from "../../../../front/models/eligibilite";
import { RattachementSessionService } from "../../../../front/socle/rattachement";
import { ouvrirLeSimulateur } from "../../../socle/simulateur/questionnaire";
import {
  choisir,
  choisirDans,
  cocher,
  page,
  seulEnVehiculePersonnel,
  suivant,
} from "../formulaire-du-modele";
import { MODELE_AUX_GABARITS_DU_DISQUE } from "../modele-aux-gabarits-du-disque";

// Le catalogue des textes et celui des seeds sont chargés une fois : la
// première fiche n'attend pas leurs 900 ko.
await R2.catalogue();
await model.core.seeds();

type User = ReturnType<typeof userEvent.setup>;

const PRECEDENT = "Précédent";
const NOUVELLE = "Faire une nouvelle simulation";
const COMPLETER = "Compléter la prescription";
const TELECHARGER = "Télécharger";

// Les titres du catalogue de l'éditeur.
const CAISSE = "Un point précis reste à vérifier auprès de l’Assurance Maladie";
const A_SA_CHARGE =
  "Le transport lié à cette permission est à la charge du patient";
const ETABLISSEMENT =
  "Ce transport relève de la prise en charge de l’établissement";

const Q27 = /^Âge du patient pendant la période prescrite/;
const Q27A = /^L’établissement confirme-t-il que ce transport/;
const Q221A = /^Ce trajet correspond-il à une permission/;

// Le parcours du ticket remplit une quinzaine de champs : sous la charge de la
// suite entière, il dépasse les 5 s par défaut.
const PARCOURS_LONG = 15_000;

beforeEach(() => RattachementSessionService.ranger(null));

describe("la permission d'un adulte dont la facturation n'est pas confirmée, à l'écran", () => {
  it(
    "depuis une simulation vierge, mène à la caisse, sans PMT ni fiche patient",
    async () => {
      const user = await ouvrirLeSimulateur({
        modele: MODELE_AUX_GABARITS_DU_DISQUE,
      });

      await seulEnVehiculePersonnel(user);
      await choisir(user, /^Consultation médicale/);
      await page(/^L’une de ces situations concerne-t-elle le transport/);
      await cocher(user, /^Hospitalisation en cours/);
      await choisir(user, /^En séjour dans un établissement de santé/);
      await choisirDans(user, Q221A, /^Oui\.$/);
      await suivant(user);
      await page(/^L’un de ces soins ou rendez-vous/);
      await cocher(user, /^Non, aucun\./);
      await suivant(user);
      await page(/^Quelle distance sépare les lieux de départ/);
      await choisir(user, /^50 km ou moins/);
      await suivant(user);
      await page(Q27);
      await choisir(user, /^20 ans ou plus : transport exceptionnel/);
      await choisirDans(user, Q27A, /^Non\.$/);
      await voirLeResultat(user);

      await titre(CAISSE);
      // Le scénario « permission-inconnue » du catalogue. Ses consignes ne
      // s'affichent pas : l'éditeur les retire de la caisse
      // (`renderNextSteps: false`).
      expect(
        screen.getByText(
          "La prise en charge de la permission reste à qualifier",
        ),
      ).toBeInTheDocument();
      expect(
        screen.getByText(
          "Quel financeur et quel justificatif retenir pour le trajet réellement demandé ?",
        ),
      ).toBeInTheDocument();
      expect(boutonsDuResultat()).toEqual([PRECEDENT, NOUVELLE]);
    },
    PARCOURS_LONG,
  );

  it(
    "recalcule le résultat et ses boutons à chaque retour : Non, Oui, Non, Oui",
    async () => {
      const user = await ouvrirLaSeed("permission-non-confirmee");
      await titre(CAISSE);
      expect(boutonsDuResultat()).toEqual([PRECEDENT, NOUVELLE]);

      for (const [confirmation, attendu] of [
        [/^Oui, les conditions/, A_SA_CHARGE],
        [/^Non\.$/, CAISSE],
        [/^Oui, les conditions/, A_SA_CHARGE],
      ] as const) {
        await user.click(screen.getByRole("button", { name: PRECEDENT }));
        await page(Q27A);
        await choisirDans(user, Q27A, confirmation);
        await voirLeResultat(user);

        await titre(attendu);
        expect(boutonsDuResultat()).toEqual([PRECEDENT, NOUVELLE]);
      }
    },
    PARCOURS_LONG,
  );

  it(
    "mène à la caisse par un retour arrière depuis la permission d'un mineur, qui avait le S3141",
    async () => {
      const user = await ouvrirLaSeed("issue-s3141");
      expect(boutonsDuResultat()).toEqual([
        PRECEDENT,
        NOUVELLE,
        COMPLETER,
        TELECHARGER,
      ]);

      await user.click(screen.getByRole("button", { name: PRECEDENT }));
      await page(/^Cette permission a-t-elle été autorisée/);
      await user.click(screen.getByRole("button", { name: PRECEDENT }));
      await page(Q27);
      await choisir(user, /^20 ans ou plus : transport exceptionnel/);
      await choisirDans(user, Q27A, /^Non\.$/);
      await voirLeResultat(user);

      await titre(CAISSE);
      expect(boutonsDuResultat()).toEqual([PRECEDENT, NOUVELLE]);
    },
    PARCOURS_LONG,
  );

  it("laisse à l'établissement la permission d'un adulte autorisée", async () => {
    await ouvrirLaSeed("sejour-en-etablissement");

    await titre(ETABLISSEMENT);
    expect(boutonsDuResultat()).toEqual([PRECEDENT, NOUVELLE]);
  });
});

// ---- implémentation ----

async function ouvrirLaSeed(id: string) {
  const seed = SEEDS.find((candidate) => candidate.id === id);
  if (!seed) throw new Error(`Seed inconnue : ${id}`);
  // L'écran des seeds rejoue chacune de celles qu'il liste : il n'a que celle-ci.
  const user = await ouvrirLeSimulateur({
    modele: MODELE_AUX_GABARITS_DU_DISQUE,
    seeds: [seed],
  });
  await user.click(await screen.findByRole("button", { name: "Seeds" }));
  await user.click(
    await screen.findByRole("button", { name: `Ouvrir : ${seed.label}` }),
  );
  // Le `h1` vient avec le résultat, une fois ses textes chargés.
  await screen.findByRole("heading", { level: 1 });
  return user;
}

function voirLeResultat(user: User) {
  return user.click(screen.getByRole("button", { name: "Voir le résultat" }));
}

function titre(nom: string) {
  return screen.findByRole("heading", { level: 1, name: nom });
}

// Les boutons que le résultat peut poser, dans l'ordre où il les pose : ceux
// qui mènent à une PMT ou à la fiche patient compris.
function boutonsDuResultat() {
  return [PRECEDENT, NOUVELLE, COMPLETER, TELECHARGER].filter(
    (nom) => screen.queryByRole("button", { name: nom }) !== null,
  );
}
