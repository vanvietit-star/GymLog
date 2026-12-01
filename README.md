# Gym Log Anime v11 — Dual Mode development snapshot

Development branch only. Do not deploy over the production origin or app data without a backup and explicit approval. Deploy the contents at the root of a separate HTTPS origin; a different path on the same origin is not isolated IndexedDB storage.

## Implemented
- Two entry modes, distinct navigation, shooting journal overview, entry, archive, statistics, gallery, safety checklist, glossary and coach notes.
- Optional range, discipline, duration and cost fields saved in existing v10 shooting records. Storage.js and legacy.js are unchanged; v10 schema retained. Grouped statistics exclude unknown scoring systems.
- Existing quick/series entry and photo routines retained. Fixed unnecessary quick-entry re-render when changing number of shots.
- Browser A4 landscape print layout for private German Schießbuch. On supported browsers, choose Save as PDF in print dialog; not a certified record.
- Explicit cache completeness check, persistent-storage request, seven-day backup reminder. Storage permission and actual offline behavior depend on browser. No external runtime.
- Guide close button fixed outside scroll body. Previous two-pose cross-fade is disabled: keep distinct static illustrations until multi-stage exercise animation can be validated for each device and motion. No claim of clinically or professionally validated exercise illustrations.

## Tests performed
Node --check for all JS; Chromium in-memory with mock storage: two modes, gym draft, guide scroll and close, quick-entry new and edit including metadata, statistics, 20 viewport checks at 320/375/390/430px. No uncaught page errors in tested flows. Actual HTTP access is blocked by the test environment. Real IndexedDB, photo backup/restore, service worker offline reload, PDF print, and iPhone Safari/PWA require additional testing. Multi-stage gym animation is outstanding. This is not a production release.

## v11.1 Visual Upgrade
- Two original manga WebP artworks, stored locally and precached; text remains accessible HTML.
- Mode-specific 360 ms entry swipe, reduced-motion respected.
- Scoped cache lookup and versioned UI assets. No changes to app.js, storage.js, legacy.js, journal logic or IndexedDB.
- Exercise motion remains outside this update.

## v11.2 Training Update (development candidate)
- Beginner progression, separate warm-up sets, unified rest metadata, recovery advice, new A/B/C sequence. Schema 10 retained. Close all app windows and reopen to activate a waiting service worker; do not clear website data. Exercise illustrations remain static.
- Browser, actual iPhone Safari, full backup restore, and offline transition remain release gates. This candidate is not a verified production release.
- Training regression command: `node tests/training.test.cjs`.

- Training regression: `node tests/training.test.cjs` and `node tests/training.integration.cjs` (mock state, not browser tests). Rollback to v11.1 after recording v11.2 warm-ups can include those warm-ups in old-version statistics; keep a pre-update ZIP.

## v11.3 Sakuga Effects Update
- Presentation-only layer; existing training plans, workout history, IndexedDB, backup format and personal journal logic unchanged. No video files or network dependencies added.
- Four device-local effect levels: Overdrive (default), Balanced, Light, Off. System reduced motion and hidden tabs suppress decorative effects. Preference lives in localStorage, not workout backup.
- Gym: stronger set/PR visuals, exercise completion impact, workout summary in History after successful save, rest timer ring and expiry notification, card and guide transitions. No rapid full-screen flashes. Shooting journal: neutral navigation/scan and save feedback only; no new score effects.
- Update cache to dev-4, 49 assets. Close all app windows and reopen online; do not delete browser data. Tests: node tests/sakuga.test.cjs, node tests/training.test.cjs, node tests/training.integration.cjs. Device FPS and Safari offline behavior require real-device checks. Rollback baseline: 1bbf5876d75a36e53c7d259b43c18e6319df9703.

## v11.3.1 — Compact home
- Menu contains only Gym and Shooting doors, plus one settings icon. Backup, storage checks and Sakuga levels live in a dedicated settings screen; weight tab links to the same screen. Back returns to the main menu; restoring data retains the original restore behavior. Drafts and stored data are untouched by navigation. Cache dev-5, 49 assets.
- Regression: `node tests/settings.test.cjs`.

## v11.3.2 — Full-height launcher
- Compact header, equal-height Gym and Shooting doors filling the safe viewport, original artwork preserved with revised crop and readable overlay. Landscape places doors side by side. Settings and training screens unchanged. Cache dev-6; 49 assets.
- Static layout contract: `node tests/home-layout.test.cjs`.

## v11.3.3 — Cache and backup maintenance
- Current cache: gym-v11-dev-7; 49 entries, versioned JS/CSS use ?v=11.3.3. Offline check discovers the cache by prefix and controller scope rather than a hardcoded revision. The Shooting journal header uses its blue-silver palette.
- Merge preserves current draft, settings, lastBackup and existing IDs; only if current settings.training is missing or null and the imported state has it, copy that training configuration. Other imported settings are ignored. Replace behavior is unchanged.
- After the first successful state write per page session, request persistent storage once, silently, without blocking the write or changing the UI. The manual settings button remains available; browser approval is not guaranteed.
- Syntax check (from repo root): `find . -name '*.js' -not -path './.git/*' -exec node --check {} \;`. Run all six tests: `for f in tests/*.cjs; do node "$f" || exit 1; done`. New asset test: `node tests/sw-assets.test.cjs`.
- iPhone release checks: update online without clearing website data; confirm 49/49 cache; airplane-mode close/reopen and navigation; ZIP/JSON merge with/without existing training settings, replace only after a safety backup; verify persistent-storage status and manual request.
