# ADR-0043 - Un module se décrit dans son index, et son README en est généré

> Statut : **décidé** · 2026-12-02

> **Mise à jour 2026-12-09, plus d'en-tête.** QUAL-001 est retirée avec les commentaires (ADR-0013 de la racine) : la classe `Module` ne tient plus lieu d'en-tête, elle reste la source du README.

**Contexte.** Rien ne disait à quoi sert un module, ni comment ses sous-modules
s'articulent, sinon l'en-tête en commentaire de son `index.ts` (QUAL-001). Un
README écrit à la main, ou tenu par un agent, se périme sans que rien ne casse.
Et un en-tête ne se lit pas comme une donnée : on ne peut ni le vérifier, ni en
tirer une page.

**Décision.** Un module est un dossier qui a un `index.ts`. Cet index déclare
une classe qui étend `Module` (`shared/module.vo.ts`), avec quatre champs :
`title`, `description`, `components`, `uses`. La description dit à quoi sert le module
et comment ses composants s'articulent, jamais qui s'en sert : un module ne
connaît pas ses clients. Un composant est un sous-module, nommé par sa classe,
ou un paquet npm que les fichiers du module importent. Les fichiers d'un module
ne sont pas des composants. `uses` nomme chaque module dont celui-ci dépend,
et dit pourquoi : c'est celui qui dépend qui le déclare. Quand c'est une notion
propre du module qui dépend d'un de ses sous-modules, `from` la nomme par sa
classe (`CoreModelFactory`). Le `README.md` de chaque module est généré de cette
classe par `pnpm generer-modules-docs`. Son schéma montre le module comme une
boîte qui contient ses composants, et une flèche par dépendance, avec son
pourquoi.

| Option | Pour | Contre |
|---|---|---|
| un skill qui demande à un agent de tenir les README | rien à coder | rien ne casse quand le README ment |
| tout dériver du code (exports, imports) | aucune dérive possible | ne dit pas pourquoi les pièces s'articulent ainsi |
| une classe à la main pour le sens, le reste dérivé et gardé | la prose se réduit à un titre, une description et un rôle par composant ; un renommage casse la compilation | une classe de plus dans chaque index |

La troisième, choisie par le porteur. Il a aussi tranché que la classe vit dans
l'`index.ts`, et non dans un fichier à part : l'index est le point d'entrée qui
décrit le module et expose son contenu.

**Conséquences.** Dans un `index.ts`, la classe `Module` tient lieu de l'en-tête
de QUAL-001 : il n'y a qu'un texte à tenir. `tests/docs-des-modules.test.ts`
échoue si un README n'est pas à jour, si un sous-module ou un paquet importé
n'est pas déclaré, ou si un composant déclaré n'existe pas. Il exige aussi une
entrée de `uses` par dépendance lue dans les imports, ni plus ni moins : le
schéma de tout module se tire donc du code, et seul le pourquoi s'écrit. Deux
modules qui s'importent l'un l'autre ne peuvent pas se nommer par leur classe :
le cycle des deux moteurs du socle a été cassé pour cela (PR #580). Un README de module
ne se corrige jamais à la main. Les index se chargent par Vite, parce que ceux
de l'écran réexportent des composants React. Aucun code de l'app ne lit ces
classes : le build les retire du bundle. Une classe sans module parent porte
`@public`, pour que knip ne la compte pas comme un export mort. Tous les
modules de `core/` et de `front/` ont leur classe : un `index.ts` sans elle fait
échouer le test. `server/` n'a pas
d'`index.ts`, donc pas de module.
