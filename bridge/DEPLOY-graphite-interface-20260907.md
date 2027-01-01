# Graphite interface release — 2026-09-07

Status: published to REG.RU and verified over HTTPS on 2026-09-07.

- Scope: shared interface palette and surfaces only.
- Direction: graphite background, neutral glass panels, white typography, coral primary accent.
- Covered: home, songs, schedule, notes, song view, service mode, shared dialogs, navigation, login, and pull-to-refresh.
- Preserved: song editor layout, song-part semantic colors, Bridge commands, playback controls, data and backend behavior.
- REG.RU build: `reg-dist/`
- Upload archive: `reg-dist/selah-graphite-interface-20260907.zip`
- Archive SHA256: `270934e2e6503f0eaab1b6cdb8c9178040d5c06dd8b73eb2a2f398239e8d4b40`
- Production assets: `assets/reg-index-BLlayGZr.css`, `assets/reg-index-BJhxVfNn.js`
- Server staging directory: `/var/www/u3622525/data/selah-graphite-stage.JEks5D`
- Previous production index backup: `/var/www/u3622525/data/selah-graphite-stage.JEks5D/backup/index.html`
- Previous index SHA256: `08e3e6c6940c268691dd8f5a2c0004705d2ca513692dfa22f3c02c726c1ceaf0`

Validation:

- Vite production build succeeded.
- All six service-playback tests passed.
- Existing Lightning CSS warnings for Tailwind directives remain non-blocking.
- Public page returned HTTP 200.
- Public index SHA256: `4a7dcfb969ca6b72dc5e496e8ec0155b102f34d31032006f0ed3e696e8b80cec`.
- Public CSS SHA256: `76e65ecbe0ccd067e398889751ea75878bf5d9afbb21d3394d7ec664664afa71`.
- Public JavaScript SHA256: `00bc62cce9f27ed802e2548f4cfca59f8615dfac068855174122a9a2a6af60fb`.
- The public app loaded successfully and displayed the authenticated home screen.

Chord quick-paste fix:

- Accepts section headings with or without a colon in Russian and English.
- Expands compact forms such as `CC`, `FC(2)`, and `GGGG` into readable repetitions.
- Preserves chord rows and merges identical verses/choruses.
- Produces English structural labels while the musician view keeps its localized display.
- All 13 automated tests passed.
- Verified in the published editor with `Verse`, `Pre-Chorus`, repeated `Chorus`, and `Instrumental` input.
- Production index SHA256: `5a9be275de0664529cf5dec6acc05adfc2489b3c940908fd2eb3e98740064c13`.
- Production JavaScript SHA256: `89c2c380560703d91ca7c88d8a3847d85972118f10a4b3ecea8de83afb336836`.
- Previous index backup: `/var/www/u3622525/data/selah-chord-paste-stage.85w4Yc/index.before.html`.

Set-list follow-up fix:

- Cause: the event referenced `Во веки Яхве`, while the library title was `Вовеки Яхве`; exact title matching rejected the song.
- Matching now tolerates spacing, punctuation, letter case, and `ё`/`е`, while still accepting song IDs.
- Nine automated tests passed.
- Published index SHA256: `bf75190d1cbdc4d5c78888bf7a32531916499df5a19e088545d764967e52ab9b`.
- Published JavaScript SHA256: `72aeeeb5c7236d5f0661059a7b13888b024a94fec7bcd9a02c07c04493615c8f`.
- Previous index backup: `/var/www/u3622525/data/selah-setlist-fix-stage.PFewvz/index.before.html`.
- Verified in production: the six-song rehearsal set-list opens on `1. Славь` with the service controls available.

Publish procedure used:

1. Back up the current production `index.html`.
2. Copy the new hashed assets without deleting existing assets.
3. Replace `index.html` atomically.
4. Verify the public index and asset responses.
