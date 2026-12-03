# Rédaction en coréen

Ajoute la compétence `korean-natural-writing` à la liste des compétences de DSH. Elle rédige et peaufine des textes en coréen destinés à des lecteurs : billets de blog, documents de travail, publications sur les réseaux, e-mails. Elle garde le sens et le ton d'origine et allège seulement les tournures traduites, le remplissage et les structures répétitives.

Ceci n'est pas un plug-in officiel de DeepSeek.

## Utilisation

1. L'installation du kit avec `./install.sh` ajoute et active ce plug-in. Quittez complètement DSH (⌘Q) et rouvrez-le : la compétence apparaît dans la liste.
2. Demandez dans la conversation, par exemple « rends ce texte plus naturel » ou « corrige les tournures traduites », et l'agent lit et suit la compétence.
3. Pour l'appeler directement, tapez `/korean-natural-writing` dans le champ de saisie et joignez le texte ou le fichier.
4. Vous recevez seulement le texte retravaillé, sans commentaire. Demandez les raisons ou une comparaison avant/après si besoin.

## Fonctions

| Fonction | Ce qu'elle fait | Où |
|---|---|---|
| Rédiger | Vérifie le sujet, le lecteur et le ton ; à défaut, écrit dans un coréen poli et sobre. | Demande dans la conversation, `/korean-natural-writing` |
| Retravailler | Garde les faits, chiffres, dates, noms propres, liens, citations et code, et corrige les longs groupes nominaux, les doubles passifs, les conclusions toutes faites et les adverbes calqués sur l'anglais. Annule les modifications qui changent le sens. | Texte collé, texte désigné dans la conversation, un fichier |
| Exemples et cas | Lit les exemples (`references/examples.md`) et les cas de contrôle (`references/validation-cases.md`) fournis en cas de doute. | Dans la compétence |
| Votre copie d'abord | Si vous avez une compétence du même nom dans `~/.dsh/skills` ou `~/.agents/skills`, DSH utilise la vôtre et cette copie n'est pas enregistrée. Les compétences de `.dsh/skills` ou `.agents/skills` d'un espace de travail sont déjà prioritaires dans DSH. | Au démarrage de DSH |

## Limites

- **Quantité et taille** : Une compétence (un corps de 49 lignes et trois fichiers de référence). L'appeler ajoute ce texte au contexte de la conversation.
- **Limites d'appel** : Le plug-in n'envoie aucune requête. La rédaction est faite par le modèle choisi dans DSH ; ses limites s'appliquent.
- **Connexion et autorisations** : Aucune pour le plug-in. Appeler un modèle demande une connexion DSH ou une clé d'API. Modifier des fichiers passe par l'approbation d'écriture de DSH.
- **Fraîcheur des données** : Les consignes ont été écrites à partir de sources vérifiées le 2026-09-16. Elles ne suivent pas seules les changements d'orthographe ou de dictionnaires coréens.
- **Non pris en charge** : Ne dit pas si un humain a écrit un texte et ne garantit pas de passer les détecteurs d'IA. Ne s'applique pas seul aux vérifications d'orthographe, aux questions générales ni aux modifications de code. Le mode précision en plusieurs passes pour les longs textes n'est pas inclus. Ne traite que le coréen.
- **État du service** : Repose sur l'enregistrement des compétences de DSH (`skills`), vérifié sur DSH 0.2.2-rc.5. Si DSH modifie cette fonction, la compétence peut ne pas apparaître ; le journal de DSH affiche alors un avertissement `[dsh-korean-writing]`.
- **Coût** : Le plug-in est gratuit. L'utilisation du modèle suit le tarif du modèle choisi dans DSH.
- **Vie privée et stockage** : Le plug-in ne stocke ni n'envoie rien. Le texte à retravailler part vers le modèle de DSH comme le reste de la conversation. Pour un texte sensible, vérifiez d'abord la politique de données du fournisseur du modèle.
- **Région et langue** : Aucune limite régionale. Textes coréens uniquement, et la compétence est rédigée en coréen. La carte et cette page suivent la langue de DSH (9 langues).
- **Réseau** : Le plug-in fonctionne hors ligne. DSH n'a besoin d'internet que pour appeler le modèle.

## Désactiver ou supprimer

- Désactiver pour l'instant : éteignez **Rédaction en coréen** dans l'écran des plug-ins de DSH et redémarrez DSH.
- Supprimer : `./install.sh --remove`, ou supprimez-le dans l'écran des plug-ins.
