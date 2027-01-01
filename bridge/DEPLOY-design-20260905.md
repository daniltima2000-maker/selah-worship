# Quiet glass design release — 2026-09-05

Published only index.html and two new hashed frontend assets to the existing REG.RU site.
Backend, user data, Bridge binary, and playback protocol unchanged.

- Backup: `/var/www/u3622525/data/selah-design-stage.VnUGqL/backup/index.html`
- Site root: `/var/www/u3622525/data/www/selahworship.ru`
- Assets: `reg-index-CpjpEi3m.css`, `reg-index-i_1APlxK.js`
- Private release: `/var/www/u3622525/data/selah-design-release-20260905.zip`
- Release SHA256: `76da9ecd36984c054fe18dc10fce9a79ea4b7e06b07293044d1fc970183970cf`

Vite build passed; five service playback mapping tests passed. Live HTTPS index/CSS/JS hashes match local build byte for byte. No visual browser/mobile QA performed. Temporary hash-pinned uploader self-deleted; absence verified. Old assets retained.

Rollback: restore the backup index through a temporary file and atomic rename into site root. Old index references retained assets.
