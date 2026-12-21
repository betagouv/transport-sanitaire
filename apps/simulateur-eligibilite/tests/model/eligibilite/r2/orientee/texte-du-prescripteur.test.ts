import { describe, expect, it } from "vitest";
import {
  ORIENTED_ISSUES,
  type OrientedIssueId,
} from "../../../../../core/models/eligibilite/cibles/issue.vo";
import { TexteOrientee } from "../../../../../core/models/eligibilite/r2/orientee/texte.service";
import { R2 } from "../../../../../core/models/eligibilite/r2/r2.service";
import { SEEDS } from "../../../../../core/models/eligibilite/seeds-catalogue";
import { lectureDe } from "../../p2/reponses-de-la-permission";
import { trace, vrai } from "../traces-du-prescripteur";

const catalogue = await R2.catalogue();

const texteDeLaSeed = (id: string, issue: OrientedIssueId) => {
  const seed = SEEDS.find((candidate) => candidate.id === id);
  if (!seed) throw new Error(`Seed inconnue : ${id}`);
  const depuis = R2.of(lectureDe(seed.answers)).trace;
  return TexteOrientee.page(catalogue, issue, depuis);
};

describe("le texte des seeds", () => {
  it("dit l'établissement, comme le scénario transfert-provisoire", () => {
    expect(texteDeLaSeed("issue-etablissement", "ISSUE_ETABLISSEMENT")).toEqual(
      {
        motifs: [{ id: "transfert-provisoire" }],
        titre: "Ce transport relève de la prise en charge de l’établissement",
        introduction:
          "Le trajet a été qualifié comme un transfert entre établissements de moins de 48 heures. Aucune exception applicable n’a été établie : l’établissement est le financeur identifié. Contactez son service de coordination pour organiser le déplacement ; aucun formulaire Assurance Maladie n’est à compléter dans ce simulateur.",
        pourquoi: {
          titre: "Pourquoi ce résultat ?",
          elements: [
            {
              paragraphes: [
                "Le trajet a été qualifié comme un transfert entre établissements pendant une prise en charge hospitalière. Il s’agit d’un déplacement provisoire de moins de 48 heures, avec retour vers l’établissement d’origine lorsque ce retour a été confirmé.",
                "Aucun formulaire Assurance Maladie n’est à compléter",
              ],
            },
          ],
        },
        questions: [],
        actions: [
          "Contacter le service prescripteur ou la cellule de coordination des transports de l’établissement d’origine.",
          "Faire confirmer l’organisation du transfert, les horaires et, si applicable, le retour par les établissements concernés.",
          "Ne pas générer de Prescription Médicale de Transport (PMT) ou de Demande d’Accord Préalable (DAP) Assurance Maladie à partir de ce résultat.",
        ],
      },
    );
  });

  it("dit la permission à la charge du patient, comme le scénario demande-adulte", () => {
    expect(
      texteDeLaSeed("issue-permission-patient", "ISSUE_PERMISSION_PATIENT"),
    ).toEqual({
      motifs: [{ id: "demande-adulte" }],
      titre: "Le transport lié à cette permission est à la charge du patient",
      introduction:
        "La permission concerne un patient adulte et une prestation exceptionnelle expressément demandée, dont la facturation au patient est établie. Informez-le des conditions tarifaires et contactez le service de l’établissement pour organiser la sortie ; aucun formulaire de transport remboursable n’est produit dans ce simulateur.",
      pourquoi: {
        titre: "Pourquoi les frais relèvent-ils du patient ?",
        elements: [
          {
            paragraphes: [
              "La permission concerne un patient âgé d’au moins 20 ans. Une prestation exceptionnelle a été demandée expressément par le patient, sans fondement médical distinct ouvrant droit à une prise en charge du transport ; sa facturation personnelle a été confirmée.",
              "Aucun formulaire Assurance Maladie n’est à compléter",
            ],
          },
        ],
      },
      questions: [],
      actions: [
        "Confirmer avec le service concerné les modalités de sortie et informer le patient de la prise en charge financière retenue.",
        "Vérifier le tarif et, si nécessaire, faire établir un devis avant de réserver un transport payant.",
        "Ne pas éditer de prescription Prescription Médicale de Transport (PMT)/Demande d’Accord Préalable (DAP) Assurance Maladie pour ce trajet.",
      ],
    });
  });

  it("dit la convocation, comme le scénario controle", () => {
    expect(texteDeLaSeed("issue-convocation", "ISSUE_CONVOCATION")).toEqual({
      motifs: [{ id: "controle" }],
      titre:
        "Ce déplacement relève d’une convocation ou d’un appareillage réglementaire",
      introduction:
        "Le déplacement a été qualifié comme une convocation du contrôle médical de l’Assurance Maladie. Conservez la convocation, l’avis ou le justificatif approprié et vérifiez les modalités auprès de l’organisme émetteur. Aucun formulaire de prescription n’est à compléter dans ce simulateur.",
      pourquoi: {
        titre: "Pourquoi ce résultat ?",
        elements: [
          {
            paragraphes: [
              "Ce déplacement relève du cadre réglementaire des convocations ou de l’appareillage.",
              "Indiquer au patient de conserver cette pièce et de se rapprocher de l’organisme émetteur ou de sa caisse pour les modalités pratiques de remboursement.",
            ],
          },
        ],
      },
      questions: [],
      actions: [
        "Vérifier que la convocation ou l’avis mentionne bien la date, le lieu et l’objet du déplacement.",
        "Indiquer au patient de conserver cette pièce et de se rapprocher de l’organisme émetteur ou de sa caisse pour les modalités pratiques de remboursement. Ne pas générer de Prescription Médicale de Transport (PMT) ou Demande d’Accord Préalable (DAP).",
      ],
    });
  });

  it("dit la caisse, comme le scénario centre15", () => {
    expect(texteDeLaSeed("issue-caisse", "ISSUE_CAISSE")).toEqual({
      motifs: [{ id: "centre15" }],
      titre: "Un point précis reste à vérifier auprès de l’Assurance Maladie",
      introduction:
        "Le Centre 15 a missionné une ambulance pour ce transfert provisoire de moins de 48 h. Le financeur reste à confirmer pour ce trajet.",
      pourquoi: {
        titre: "Point à confirmer",
        elements: [
          {
            titre: "Transfert provisoire régulé",
            paragraphes: [
              "la prise en charge de ce segment doit être précisée. La mission réalisée à l’aller ne détermine pas le financement du retour.",
            ],
          },
        ],
      },
      questions: [
        "Pour ce transfert provisoire et le segment évalué, quel financeur et quel document faut-il retenir ?",
      ],
      actions: [
        "Contacter l’Assurance Maladie et faire préciser le financeur, l’éventuel accord et la pièce à utiliser.",
        "Ne pas déduire une prise en charge positive ou un refus du seul point resté incertain.",
      ],
    });
  });

  it("dit la reconnaissance du mineur, avec le titre du scénario", () => {
    const texte = texteDeLaSeed("caisse-mineur-a-verifier", "ISSUE_CAISSE");

    expect(texte.titre).toBe("Prise en charge à vérifier auprès de la caisse");
    expect(texte.pourquoi?.elements[0]?.paragraphes.join(" ")).toMatch(
      /notification adressée à la famille par la caisse d’assurance maladie/,
    );
    expect(texte.questions).toEqual([
      "Le service médical a-t-il reconnu le besoin de soins continus de plus de six mois pour cet enfant ?",
    ]);
    expect(texte.actions).toEqual([
      "Vérifiez la notification adressée à la famille par la caisse d’assurance maladie.",
      "Si la décision reste inconnue, invitez la famille à se rapprocher de sa caisse.",
    ]);
  });

  it("dit le transport à l'étranger, sans promesse de prise en charge", () => {
    expect(
      texteDeLaSeed(
        "issue-dap-etranger-a-examiner",
        "ISSUE_DAP_ETRANGER_A_EXAMINER",
      ),
    ).toEqual({
      titre: "Prise en charge spécifique d’un transport à l’étranger",
      introduction:
        "Le départ ou l’arrivée du trajet se situe hors de France. Le simulateur ne peut pas confirmer la prise en charge de ce transport.",
      pourquoi: {
        titre: "Pourquoi ce résultat ?",
        elements: [
          {
            titre: "Une demande d’examen du transport",
            paragraphes: [
              "Dans cette situation, la caisse doit préciser les conditions applicables au transport. Le document S3139h préparé par le simulateur constitue une demande d’examen, pas un accord de remboursement. La prise en charge des soins à l’étranger relève de ses propres démarches.",
            ],
          },
        ],
      },
      questions: [
        "Ce trajet peut-il être pris en charge et à quelles conditions ?",
        "Quel circuit et quels justificatifs utiliser pour faire examiner cette demande ?",
      ],
      actions: [
        "Contacter la caisse du patient avant l’organisation du transport pour faire préciser les conditions de prise en charge et les justificatifs attendus.",
        "Préparer la demande S3139h avec les informations du trajet, en suivant les instructions de la caisse. Le document devra être complété et signé par le médecin ; sa préparation ou son envoi ne vaut pas accord.",
      ],
      avertissement:
        "Une réponse explicite de la caisse est nécessaire dans cette branche du simulateur. N’appliquez pas la règle d’accord tacite après 15 jours ni la dispense d’attente d’une Demande d’Accord Préalable (DAP) ordinaire sur la seule base de l’urgence.",
    });
  });
});

