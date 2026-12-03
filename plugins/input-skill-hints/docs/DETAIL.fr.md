# Astuces de compétences

Affiche un indice gris après `/compétence` dans la zone de saisie avec complétion par Tab / →, aligne les descriptions du menu sur la langue active de DSH, remplace le préfixe répété « utilisateur uniquement » par un badge « appelable par l'IA » uniquement lorsque l'IA peut appeler la compétence, permet la recherche par mots-clés dans les descriptions et ajoute `/skill-hints` ainsi qu'un bouton Copier sur les sorties de commandes. Opère uniquement sur les dossiers locaux (`~/.dsh/skills`, `~/.agents/skills`) et un script local.

Ceci n'est pas un plug-in officiel de DeepSeek.

## Mode d'emploi

1. Activez **Astuces de compétences** dans Plug-ins DSH.
2. Saisissez `/nom-competence` pour afficher son `argument-hint` gris (interface coréenne de DSH) ; tapez le début d'une option puis **Tab** ou **→** pour compléter avec une espace.
3. Dans le menu `/`, saisissez des mots-clés coréens, 2+ consonnes initiales coréennes ou 2+ caractères alphanumériques anglais pour chercher dans les descriptions courtes.
4. Exécutez `/skill-hints` pour voir l'état, ou `/skill-hints sync` pour synchroniser aussitôt.

## Fonctionnalités

| Action | Détails | Outil / Chemin |
|---|---|---|
| Indice gris et complétion | Affiche `argument-hint` dans les 9 langues DSH et complète options `--` et sous-commandes avec **Tab** / **→**. | `--dsh-composer-hint`, `paste` synthétique |
| Synchro langue et alerte | Exécute `~/.agents/bin/dsh-sync-skills --apply` au démarrage et au changement de langue ; affiche un bandeau de redémarrage si modifié. | `sync.js`, `/api/dsh-skill-hints` |
| Badge IA et résumés | Supprime « utilisateur uniquement · » dans 9 langues et affiche les résumés courts traduits (`translations` et 6 skills intégrés) sans modifier les `SKILL.md`. | `SKILL_ROW`, `skill-hints.json` |
| Recherche par description | Recherche dans `/` par mots coréens, termes non ASCII (CJK, cyrillique, accentués) ou 2+ caractères ASCII. | `installSkillSearch` |
| Commande d'état et synchro | Affiche langue, nombre de compétences, résumés manquants (max 20 noms) et état de synchro, ou synchronise. | `/skill-hints`, `/skill-hints sync` |
| Copie de sortie de commande | Ajoute un bouton **Copier** sur les sorties de commandes `/` dépliées (hors aperçus de fichiers). | `installCommandCopy` |

L'écriture disque n'a lieu que lorsque `~/.agents/bin/dsh-sync-skills --apply` met à jour `~/.dsh/skills/*.md` ; les `SKILL.md` d'origine et descriptions destinées à l'IA restent intacts.

## Limitations

- **Quantité et taille** : Cache hôte de `2 000 ms` ; cache client de recherche plafonné à `2 000` entrées. `/skill-hints` liste au maximum `20` noms sans résumé. Délai du script de `30 s` (`30 000 ms`) et rafraîchissement au focus limité à `5 s` (`5 000 ms`).
- **Limites d'appels** : Sans objet. Aucun service externe ; lit uniquement les fichiers locaux et `/api/dsh-skill-hints`.
- **Connexion et autorisations** : Aucun compte ni clé requis. La synchro requiert `~/.agents/bin/dsh-sync-skills` exécutable (`X_OK`).
- **Fraîcheur des données** : Reflète les fichiers locaux à 2 s près ; après réécriture des enveloppes, quittez complètement DSH (`⌘Q`) et relancez-le pour actualiser le menu `/`.
- **Fonctions non prises en charge** : Les compétences sans entrée `translations[locale]` dans `skill-hints.json` gardent la description d'origine de `SKILL.md`. La complétion ne remplit que les options/sous-commandes anglaises en minuscules entre `[…]` (pas les paramètres génériques) et laisse passer **Tab** / **→** si un menu est ouvert, l'IME compose ou le curseur n'est pas en fin de ligne. Ignore la synchro auto si `dsh-sync-skills` est absent.
- **État du service** : La synchro disque repose sur `~/.dsh/skills/*.md`, tandis que les résumés et indices du menu `/` basculent instantanément via `/api/dsh-skill-hints`. À revérifier après mise à jour DSH.
- **Coût** : Gratuit.
- **Confidentialité et stockage** : Aucun envoi externe. Lit localement `~/.dsh/skills`, `~/.agents/skills` et `~/.agents/skill-hints.json` ; la fermeture du bandeau est enregistrée uniquement dans `sessionStorage` (`dsh-skill-hints:restart-dismissed`).
- **Région et langue** : Aucune restriction. `/skill-hints`, le bandeau, le bouton Copier, le badge IA, 6 skills intégrés et les résumés et indices de `skill-hints.json` gèrent les 9 langues DSH (`ko`, `en`, `zh`, `ja`, `es`, `fr`, `de`, `ru`, `pt`).
- **Réseau** : Fonctionne hors ligne.

## Configuration et chemins

- Route hôte : `GET /api/dsh-skill-hints` (`locale`, `hints`, `labels`, `aiAlso`, `restart`)
- Chemins lus : `~/.dsh/skills`, `~/.agents/skills`, `~/.agents/skill-hints.json`, `~/.agents/bin/dsh-sync-skills`

## Désactivation et désinstallation

- Désactiver : coupez **Astuces de compétences** dans Plug-ins pour retirer indices, bandeaux et boutons de copie et rétablir les libellés d'origine.
- Désinstaller : `./install.sh --remove` ou depuis la page Plug-ins.
