# Brancher une vraie IA sur l'assistant (gratuit, environ 5 minutes)

Sans réglage, l'assistant du site fonctionne en mode **guide intégré**. Ce mode marche sans IA externe : il donne les définitions, fait les recherches et redirige vers les bonnes pages.

Pour qu'il puisse aussi **reformuler, expliquer et dialoguer librement**, on lui branche un modèle d'IA hébergé gratuitement par Cloudflare (Workers AI). Ce n'est pas obligatoire.

## Ce qu'il faut savoir avant

- **Coût** : l'offre gratuite de Cloudflare inclut un quota quotidien d'IA. Reste sur l'offre gratuite (n'ajoute pas de carte bancaire) : si le quota du jour est dépassé, l'IA s'arrête jusqu'au lendemain. L'assistant repasse alors tout seul en mode guide, sans aucune facture.
- **Sécurité** : aucune clé secrète n'est mise dans le site. Le modèle est relié au Worker côté Cloudflare, et le Worker n'accepte que les demandes venant de ton site.

## Étapes

1. **Crée un compte gratuit** sur `dash.cloudflare.com` (adresse e-mail et mot de passe).
2. Dans le menu de gauche, ouvre **Compute (Workers)** puis **Workers & Pages**, et clique sur **Create** puis **Create Worker** (modèle « Hello World »).
3. **Donne-lui un nom**, par exemple `ainc-assistant`, puis clique sur **Deploy**.
4. Clique sur **Edit code**. Efface tout le code affiché, puis colle **tout le contenu** du fichier `worker/assistant-worker.js` de ce dépôt. Clique sur **Deploy**.
5. Reviens sur la page du Worker et ouvre **Settings** puis **Bindings**. Clique sur **Add** puis **Workers AI**. Dans **Variable name**, écris exactement `AI`, puis clique sur **Deploy** ou **Save**.
6. Copie l'adresse du Worker, affichée en haut de sa page. Elle ressemble à `https://ainc-assistant.ton-nom.workers.dev`.
7. **Envoie-moi cette adresse** (ou mets-la toi-même dans `js/config.js`, entre les guillemets de `aiEndpoint`).

Une fois l'adresse en place, la mention en haut de l'assistant passe de « Guide intégré » à « IA connectée ».

## Modifier le comportement

- Les modèles utilisés sont en haut de `assistant-worker.js` (`MODELS`). Si le premier ne répond pas, le second prend le relais.
- Les règles (sujets autorisés, ton, longueur) sont dans `SYSTEM`.
- Pour autoriser une autre adresse de site (par exemple un nom de domaine acheté plus tard), ajoute-la dans `ALLOWED_ORIGINS`.