describe("le texte de repli", () => {
  it("garde le repli de l'établissement quand le contexte manque", () => {
    const texte = TexteOrientee.page(
      catalogue,
      "ISSUE_ETABLISSEMENT",
      trace({}),
    );
    expect(texte.introduction).toBe(
      "Le trajet a été qualifié comme un transport hospitalier relevant du financement de l’établissement. Aucune exception applicable n’a été établie : l’établissement est le financeur identifié. Contactez son service de coordination pour organiser le déplacement ; aucun formulaire Assurance Maladie n’est à compléter dans ce simulateur.",
    );
  });
});

const PLUSIEURS_POINTS =
  "Plusieurs points restent à vérifier auprès de l’Assurance Maladie";

describe("le texte de la caisse quand plusieurs points sont ouverts", () => {
  const appareillage = { cible_convocation_inconnue_decisive: true } as const;
  const samsah = { fait_motif_samsah: vrai } as const;

  it("lit le titre du pourquoi dans les clés communes de la caisse", () => {
    const caisse = catalogue.issues.ISSUE_CAISSE;
    const whyTitles = { single: "Un point", multiple: "Des points" };
    const autre = {
      ...catalogue,
      issues: { ...catalogue.issues, ISSUE_CAISSE: { ...caisse, whyTitles } },
    };
    const titreDuPourquoi = (...points: Parameters<typeof trace>) =>
      TexteOrientee.page(autre, "ISSUE_CAISSE", trace(...points)).pourquoi
        ?.titre;
    expect(titreDuPourquoi(appareillage)).toBe("Un point");
    expect(titreDuPourquoi(appareillage, samsah)).toBe("Des points");
  });

  it("donne l'introduction pour plusieurs points, puis chaque scénario", () => {
    const deux = trace(appareillage, samsah);
    const texte = TexteOrientee.page(catalogue, "ISSUE_CAISSE", deux);
    expect(texte.titre).toBe(PLUSIEURS_POINTS);
    expect(texte.introduction).toBe(
      "Plusieurs points restent à confirmer auprès de l’Assurance Maladie avant de déterminer la prise en charge de ce transport. Les éléments établis du dossier restent pris en compte ; aucune conclusion n’est déduite des informations manquantes.",
    );
    expect(texte.pourquoi?.titre).toBe("Points à confirmer");
    expect(texte.pourquoi?.elements.map(({ titre }) => titre)).toEqual([
      "Une condition de la convocation ou de l’appareillage est inconnue",
      "Le circuit documentaire du Service d’Accompagnement Médico-Social pour Adultes Handicapés (SAMSAH) doit être précisé",
    ]);
    expect(texte.questions).toHaveLength(4);
    expect(texte.actions).toEqual([
      "Contacter l’Assurance Maladie et faire préciser le financeur, l’éventuel accord et la pièce à utiliser.",
      "Ne pas déduire une prise en charge positive ou un refus du seul point resté incertain.",
    ]);
  });

  it("relit le point mineur dans un cumul, quand la reconnaissance est décisive", () => {
    const texte = TexteOrientee.page(
      catalogue,
      "ISSUE_CAISSE",
      trace({
        ...appareillage,
        cible_reconnaissance_mineur_inconnue_decisive: true,
      }),
    );

    expect(texte.titre).toBe(PLUSIEURS_POINTS);
    expect(texte.motifs).toEqual([{ id: "appareillage" }, { id: "mineur" }]);
  });

  it("ne montre que le titre quand aucun point ne se relit", () => {
    expect(TexteOrientee.page(catalogue, "ISSUE_CAISSE", trace({}))).toEqual({
      motifs: [],
      titre: "Un point précis reste à vérifier auprès de l’Assurance Maladie",
      questions: [],
      actions: [],
    });
  });
});

