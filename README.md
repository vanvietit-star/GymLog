# Gym Log Anime Edition — Preview 2

Deploy **to the same isolated preview origin as Preview 1**, not to the production GitHub Pages origin. The database and manifest ID remain unchanged, so the preview data can be reused if the origin is unchanged. Export a ZIP backup first. Production stays untouched.

## Deploy
Upload this ZIP (index.html at root) as static assets to the existing preview deployment. No build command, CDN or external runtime. The `sw.js` cache key is `gym-v10-anime-preview-2`; all app shell assets are local. Close/reopen the preview after deployment, and verify `GYM LOG 02 / PREVIEW` appears. Do not clear site data to update the app.

## Presentation rewrite
- `ui-v2.js`: new view layer — mission dashboard, focused exercise workspace with full list toggle, training HUD, archive, analysis, grouped journal form, dedicated weight entry and backups. Reuses original data-action contracts and calculations.
- `anime.css`: replacement theme with explicit grid sizing, non-wrapping 104px weight save button at 390px, diagonal design, halftone and new navigation.
- `motion.js`: selected Sakuga core drawing primitives and Anime.js v4.5.0 underdamped spring solver, adapted into a local bounded canvas/WAAPI implementation (not full upstream runtime). No Japanese lettering or sound. Effects after confirmed state changes; reduced motion supported. MIT notices retained.
- `app.js`, `storage.js`, `legacy.js`, `styles.css` are byte-for-byte the Preview 1 originals. No data/schema or business-logic change.

## Verification
- Node syntax checks for all JS.
- Chromium in-memory UI at 320/375/390/430px: all five tabs, no horizontal overflow, exercise selection, all/one view, tick and finish, save weight, journal save and mode switching, sample v9 migration, reduced-motion behavior. No uncaught page errors in exercised flows. Tick canvas visible after actual click.
- Browser storage was simulated in these UI tests. Actual IndexedDB persistence, service worker offline reload and Safari/iPhone standalone still require device testing; the environment blocks local HTTP navigation.
