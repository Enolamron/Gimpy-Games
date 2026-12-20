# Gimpy Games

Twenty browser games set in Gimpy Realms. Meet the creatures on the game covers, in the decks, and on the boards. The app includes the artwork, rules, and English word list.

## Play

Extract the ZIP and open `index.html` in a browser. Keep `assets` and `games` alongside it. Favorites, recent games, and supported high scores are saved in that browser. Each game opens with a fresh round.

On a phone, open a hosted copy in your browser. The bottom bar takes you to games, favorites, recent games, and scores. Four in a Row and Tic-Tac-Toe also offer a computer opponent. Checkers and Reversi use same-screen play.

## Share or host

Share the ZIP through Google Drive for downloading. To publish a click-to-play link, upload the entire extracted folder to a static host. Put `index.html` at the site root and keep the folder structure. Offline play runs directly from these files.

## Online play and scores

**Ember vs. Splash** and **Bonkbone’s Bone Lines** have a **Multiplayer** option. Create a room and use **Share invite** on devices that have a share menu, or **Copy link**. Your friend opens the link and taps **Join game** to take the second seat. Returning to the same invite in the same browser offers **Rejoin game** for either player. Each room stays open for 24 hours and supports rematches.

**Magmunch’s Lava Smash** and **Bonkbone’s Bone Roll** offer **Post score** after a run. Pick a nickname to submit your score to the weekly and all-time leaderboards. The weekly board starts on Monday in UTC. Each player’s highest score for the selected period appears once. These are community-submitted scores. **On this device** shows the browser’s personal best, including scores from offline play.

### Run locally

Serve the repository from `http://127.0.0.1:8000` and start the Worker in another terminal. The site uses the local Worker automatically on `localhost` and `127.0.0.1`.

```sh
python -m http.server 8000 --bind 127.0.0.1
npx wrangler@4.176.0 dev --config backend/wrangler.toml --var "ALLOWED_ORIGINS:http://127.0.0.1:8000,http://localhost:8000"
```

Run the room and score tests with `node --test backend/tavern.test.mjs` on Node.js 24 or later.

### Host online

Deploy the Worker and its SQLite Durable Object from `backend/wrangler.toml`. Set `ALLOWED_ORIGINS` to the site’s origin if you publish on a different domain. Set `GimpyOnlineEndpoint` in `online-config.js` to the Worker’s HTTPS URL, without a trailing slash, and republish the static site. The endpoint is public configuration. Player tokens stay in each browser’s local storage.

```sh
npx wrangler@4.176.0 login
npx wrangler@4.176.0 deploy --config backend/wrangler.toml
```

## Credits

The [art notes](ART.md) list the generated assets, source concept sheets, and prompts. The word games use English entries from [word-list 4.1.0](https://github.com/sindresorhus/word-list), derived from the [CC0 Letterpress word list](https://github.com/lorenbrichter/Words). Its package license is included in `assets/word-list-license.txt`.
