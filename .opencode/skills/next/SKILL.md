---
name: next
description: Donne les trois prochaines tâches pour Transport Sanitaire quand le porteur demande /next ou quoi faire ensuite. Reprend les priorités de /triage en lecture seule : finir les chantiers engagés, puis dépiler le backlog par priorité Notion.
---

# Prochaines tâches Transport Sanitaire

Donne au porteur jusqu'à trois tâches réalisables, en français et en lecture seule. N'exécute pas `/triage` et n'engage aucune des tâches proposées.

1. Dans `.opencode/skills/triage/SKILL.md`, lis « Lire les trois sources », « Tirer par la droite » et « Recette staging et mise en production ». Réutilise ces règles de collecte, de classement et de présentation, sans appliquer la procédure de synchronisation.
2. Pars des tickets de `[BDD] Tasks` dont `Owner` contient Simon Renoult, tous types confondus, lus comme le dit « Lire les trois sources ». Lis le statut, les attentes, les dépendances et le journal des tickets candidats. Consulte les PR, les branches et les déploiements en lecture seule quand ils permettent de confirmer le prochain geste. Une recette explicitement restante sur un ticket déjà livré compte comme du travail engagé.
3. Classe les gestes réalisables du plus proche au plus loin de la fin. Complète avec le backlog éligible dans l'ordre de `Priority` Notion une fois les gestes sur le travail engagé épuisés. Si une source indispensable manque, signale la limite et le caractère provisoire du classement ; ne prends pas un chantier invisible pour un chantier terminé.

Réponds sous **Les 3 prochaines tâches**, en liste numérotée. Suppose que le lecteur ne connaît que le contexte global : le projet est un simulateur d'éligibilité à la prescription médicale de transport. Rends chaque item compréhensible sans ouvrir le ticket ni connaître les chantiers en cours. Explique les termes propres au chantier quand ils sont nécessaires.

Pour chaque tâche, utilise cette structure :

1. **Statut Notion** — Résumé de l'action en quelques mots
   - **Contexte :** Un paragraphe qui situe la partie du simulateur ou du projet concernée et explique où en est le chantier. Indique le responsable s'il est connu et, si utile, ajoute un lien vers la PR ou l'environnement.
   - **Problème à résoudre :** Un paragraphe qui explique concrètement ce qui reste à faire, pourquoi et ce qui justifie le rang de la tâche.
   - **Ticket :** [Titre du ticket](lien)

Reprends le libellé exact du statut dans Notion. S'il n'est pas observable, indique **Statut inconnu**. Regroupe les tickets qu'un même geste fait avancer ; dans ce cas, indique leurs statuts dans le même ordre que leurs liens dans la dernière sous-puce.

Donne moins de trois tâches si les faits ne permettent pas d'en justifier davantage. Ne produis pas de rapport de synchronisation et n'écris dans aucune source.

Ajoute ensuite les sections **À recetter en staging** et **Prêts pour la MEP**, dans cet ordre, en suivant les règles de « Recette staging et mise en production » de `/triage`, même si elles sont vides. Elles ne comptent pas dans les trois tâches. La validation produit d'un dashboard déjà en production peut rester dans les trois tâches.
