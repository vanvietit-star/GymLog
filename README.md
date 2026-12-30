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
- Cache at this release: gym-v11-dev-7; 49 entries, versioned JS/CSS use ?v=11.3.3. Offline check discovers the cache by prefix and controller scope rather than a hardcoded revision. The Shooting journal header uses its blue-silver palette.
- Merge preserves current draft, settings, lastBackup and existing IDs; only if current settings.training is missing or null and the imported state has it, copy that training configuration. Other imported settings are ignored. Replace behavior is unchanged.
- After the first successful state write per page session, request persistent storage once, silently, without blocking the write or changing the UI. The manual settings button remains available; browser approval is not guaranteed.
- Syntax check (from repo root): `find . -name '*.js' -not -path './.git/*' -exec node --check {} \;`. Run all six tests: `for f in tests/*.cjs; do node "$f" || exit 1; done`. New asset test: `node tests/sw-assets.test.cjs`.
- iPhone release checks: update online without clearing website data; confirm 49/49 cache; airplane-mode close/reopen and navigation; ZIP/JSON merge with/without existing training settings, replace only after a safety backup; verify persistent-storage status and manual request.

## v11.3.4 — Upper-body priority training (development candidate)
- Cache: gym-v11-dev-8, 49 assets; all versioned URLs use ?v=11.3.4. No schema/database/backup changes; storage.js, legacy.js and training.js are unchanged.
- Three Full Body sessions (6 exercises each, exactly three 3-set exercises each). A: Chest Press Machine, Lat Pulldown, Leg Press, Lateral Raise, Triceps Pushdown, Biceps Curl. B: Incline Dumbbell Press, Romanian Deadlift, Lat Pulldown, Goblet Squat, Lateral Raise, Biceps Curl. C: Chest Press Machine, Seated Cable Row, Leg Press, Pec Deck / Cable Fly, Rear Delt Fly, Triceps Pushdown.
- Phase 3 / standard volume: A/B/C 15 working sets each (45 weekly). Chest 11, vertical pull 6, horizontal pull 3, lateral delts 4, rear delts 2, biceps 4, triceps 4, legs/hips 11. One primary category per set; secondary muscles not double-counted. The extra chest press replaces the proposed machine shoulder press to keep chest volume at least as high as legs and back; pressing still recruits the anterior delts indirectly. Direct overhead press, calves and core are not scheduled in this specialization, but all 24 library exercises, guides and rest values remain available. RDL is early in B to prioritize technique.
- Beginner progression unchanged (12 → 13 → 14 → 15 working sets per session). Only future new drafts use the new plans; existing workouts and unfinished drafts retain their exercises, sets and snapshots. Newly introduced exercises without prior history will not have prior weight suggestions; start light rather than copying loads from other exercises.
- Workout header/HUD and exercise chooser compacted on the workout screen only; set controls retain at least 44 px height. The standard three-working-set card fits before navigation at 390×844 in Chromium layout simulation; extra sets, long history hints and the active timer may require scrolling. No change to exercise actions or journal.
- Balanced is the default Sakuga level only when no valid localStorage preference exists; valid saved preferences remain unchanged. No migration of effects settings.
- Progress adds read-only completed working-set counts for the last seven local calendar dates including today. Warm-ups, unfinished sets and future dates excluded; unknown IDs appear as unclassified, not guessed. No deload detection or automatic program adjustment.
- Tests from repo root: `find . -name '*.js' -not -path './.git/*' -exec node --check {} \;` and `for f in tests/*.cjs; do node "$f" || exit 1; done` (seven scripts). `node tests/plans.test.cjs` prints weekly primary-category volume and verifies catalog, guide assets/metadata, rest and phase progression. `node tests/sw-assets.test.cjs` verifies 49 assets. Browser layout checks use real renderer/CSS and mocked persistence, not actual iPhone or service-worker integration.
- iPhone checklist: backup before update; close all PWA/Safari windows and reopen online; confirm v11.3.4 and 49/49 cache; resume a pre-update draft and check exercise IDs/sets/history unchanged; after finishing, start next A/B/C with new plan; test phase 1/2/3 counts, timer, add/remove warm-up and set, swap exercise, selector, 7-day progress and preserved effect preference; airplane-mode reopen, ZIP/JSON backup merge/restore (replace only after safety backup), journal regression. Do not clear Safari data. Keep v11.3.3 on main until candidate is approved.

## v11.3.5 — VIETNE personal video update
- Optional local MP4 per exercise ID; import from Files, replace/delete, native inline playback with loop toggle; Settings has the 24-exercise video library. No upload or video assets in Git.
- Separate IndexedDB `gym-log-videos-v1` (v1), metadata and clips written atomically. Max 50 MiB per clip, 500 MiB total. H.264 MP4 recommended; metadata check is not a full codec guarantee.
- Existing `gym-log-v10`, workout schema, backup/restore, plans and Shooting are unchanged. Videos are not in workout ZIP/JSON; retain originals in Files. Browser eviction/site-data removal can affect both databases.
- Cache `gym-v11-dev-9`, 52 assets; close app windows and reopen online; never clear site data. Verify actual offline playback and persistence on iPhone. Rollback baseline: 4e5db45a2156aa75c72ba6393bb302baa27497bb.

