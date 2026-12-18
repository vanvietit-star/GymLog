# VIETNE Carbon Performance — v11.5.0 candidate

OLED-first Gym Mode: pure black canvas, original angular red accents in the native safe-area, compact plan/time/set HUD, accessible exercise navigation, pixel companion beside the exercise title. Shooting retains its own existing palette and workflow.

The 12 active Full Body A/B/C exercise IDs have original 64×64 px pixel character animations. Each local lossless WebP atlas contains 3 poses (192×64); CSS displays them in a 1.56 s loop. Effects Off, system reduced motion, and the all-exercise overview stop the loop. Exercises outside this pilot retain their existing guide; no mismatched sprite is substituted. Illustrations are decorative and not a technique guide.

The IndexedDB schema, database name, app logic, training program, Smart Weight, personal videos, backup logic and shooting data are untouched. The service worker precaches all 69 assets without changing the existing activation policy.

Candidate only. Local Node regression suites pass. Browser regression compares a fresh installation and upgrade from the previous v11.4.3 stable commit with synthetic data. Real iPhone 17 Pro Max PWA safe-area appearance and usability must still be accepted before publishing to production.
