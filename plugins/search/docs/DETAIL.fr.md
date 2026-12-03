# Recherche

Connecte 12 moteurs de recherche web (Exa, Brave, Naver, Kakao Daum, You.com, Parallel, Keenable, Tavily, TinyFish, Jina, Firecrawl et Bing) à DSH, propose la **Recherche automatique** (`auto`) dans l'ordre défini, des modes combinés Corée (`korea`, `korea-group`, `korea-seq`), le groupe Recherche du menu `/` (`/search`, `/exa`, `/brave`) et un bouton **Recherche** par discussion.

Ceci n'est pas un plug-in officiel de Exa, Brave ou de DeepSeek.

## Mode d'emploi

1. Activez **Recherche** sur la page Plug-ins de DSH.
2. Sur la fiche du plug-in, choisissez le moteur web par défaut (`auto` par défaut), réglez **Ordre des moteurs automatiques**, puis saisissez vos clés API et le **Nombre de résultats** (appliqué dès la recherche suivante sans redémarrer).
3. Posez vos questions normalement ou sélectionnez `/search`, `/exa` ou `/brave` dans le groupe Recherche du menu `/` pour cibler un moteur et une limite pour une seule requête.
4. Cliquez sur le bouton **Recherche** sous la zone de saisie pour fixer un moteur ou couper la recherche dans cette discussion (revient sur `auto` au redémarrage). Vous pouvez aussi taper `/search off` pour retirer les outils de recherche de cette discussion, `/search on` pour les rétablir, et `/search` suivi d'une espace puis Entrée pour voir l'état.

Exemples de commandes :

