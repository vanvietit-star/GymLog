# Gym Log Anime Edition — Preview 1

Dark Manga, offline-first, mobile PWA. **Deploy only to a separate HTTPS origin**, never to a subpath on vanvietit-star.github.io. The preview starts with its own storage; import an existing ZIP backup only if you choose to. Production database and main branch are not migrated by this package.

## Deploy
Create a separate Cloudflare Pages project, choose Direct Upload and upload the release ZIP (index.html at root). Open its actual HTTPS address on Safari and Add to Home Screen. No build command or external dependencies.

## Changes
- New manga CSS and original WAAPI/canvas motion, inspired by Sakuga VFX and Anime.js (not bundling their runtime). MIT notices in LICENSES.txt.
- App.js, storage.js, legacy.js and original styles.css match the production blobs. No schema or business-logic modifications.
- Distinct preview identity, icons and cache.

## Verification
Node syntax checks; Chromium in-memory 390px UI test for all five tabs, tick and finish, weight, sample v9 migration. Zero uncaught page errors in those flows. Storage persistence and service worker offline verification require an actual HTTPS deployment; Safari/iPhone device tests are outstanding.
