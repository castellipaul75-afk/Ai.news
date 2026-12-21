# AI News Center

Ta veille IA du jour, triée par thème et par importance, avec des récaps courts tirés des sources. Appli web installable (PWA).

Site : https://castellipaul75-afk.github.io/Ai.news/

- `index.html` : la structure de l'appli
- `css/app.css` : le design (rouge, noir et le dégradé holo des boutons)
- `js/app.js` : les sources, le classement, les récaps et les modes
- `icons/`, `fonts/` : logo et polices
- `sw.js`, `manifest.webmanifest` : installation sur PC et téléphone

Chaque modification envoyée sur `main` est publiée automatiquement.

## Apprendre et assistant IA

- **Formation** (`#formation`) : 5 grades (Explorateur → Expert), 30 modules, 120 leçons, 150 questions de quiz (mises en situation), 30 défis pratiques où l’on rédige ses propres demandes (`js/data/defis.js`), un examen final et un badge par grade, XP. Contenu dans `js/data/formation.js`.
- **Chronologie** (`#histoire`) : 72 dates de l'IA depuis 1943, recherche par année, période, nom, thème. Contenu dans `js/data/histoire.js`.
- **Assistant IA** (bouton « IA » sur toutes les pages) : guide intégré (glossaire `js/data/glossaire.js`, recherche, redirections). Pour brancher une vraie IA gratuite : voir `worker/README.md`, puis renseigner `aiEndpoint` dans `js/config.js`.