describe("les issues sans fiche patient", () => {
  it("sont cinq, parmi les dix du catalogue", () => {
    const sans = ORIENTED_ISSUES.filter((id) => id in catalogue.issues);
    expect([...sans].sort()).toEqual([
      "ISSUE_CAISSE",
      "ISSUE_CONVOCATION",
      "ISSUE_DAP_ETRANGER_A_EXAMINER",
      "ISSUE_ETABLISSEMENT",
      "ISSUE_PERMISSION_PATIENT",
    ]);
  });
});

describe("le trajet HTNM interne à l’établissement", () => {
  it("dit le titre et l’introduction du scénario htnm-etablissement, sans pourquoi", () => {
    const texte = TexteOrientee.page(
      catalogue,
      "ISSUE_ETABLISSEMENT",
      trace({ cible_reason_code: "HTNM_ETABLISSEMENT" }),
    );
    expect(texte).toEqual({
      motifs: [{ id: "htnm-etablissement" }],
      titre: "Ce transport relève de la prise en charge de l’établissement",
      introduction:
        "L’établissement de santé organise et finance ce trajet entre l’hébergement temporaire non médicalisé et le lieu des soins. Aucun formulaire Assurance Maladie n’est à compléter.",
      questions: [],
      actions: [],
    });
  });

  it("garde l’introduction quand l’issue masque d’ordinaire son introduction", () => {
    const texte = TexteOrientee.page(
      catalogue,
      "ISSUE_ETABLISSEMENT",
      trace({ cible_reason_code: "HTNM_ETABLISSEMENT" }),
    );
    const reduit = TexteOrientee.reduitAuxSectionsMontrees(
      texte,
      catalogue.issues.ISSUE_ETABLISSEMENT,
    );
    expect(reduit.introduction).toBe(texte.introduction);
  });
});