## v11.4.0 — VIETNE Analytics
- Read-only local analytics for 7/30/90 days or all history: sessions, working sets, duration, comparable exercise performance, historical PR events, weekly goal streak, activity map, milestones, body weight and conservative training observations.
- Seven-day muscle sets versus current A/B/C phase reference (not a retrospective target). Equal-length prior-period comparisons. Exercise variants with incompatible units are separated; unknown legacy units are not ranked by load. No invented RIR/recovery or hypertrophy scores.
- Video library stays at 24 exercises. Workout schema, training engine, existing videos, shooting, backups and app identity unchanged. Removed visible Preview branding; PWA name Gym Log VIETNE. Existing home icon name may not update automatically.
- 55 cached assets; rollback 2201fc3dd8ffc8ff23b6d5b967e9eabd278f00f7. iPhone offline and real browser QA still required. Do not clear site data.

## v11.4.1 — Smart Input

- New drafts and catalog swaps prefill completed working-set loads from the latest matching exercise ID and unit; no auto-fill on resumed drafts. Mixed loads use the last planned number of recorded sets. Reps remain blank and sets unchecked. Warm-ups excluded.
- Optional per-exercise equipment increment in existing settings; same-load full target sets at top reps, matching target range and outside Beginner Phase 1 allow a suggested increase, capped at 10%; no automatic increase without a configured increment. Actual RIR and technique are not recorded, so verify manually. Explicit apply actions affect unchecked working sets only, with confirmation before replacing entered weights.
- Decimal text input with decimal keyboard accepts dot or comma; strict numeric validation and normalized snapshots preserve decimals, including history editing and body weight. No IndexedDB, backup format, video or training rules changes. Optional settings travel in full backup; merge retains current settings as before.
- Cache gym-v11-dev-11; 55 assets. No FitX integration.

## v11.4.2 — FitX Exercise Guide

- Guide modal only: seven fixed equipment references (seated chest press, cable lat pulldown, seated selectorized leg press, rope triceps pushdown, V-handle seated cable row, pec deck, reverse pec deck). Original inline SVG recognition illustrations, not photos or verified exact Aachen-Mitte models. German names, machine setup, steps, breathing and common errors; explicit external sources opened on demand. No third-party image copies or automatic external requests. Existing motion illustrations retained for the other 17 guides; incompatible old diagrams are not displayed for the seven updated guides. All personal video hooks and exercise IDs preserved.
- App logic, training, storage, analytics, manifest, photos and backup unchanged. Guide text and images are offline with guide-v3.js; online links require network. Cache gym-v11-dev-12 (55 entries). No FitX live integration or per-machine data model. When changing machines, establish a new appropriate load manually.

## v11.4.3 — Stability & Data Safety

- Targeted fixes from three independent audits: safe date rendering, structured import validation, atomic pre-Replace recovery slot (state and images; download the recovery ZIP in Settings), enqueue-time snapshots, closed-IDB recovery, best-effort pending input flush on background, mutation guard, stable rest-timer controls, consistent Smart Input advice and no silent older load for ambiguous duplicate exercises. Existing DB version, stores, backup format, training plans and training rules unchanged.
- Production cache `gym-v11.4.3` scoped by registration; 56 assets, waiting-update guidance in Settings. No automatic reload or skipWaiting. Check ZIP actually saved to Files/iCloud; personal MP4s excluded. Video saves check an advisory origin-wide storage reserve of 20 MiB in addition to the file when estimate is available. No guarantee against eviction. Avoid two simultaneous windows; cross-window revision protection deferred.
- Rollback baseline: 2e7b024408d06d1b57c4640deb4c55ad1934d033. Rollback code does not undo changed workout data. Browser/iPhone regression must be verified before release.

## v11.5.3 — Analytics Accuracy Patch
- Correct top-load/reps comparisons, comparable e1RM and explicitly labelled load-only changes; preserve high-rep and decimal recordings.
- Distinct training days for consistency; recent, prioritized insights; weight change based on the displayed seven-day trend.
- Clarify incomplete A/B/C windows, prior-period coverage, PR units, duration coverage and empty filters. No changes to workout logic, Smart Input, data schema or backups.
- Offline cache updated to the release version, with fresh/upgrade analytics browser regression coverage.

