# Gimpy Games

Twenty-one browser games set in Gimpy Realms. Meet the creatures on the game covers, in the decks, and on the boards. The app includes the artwork, rules, and English word list.

## Play

Extract the ZIP and open `index.html` in a browser. Keep `assets` and `games` alongside it. Favorites, recent games, and supported high scores are saved in that browser. Blackjack and Goozle’s Slimeworks can resume an unfinished round.

On a phone, open a hosted copy in your browser. The bottom bar takes you to games, favorites, recent games, and scores. Four in a Row and Tic-Tac-Toe also offer a computer opponent. Checkers and Reversi use same-screen play.

## Share or host

Share the ZIP through Google Drive for downloading. To publish a click-to-play link, upload the entire extracted folder to a static host. Put `index.html` at the site root and keep the folder structure. Offline play runs directly from these files.

## Online play and scores

All 21 games have a **Multiplayer** option. Create a room and use **Messenger**, **Share invite** on supported devices, or **Copy link**. Your friend opens the link and taps **Join game** to take the second seat. Returning to the same invite in the same browser offers **Rejoin game** for either player. Each room stays open for 24 hours and supports rematches.

- **Shared matches** cover Four in a Row, Tic-Tac-Toe, Checkers, Reversi, Critter Doubles, and Wild Deck. The server validates turns and keeps facedown cards and the other player’s hand private.
- **Puzzle races** cover Sudoku, Reed Hunt, Solitaire, Hidden Mosaic, Luregob’s Grotto, Ruin Slide, and Goozle’s Slimeworks. Both players get the same puzzle, and the first to solve it wins.
- **Score challenges** cover Rune Riddle, Word Forge, Blackjack, Crystal Crush, Lava Smash, Wind Chimes, Bone Roll, and Firefly Feast. Compare points from the same starting setup on a shared clock. Blackjack compares hands won across five deals.

Both players tap **Ready** before a challenge starts. A challenge’s clock continues while a player is away. Reopening the room preserves posted points and the clock. The playable board starts again from the same setup if the page was closed or refreshed.

**Magmunch’s Lava Smash** and **Bonkbone’s Bone Roll** offer **Post score** after a run. Pick a nickname to submit your score to the weekly and all-time leaderboards. The weekly board starts on Monday in UTC. Each player’s highest score for the selected period appears once. These are community-submitted scores. **On this device** shows the browser’s personal best, including scores from offline play.

In solo **Cindergut’s Twenty-One**, each run starts with 100 virtual Gimpy Coins. Pick a wager of 1, 5, 10, or 25 coins, up to a quarter of your purse with a one-coin minimum. A regular win earns the wager, a natural blackjack earns double, and a tie returns the wager. At zero coins you can claim a fresh purse. The server saves your ranked purse, unfinished hand, and records for the same browser profile. Save a nickname to appear on **Peak coins** and **Longest run**, each based on your best single run. Offline practice has its own browser-saved purse.

### Run locally

Serve the repository from `http://127.0.0.1:8000` and start the Worker in another terminal. The site uses the local Worker automatically on `localhost` and `127.0.0.1`.

```sh
python -m http.server 8000 --bind 127.0.0.1
npx wrangler@4.176.0 dev --config backend/wrangler.toml --var "ALLOWED_ORIGINS:http://127.0.0.1:8000,http://localhost:8000"
```

Run the room and score tests with `node --test backend/tavern.test.mjs` on Node.js 24 or later.

Run `node --test games/slimeworks.test.mjs` to check the 20 pipe layouts and their solutions.

### Host online

Deploy the Worker and its SQLite Durable Object from `backend/wrangler.toml`. Set `ALLOWED_ORIGINS` to the site’s origin if you publish on a different domain. Set `GimpyOnlineEndpoint` in `online-config.js` to the Worker’s HTTPS URL, without a trailing slash, and republish the static site. The endpoint is public configuration. Player tokens stay in each browser’s local storage.

```sh
npx wrangler@4.176.0 login
npx wrangler@4.176.0 deploy --config backend/wrangler.toml
```

## Credits

The [art notes](ART.md) list the generated assets, source concept sheets, and prompts. The word games use English entries from [word-list 4.1.0](https://github.com/sindresorhus/word-list), derived from the [CC0 Letterpress word list](https://github.com/lorenbrichter/Words). Its package license is included in `assets/word-list-license.txt`.
