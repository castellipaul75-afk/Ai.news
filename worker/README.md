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

---

# Activer le générateur de contenus de l'Academy (espace admin)

L'espace admin se trouve à l'adresse `https://castellipaul75-afk.github.io/Ai.news/admin.html` (page non référencée par Google). Sans réglage, il permet déjà de **rédiger des astuces et des guides à la main** et de les publier par copier-coller sur GitHub. Les étapes ci-dessous activent la **génération par IA** et la **publication en un clic**. Elles utilisent le même Worker que l'assistant (étapes 1 à 7 ci-dessus).

## Où vont les clés ?

Toutes les clés sont des **secrets du Worker Cloudflare**. Elles ne sont jamais dans le code du site ni dans le navigateur, et jamais dans ce dépôt GitHub. Ne les colle nulle part ailleurs, et ne les envoie à personne (moi compris).

Dans Cloudflare : ouvre ton Worker, puis **Settings**, puis **Variables and Secrets**, puis **Add**. Choisis le type **Secret** pour chaque clé.

| Nom | Type | À quoi ça sert | Obligatoire ? |
|---|---|---|---|
| `ADMIN_TOKEN` | Secret | Ton code administrateur : une longue phrase que toi seul connais (20 caractères minimum). Tu la saisis dans l'espace admin. | Oui, pour générer ou publier |
| `ANTHROPIC_API_KEY` | Secret | Clé de l'API Anthropic (Claude), à créer sur `platform.claude.com`. | Au moins un des deux fournisseurs |
| `OPENAI_API_KEY` | Secret | Clé de l'API OpenAI, à créer sur `platform.openai.com`. | Au moins un des deux fournisseurs |
| `OPENAI_MODEL` | Texte | Nom du modèle OpenAI à utiliser (copie-le depuis la documentation d'OpenAI). | Oui si tu utilises OpenAI |
| `ANTHROPIC_MODEL` | Texte | Modèle Claude. Par défaut : `claude-opus-5-6`. | Non |
| `GITHUB_TOKEN` | Secret | Jeton GitHub qui permet au Worker de mettre à jour `data/academy.json`. | Non (sinon : publication par copier-coller) |
| `GITHUB_REPO` | Texte | Par défaut : `castellipaul75-afk/Ai.news`. | Non |

### Créer le jeton GitHub (facultatif)

Sur GitHub : photo de profil, puis **Settings**, **Developer settings**, **Personal access tokens**, **Fine-grained tokens**, **Generate new token**.
- **Repository access** : *Only select repositories*, puis choisis uniquement `Ai.news`.
- **Permissions**, **Repository permissions**, **Contents** : *Read and write*. Rien d'autre.
- Mets une date d'expiration, puis colle le jeton dans le secret `GITHUB_TOKEN` du Worker.

## Coûts et limites

- Les API Anthropic et OpenAI sont **payantes à l'usage** : achète un petit crédit et fixe une **limite de dépenses** dans leur console. Une astuce générée coûte en général quelques centimes ; un lot de 10 coûte plus cher, surtout avec un modèle haut de gamme.
- Le Worker limite à **20 générations par heure**. Ce compteur est en mémoire : il est remis à zéro quand Cloudflare redémarre le Worker. La vraie protection, ce sont la limite de dépenses dans la console du fournisseur et le code `ADMIN_TOKEN`.
- Avec Claude Opus 5.6, Anthropic exige une conservation des données de 30 jours (option par défaut des comptes) : n'envoie pas de données confidentielles dans le champ « Thème ».
- En cas de refus par un filtre de sécurité, le Worker demande à Anthropic de réessayer automatiquement avec un modèle de repli (option `fallbacks`). Le modèle réellement utilisé est indiqué sur chaque brouillon.
- Les appels sont faits avec `fetch` plutôt qu'avec les SDK officiels, parce que le code est collé tel quel dans l'éditeur Cloudflare, sans étape de compilation.

## Fonctionnement

1. Tu génères ou rédiges : le contenu devient un **brouillon**, stocké dans ton navigateur.
2. Tu relis, tu corriges, tu vérifies les informations sur les outils, puis tu coches la case de validation.
3. **Valider et publier** met à jour `data/academy.json` : directement si `GITHUB_TOKEN` est configuré, sinon par copier-coller sur GitHub. Le site se met à jour en une à deux minutes.

Rien n'est jamais publié sans ta validation.