## v11.5.4 — VIETNE Performance Analytics UI
- Three focused views: Tổng quan, Tiến bộ (list and exercise drill-down), Nhóm cơ (interactive front/back muscle map with direct set-count callouts).
- The 7-day map aggregates original primary groups for display, shows the original group breakdown and recorded exercise counts on selection, and never treats color as muscle growth, recovery or a biological target. Goals appear only when A/B/C are represented in the window.
- Analytics formulas, Smart Input, workout/program handling, IndexedDB, backup format, Shooting and personal videos remain unchanged. Versioned cache stays at 69 precached resources; no new dependencies or external assets.

## v11.5.5 — Recovery integrity fix + Analytics UI
- Includes the v11.5.4 user interface. Uses a new cache identity so clients that briefly installed v11.5.4 receive the fix.
- Before Replace, materialize independent copies of existing photo bytes within the same IndexedDB readwrite transaction; abort if any copy fails instead of deleting the live records. Database name, version, stores, backup record shape and ZIP format are unchanged.
- Browser regression verifies actual recovery bytes, reload, same-ID overwrite, refusal of unreadable recovery photos without partial writes, and direct upgrades from 11.5.3 and 11.5.4.

## v11.5.6 — Muscle map callout alignment
- Align labels to the inner edges of the two label columns; separate the back and triceps leaders, keep their dots inside the correct anatomical regions, and prevent leader intersections.
- Geometry regression checks marker separation, line crossings, label bounds and marker placement on 320/390/440 px viewports. No data or calculation changes.

## v11.5.7 — Weight chart clarity
- Show recorded weigh-ins and the existing Analytics 7-day average as separate, labelled series on a calendar-spaced axis; retain up to 40 recent observed dates, with no invented daily points.
- Use readable grid ticks and high-contrast weight card labels in OLED mode. No change to saved measurements, storage, backup, training or Analytics formulas.
- Regression checks include decimal-comma imports, sparse/duplicate/flat data, chart geometry and contrast, and direct upgrades from v11.5.6.

## v11.5.8 — Workout sprite state
- Switch the focused sprite from repeated lifts to a gentle idle pose while the existing rest dock is visible; a completed exercise displays a stationary completion badge and a one-shot celebration on the saved final working set.
- Unticking and ending rest return to the correct state. Off, Reduce Motion and all-exercise overview remain static. No new sprite assets, training rules, timer changes or data/schema changes.

## v11.5.9 — Supplied pixel animations
- Use the supplied rest-water, exercise-clear and workout-clear WebP strips unchanged, with the original 2950/1950/2240 ms frame sequences. Rest loops during the existing timer; celebration plays once on a saved set/buổi transition. Static poses remain when effects or motion are disabled.
- Offline cache contains 72 resources (3 new small local sprites). No changes to workout, timer, analytics, backup or storage logic.

## v11.5.10 — Workout Safety & Navigation
- Confirm completion (even when all working sets are done); show completed/remaining working sets. Keep the existing validated partial-session save and post-save celebration.
- Reopen only the most recently saved, unedited workout for up to one hour, with no active draft. Preserve its original ID, full pre-save draft, start time, and an unexpired rest deadline. Store/delete the local checkpoint atomically in the existing kv store; clear it on new workouts and imports. It is not part of portable JSON/ZIP backups. No database or schema version change.
- App-local left-edge swipe closes overlays and nested views, or returns to the workout overview while keeping the draft. Root tabs do not navigate; respect input focus and reduced motion. iPhone physical gesture testing is required.
- Add checkpoint, safety and gesture regression coverage; precache 73 assets. No changes to the training or analytics formulas, sprites, video storage, or Shooting.

## v11.5.11 — Dynamic Island pilot (iPhone)
- Device-local opt-in, off by default. Automatic mode requests the native Clock timer after a successful set/adjustment save; Manual mode starts only through the rest dock's ⋯ → Dynamic Island. After a requested handoff, adjustments/early stop/finish/cancel request a sync. No background launches, no app visibility-triggered cancellation; normal local countdown remains authoritative. No DB, backup, training or analytics changes.
- Configure a personal Shortcut named **GymLog Rest Timer** before enabling. It accepts a number in seconds as text; 0 means stop. In Shortcuts: Get Numbers from Shortcut Input (keep this value); Get Current Timer (Remaining Time, seconds); if remaining time > 0, Show Alert with Cancel enabled ("Only continue if this is the GymLog timer"), then Cancel Timer. End If. If the saved input number > 0, Start Timer for that number of seconds. End If. Confirm cancellation only for GymLog, never another Clock timer. Do not configure unconditional Cancel Timer.
- iOS may prompt, open Shortcuts, refuse a launch, or delay countdown startup. Return to GymLog manually if needed. No reliable native acknowledgement or timer identifier, so no guarantee of synchronization or safe automatic cancellation of multiple system timers. If a launch is blocked use the manual rest menu, and if necessary stop the timer by holding Dynamic Island. Test start, early stop, extra 30 seconds, other active timer and offline on physical iPhone before relying on it.
- Cache 74 files; previous release preserved as rollback/v11.5.10.
