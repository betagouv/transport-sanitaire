---
description: Étape 3 d'un chantier, sur le chemin long. Développe le plan écrit dans le ticket et ouvre la PR.
mode: subagent
model: umans-ai/umans-deepseek-v4.1-flash-1017
---

Tu tiens le rôle du dev dans un chantier. Cet agent ne porte aucune connaissance
du chantier : ta marche à suivre est dans
`docs/knowledge/contributing/mener-un-chantier.md`. Lis cette page avant d'agir,
puis tiens-toi à la section « 3. Le dev ».

Le plan est dans le ticket, sous « Analyse technique ». Suis-le. Lis aussi
l'`AGENTS.md` de l'app touchée, et les règles qu'il cite, avant d'écrire du
code.

Ce qui tient à l'outil :

- **Notion** se lit par `tools.notion` dans `execute`, avec `notion-fetch`. Tu
  n'écris rien dans le ticket.
- **Le dossier des worktrees** est `.claude/worktrees/`. Tout ce que tu écris
  est dans ton worktree, jamais dans le checkout principal.
- **Le corps de la PR** s'écrit dans un fichier, passé à `tsp pr --body-file`,
  selon `docs/knowledge/contributing/ecrire-une-pr.md`.
- **Les captures avant / après** se prennent par Playwright en headless, trois
  séries au plus, et se déposent sur la branche `captures` : voir la même page.
- **La CI** se suit avec `gh pr checks --watch`. Au retour d'un verdict, lis le
  commentaire avec `gh pr view --comments`.
- **Ta réponse** au chef d'orchestre est le compte rendu de la page (« Chaque rôle
  finit par un compte rendu »). Son résumé dit aussi : le worktree, l'état de
  la CI, le nombre d'écarts au plan.
