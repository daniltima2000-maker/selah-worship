# Play/Pause and modal scrolling fix — 2026-09-05

Published the current frontend with two focused fixes:

- First-song Play switches optimistically to Pause after an accepted command attempt and rolls back on send failure.
- Pull-to-refresh ignores modal touches; modal scrolling is contained and the background body is locked while an editor is open.

Backend, stored data, Bridge app, playback protocol, and design are unchanged.

- Backup: `/var/www/u3622525/data/selah-fix-stage.39C4Hi/backup/index.html`
- Private release: `/var/www/u3622525/data/selah-play-modal-fix-20260905.zip`
- Release SHA256: `255820f34b6e04fc91cd0ea6b86a8fc020f90a23de00361d45bb99c4e2de45b0`
- Assets: `reg-index-QoftqOkx.css`, `reg-index-BMadedWc.js`

Production build passed. Six playback mapping/state tests passed. Live HTTPS index/CSS/JS hashes match the validated build. The one-use uploader self-deleted.
