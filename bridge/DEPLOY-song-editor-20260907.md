# Song editor deployment — 2026-09-07

Published the previously built song editor release to existing REG.RU hosting. User uploaded editor-release.zip through ISPmanager; no custom upload endpoint was deployed.

- Archive SHA256: 5d276569512abbecb066f8a8e4b914e67abcaa88c995c56e48f875f39d681e91
- Server archive: /var/www/u3622525/data/editor-release.zip
- Staging and rollback: /var/www/u3622525/data/selah-editor-stage.wOtVf0
- Previous index: backup/index.html (SHA256 0c798d36bbf195b94d140220d44e46267f56847330cac2a396e90be2f722756a)
- Web root: /var/www/u3622525/data/www/selahworship.ru

Copied new hashed assets first, then atomically replaced index.html. Retained all old assets. No PHP, database, audio, or Bridge files changed during deployment.

Verified public HTTP response hashes:

- index.html: 28a5f9a7ea209ff1745cc00fa1e95b4a57be7da5b93efa613242c48ef5a9c1f9
- assets/reg-index-C6JNpRdp.css: 62e5bcefffd620d830c49ed57c859802ab58c938d1d832168960b9d2958a9ab0
- assets/reg-index-SAfeu7ie.js: 4b6e31a3d5fc97a559c9a3ec417933d11465da016afad6a2a12925561f99c17a

Prior validation: Vite build succeeded; six service-playback tests passed. Full TypeScript check has pre-existing errors in ableton-bridge.tsx and reg-supabase.ts. No browser or actual iPhone QA performed for this release.

Rollback: restore backup/index.html through a temporary file in web root and atomic rename; old hashed assets remain available.

## English quick-part buttons

Changed only the three primary quick-insert labels from `Куплет`, `Припев`, `Бридж` to `Verse`, `Chorus`, `Bridge`. Russian and English headings remain supported by the formatter.

- Previous editor index: backup/index-before-english-tags.html
- New index SHA256: 77d6798cf0634c03dedad1d7024c2e0e1991152af55eb98b5c561772f6cc2169
- New JS: assets/reg-index-BeZpjWtM.js
- New JS SHA256: 6f42ef801a747c6d79fee1f6e346776fa528343b3a32934fb0552f9021f4c0ba

## Save button at page bottom

Moved the audio/save footer into the editor's scrollable content and removed visual-viewport keyboard tracking. On mobile, the save button is now reached by scrolling to the bottom instead of remaining fixed above the software keyboard.

- Previous index: backup/index-before-footer-move.html
- New index SHA256: 08e3e6c6940c268691dd8f5a2c0004705d2ca513692dfa22f3c02c726c1ceaf0
- New CSS: assets/reg-index-Bigl6FYQ.css
- New JS: assets/reg-index-BHiEvK_H.js
