---
name: revue-d-une-pr
description: Faire la revue d'une PR et de son ticket Notion, fonctionnelle puis technique. Elle donne le contexte, un tl;dr, les écarts au ticket, ce que les tests couvrent, un cahier de tests à cocher, un verdict, et lance l'app en local pour tester. À charger dès qu'on demande de revoir, relire ou recetter une PR ou une branche.
---

# Revue d'une PR

Ce skill ne porte aucune connaissance de la revue : la marche à suivre, ce
qu'elle produit et le gabarit du fichier sont dans
[`docs/knowledge/contributing/revue-d-une-pr.md`](../../../docs/knowledge/contributing/revue-d-une-pr.md).
Lis cette page avant d'agir, puis suis ses cinq étapes dans l'ordre.

Il n'ajoute que l'outillage propre à Claude Code, pour l'étape « Lancer l'app » :

- le worktree se crée dans `.claude/worktrees/revue-<n>` ;
- l'app se lance par une entrée `revue-<n>` ajoutée à `.claude/launch.json`,
  puis `preview_start`, et non par `pnpm --filter <app> dev` à la main ;
- les pages se regardent dans le navigateur intégré.
