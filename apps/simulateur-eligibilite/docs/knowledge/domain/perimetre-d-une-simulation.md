# Le périmètre d'une simulation

> Ce qu'une simulation garde, où, et ce qui survit à un rechargement. Le
> vocabulaire est fixé dans [`../CONTEXT.md`](../CONTEXT.md), le journal dans
> [`journal-des-parcours.md`](journal-des-parcours.md).

## Un onglet, une simulation, un patient, un trajet

Une simulation vit dans la mémoire de l'onglet qui l'a ouverte. Deux onglets
portent deux simulations, qui ne se voient pas.

Une simulation porte un seul patient et un seul trajet :

- changer de patient demande « Faire une nouvelle simulation » ou un
  rechargement ;
- deux sens différents (Q2.13, Q3.1.2) ou deux déplacements (Q2.14) bloquent la
  page et demandent une nouvelle simulation ;
- revenir en arrière corrige le trajet de la simulation, il n'en crée pas un
  second.

## Ce qui est gardé, et où

| Où | Ce qui y est | Combien de temps |
|---|---|---|
| la mémoire de l'onglet | le rattachement : l'établissement et le service | jusqu'au rechargement |
| la mémoire de l'onglet | la simulation : les réponses validées, le brouillon de la page ouverte, l'étape, la préconisation figée au verrou, les textes relus, l'identité du bénéficiaire, le PDF | jusqu'à « Faire une nouvelle simulation » ou au rechargement |
| l'adresse de la page | le rang de la page ouverte, jamais une réponse | jusqu'au rechargement, qui repart au début |
| le navigateur | rien : ni `localStorage`, ni `sessionStorage`, ni cookie, ni IndexedDB | |
| le serveur | le journal des parcours, en écriture seule : l'app ne le relit jamais | voir [`journal-des-parcours.md`](journal-des-parcours.md) |

Le PDF se génère dans le navigateur. Le serveur ne reçoit ni réponse, ni texte
saisi, ni document.

## Ce qui survit, et ce qui ne survit pas

| Geste | Ce qui reste | Ce qui part |
|---|---|---|
| un rechargement | rien | tout, le rattachement compris : il se redemande |
| « Faire une nouvelle simulation » | l'établissement et le service | les réponses, le brouillon, la préconisation, les textes relus, l'identité du bénéficiaire, le PDF ; l'ancienne simulation se ferme au journal |
| une réponse de P1 ou de P2 corrigée | les réponses indépendantes, encore posées, dont la valeur est encore proposée | les réponses qui en dépendent, celles qui ne se posent plus, le premier résultat, le complément et le document d'avant |
| une saisie du complément corrigée | la préconisation figée | le document d'avant : il se régénère avant de s'afficher |

Un brouillon ne compte pas. Il ouvre au besoin les panneaux de sa page, mais
aucun fait ne le lit : ni le résultat, ni le complément, ni le document.

Un PDF ne s'affiche que pour le document qui l'a demandé. Pendant que le
complément le génère, la page est figée. Un PDF qui arrive après qu'on a quitté
son document n'est ni affiché ni exporté.

## Pas de reprise d'anciennes réponses

Reprendre des réponses d'une simulation antérieure est sans objet : rien ne
survit à un rechargement, et une simulation ne porte qu'un patient et un trajet.
Il n'y a donc aucune ancienne réponse à migrer, ni à vérifier contre la
simulation en cours.

Garder une simulation au-delà du rechargement demanderait de stocker dans le
navigateur des textes médicaux et l'adresse du patient. Ce stockage est écarté :
voir [`journal-des-parcours.md`](journal-des-parcours.md#la-fin-dune-simulation-et-le-rechargement).
