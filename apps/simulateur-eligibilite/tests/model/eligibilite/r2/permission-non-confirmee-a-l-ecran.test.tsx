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

await R2.catalogue();
await model.core.seeds();

type User = ReturnType<typeof userEvent.setup>;

const PRECEDENT = "Précédent";
const NOUVELLE = "Faire une nouvelle simulation";
const COMPLETER = "Compléter la prescription";
const TELECHARGER = "Télécharger";

const CAISSE = "Un point précis reste à vérifier auprès de l’Assurance Maladie";
const A_SA_CHARGE =
  "Le transport lié à cette permission est à la charge du patient";
const ETABLISSEMENT =
  "Ce transport relève de la prise en charge de l’établissement";

const Q27 = /^Q2\.7 Âge du patient pendant la période prescrite/;
const Q27A = /^Q2\.7\.a L’établissement confirme-t-il que ce transport/;
const Q221A = /^Q2\.2\.1\.a Ce trajet correspond-il à une permission/;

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
      await page(
        /^Q2\.2\.1 L’une de ces situations concerne-t-elle le transport/,
      );
      await cocher(user, /^Hospitalisation en cours/);
      await choisir(user, /^En séjour dans un établissement de santé/);
      await choisirDans(user, Q221A, /^Oui\.$/);
      await suivant(user);
      await page(/^Q2\.2\.1\.b L’un de ces soins ou rendez-vous/);
      await cocher(user, /^Non, aucun\./);
      await suivant(user);
      await page(/^Q2\.3\.1 Quelle distance sépare les lieux de départ/);
      await choisir(user, /^50 km ou moins/);
      await suivant(user);
      await page(Q27);
      await choisir(user, /^20 ans ou plus : transport exceptionnel/);
      await choisirDans(user, Q27A, /^Non\.$/);
      await voirLeResultat(user);

      await titre(CAISSE);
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
      await page(/^Q2\.8\.4 Cette permission a-t-elle été autorisée/);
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

async function ouvrirLaSeed(id: string) {
  const seed = SEEDS.find((candidate) => candidate.id === id);
  if (!seed) throw new Error(`Seed inconnue : ${id}`);
  const user = await ouvrirLeSimulateur({
    modele: MODELE_AUX_GABARITS_DU_DISQUE,
    seeds: [seed],
  });
  await user.click(await screen.findByRole("button", { name: "Seeds" }));
  await user.click(
    await screen.findByRole("button", { name: `Ouvrir : ${seed.label}` }),
  );
  await screen.findByRole("heading", { level: 1 });
  return user;
}

function voirLeResultat(user: User) {
  return user.click(screen.getByRole("button", { name: "Voir le résultat" }));
}

function titre(nom: string) {
  return screen.findByRole("heading", { level: 1, name: nom });
}

function boutonsDuResultat() {
  return [PRECEDENT, NOUVELLE, COMPLETER, TELECHARGER].filter(
    (nom) => screen.queryByRole("button", { name: nom }) !== null,
  );
}
