# monsoonrider.com

The site of Monsoon Rider. Plain files, nothing to build.

- `index.html`, `style.css`, `app.js` – the front page: swipe through the bikes and hear them
- `account.js` – early access: accounts with Google or email, kept by Firebase (project `monsoon-rider`). The game is to use the same accounts
- `garage.html`, `road.html`, `ride.html`, `privacy.html`, `terms.html`, `pages.css` – the pages to read. The figures and facts on them come from the game
- `ads.txt` and the `google-adsense-account` tag – for AdSense. Its script is only on the three pages with something to read: Google allows no ads on "coming soon" screens

- `pics/` – pictures for the pages to read
- `bikes/` – the empty tea stall and each bike cut out, for wide and for upright screens
- `sound/` – the engines: loops at four speeds, with the gas open and shut, and the start
- `fonts/` – Yatra One and Poppins, under the SIL Open Font License

To try it on a computer: `npx firebase-tools emulators:start` in this folder, then open http://localhost:8123. Accounts made there are not real.

To publish: `npx firebase-tools deploy --only hosting`.

The pictures and sounds come from the game and are made by `tools/site/` in the game's own repository.
The game's art and sounds are © Monsoon Rider, all rights reserved.