- `/search ko Seoul weather` — recherche conjointe Naver + Kakao (pages communes d'abord)
- `/search naver 30 Seoul weather` — jusqu'à 30 résultats depuis Naver pour cette requête
- `/search exa max Seoul weather` — recherche Exa au maximum autorisé (100)
- `/exa Seoul weather` · `/brave 10 Seoul weather` — recherche directe Exa ou Brave
- `/search off` · `/search on` — retirer ou rétablir les outils de recherche dans cette discussion (`/search`, une espace puis Entrée affiche l'état)

## Fonctionnalités

| Action | Détails | Outils et commandes |
|---|---|---|
| Recherche auto | Parcourt les moteurs cochés selon **Ordre des moteurs automatiques**, bascule en cas d'échec, de résultat vide ou de quota (402/429) et ignore ceux sans clé requise. | `web_search` (`auto` par défaut) / `/search auto` |
| 12 moteurs individuels | Prend en charge 6 moteurs sans clé obligatoire (`you`, `parallel`, `keenable`, `tavily`, `firecrawl`, `bing`) et 6 à clé obligatoire (`exa`, `brave`, `tinyfish`, `jina`, `naver`, `kakao`). | `engine_search`, `exa_search`, `brave_search` |
| Modes combinés Corée | Naver + Kakao ensemble avec résultats communs en tête (`korea`/`ko`), groupés par moteur (`korea-group`/`ko-group`) ou séquentiels (`korea-seq`/`ko-seq`). | `/search ko`, `/search ko-group`, `/search ko-seq` |
| Lignes `/` ponctuelles | Indique moteur et nombre (`1`–`100` ou `max`) pour un message, replié en puce `Recherche · moteur`. | `/search`, `/exa`, `/brave` |
| Sélecteur par discussion | Fixe un moteur pour `web_search` ou coupe les outils de recherche tout en conservant `web_fetch`. | Bouton **Recherche** de l'éditeur, `/search off`, `/search on`, `/search` (état) |

Transmet uniquement la requête aux moteurs externes choisis et conserve l'ordre, les limites et les clés API localement dans DSH.

## Limitations

- **Quantité et taille** : 10 résultats par défaut (`DEFAULT_COUNT: 10`) ; les commandes acceptent `1`–`100` ou `max`, plafonnés selon le moteur : 100 pour Exa, Naver, Firecrawl et You.com avec clé ; 50 pour Kakao, Keenable et You.com sans clé ; 20 pour Brave, Tavily, Jina et Parallel avec clé ; 10 pour TinyFish, Bing et Parallel sans clé (fixe). Extraits Exa : 400 caractères par défaut (max 2 000). Arguments de commande limités à 4 000 caractères (`MAX_ARGS`).
- **Limites d'appels** : You.com (100/jour sans clé, ~20 000 sur 60 jours avec clé), Keenable (1 000/h par IP sans clé, 100 000/mois avec clé), Naver (25 000/jour), Kakao (30 000/jour), TinyFish (12 000/jour, 30/min), Tavily (faible quota sans clé, 1 000 crédits/mois avec clé), Firecrawl (faible quota par IP sans clé, 1 000 crédits/mois / 500 recherches max avec clé), Exa (10 $/mois ~1 400 recherches), Brave (5 $/mois ~1 000 recherches), Jina (10M jetons offerts ~1 000 recherches), Parallel (usage léger sans clé, 5 $/mois ~5 000 avec clé), Bing (sans quota fixe ; usage intensif exposé aux blocages ou captchas). En mode `auto`, une erreur 402/429 (ou Firecrawl 403 sans clé) met le moteur en pause 10 min (`QUOTA_COOLDOWN_MS`). Délai par moteur : 20 s (`timeoutMs`, 1–60 s) ; budget global `auto` : 50 s (`AUTO_BUDGET_MS`).
- **Connexion et autorisations** : Exa, Brave, TinyFish, Jina, Naver (`NAVER_CLIENT_ID` + `NAVER_CLIENT_SECRET`) et Kakao (`KAKAO_REST_API_KEY`, clé REST API uniquement) exigent une clé. You.com, Parallel, Keenable, Tavily, Firecrawl et Bing fonctionnent sans clé. Un coffre en lecture seule empêche l'enregistrement depuis la page.
- **Fraîcheur des données** : Résultats web en temps réel renvoyés lors de la requête. Les autorisations de volume via commande (`createCountGrants`) expirent après 30 minutes (`COUNT_GRANT_MS`).
- **Fonctions non prises en charge** : Les commandes `/search`, `/exa` et `/brave` n'acceptent aucune pièce jointe. Le bouton **Recherche** par discussion reste en mémoire (revient à `auto` au redémarrage) et ne s'applique pas si `web_search` utilise un autre plug-in. Les pages CAPTCHA Bing provoquent une erreur sans contournement. Firecrawl sans clé peut retourner 403 derrière un VPN ou proxy. Les lignes `/search off` et `/search on` ne prennent pas de question, et l'état coupé reste en mémoire : un redémarrage de DSH réactive la recherche.
- **État du service** : Les quotas gratuits et API externes peuvent évoluer sans préavis (Naver interroge NAVER API HUB puis bascule sur `openapi.naver.com` en cas de 401/403 pour les anciennes clés).
- **Coût** : Plug-in gratuit ; les paliers gratuits n'engendrent aucun coût, tandis que la facturation au-delà (Exa >10 résultats, Parallel avec clé >10, Firecrawl 2 crédits par 10 résultats, jetons Jina) relève de vos comptes fournisseurs.
- **Confidentialité et stockage** : Les requêtes sont envoyées aux moteurs choisis. Les clés sont stockées localement dans le coffre DSH (Exa et Brave lisent aussi `~/.dsh/exa-api-key`, `~/.dsh/brave-api-key` et les variables d'environnement), masquées (`***`) en cas d'erreur et jamais renvoyées sur `/api/dsh-search/*`. L'ordre et les limites sont sauvegardés dans le profil ; l'état par discussion et les pauses restent en mémoire.
- **Région et langue** : Sans restriction géographique, bien que Firecrawl sans clé et Bing dépendent du réseau/IP. Interface traduite dans les 9 langues DSH ; marché Bing par défaut `ko-KR`, filtre `moderate`.
- **Réseau** : Connexion internet indispensable pour interroger les moteurs externes.

## Paramètres

| Clé | Défaut | Signification |
|---|---|---|
| `autoOrder` | `exa, brave, you, parallel, keenable, tavily, tinyfish, jina, firecrawl, naver, kakao, bing` | Ordre et activation dans `auto` |
| `count` / `counts` | `10` | Nombre de résultats par défaut par moteur |
| `timeoutMs` | `20000` | Délai maximal par moteur (ms, 1 000–60 000) |
| `bingMarket` | `'ko-KR'` | Paramètre `mkt` et `Accept-Language` Bing |
| `safeSearch` | `'moderate'` | Filtre de recherche sûre Brave et Bing (`off`, `moderate`, `strict`) |
| `exa.type` / `exa.snippetChars` | `'auto'` / `400` | Mode Exa et longueur d'extrait (max 2 000) |

## Désactivation et désinstallation

- Désactiver : Coupez **Recherche** dans Plug-ins DSH ; si `web.searchProvider` pointe vers un moteur de ce plug-in, modifiez-le dans **Paramètres → Recherche web et récupération**.
- Désinstaller : Exécutez `./install.sh --remove` ou supprimez via la page Plug-ins. Les clés dans le coffre ou `~/.dsh/exa-api-key` / `~/.dsh/brave-api-key` demeurent jusqu'à suppression manuelle.
