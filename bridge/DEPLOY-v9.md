# Selah Bridge v9 — deployed 2026-09-05

Production remains on REG.RU at `/var/www/u3622525/data/www/selahworship.ru`.
Only the front-end entry, new hashed assets, existing focus helper, the Bridge fallback endpoint, and new app archive were published. No database, storage, DNS, or service restart changes.

- JS: `assets/reg-index-a1kHuewc.js`
- CSS: `assets/reg-index-DPcs_Qdu.css`
- Download: `https://selahworship.ru/downloads/Selah-Bridge-v9.zip`
- Private release staging and backups: `/var/www/u3622525/data/selah-v9-stage.CLTrdN`
- Old entry/API/focus helper: `backup/` in that staging directory. Old hashed assets and app downloads retained.
- Release ZIP SHA-256: `64d0568cfae2dae1a93c87ee33bacd0afd77283384e25aaded4b4eb0a4d6f5d9`

Verification: five Node mapping/permissions tests passed; native protocol tests passed without sending actual keys; universal arm64/x86_64 app built, ad-hoc signature and ZIP validated; production PHP lint passed. Downloaded live HTML, CSS, JS, focus helper and app archive matched staged copies byte-for-byte. Unauthenticated fallback POST returned 401. Temporary single-archive uploader removed itself and absence was verified. Browser file chooser automation failed; no unapproved account or permission changes were made.

Manual acceptance remaining: replace the old app, assign Live scene launch keys 1–9 and P stop, then verify real phone-to-Live behavior. HTTP broadcast success is not a confirmation that Live launched a scene. Transport still uses the existing public Supabase Realtime channel; client/native sender checks are not cryptographic authentication.

Behavior: set-list positions (not library order) map to 1–9; actual first song opens immediately; first Play sends 1, then changes to Pause (P). Other songs have Pause only. Next, previous, selection, and horizontal swipes send the target number when enabled. Checkbox off sends nothing. Positions >9 only navigate locally. Native ignores legacy next events, stale messages and duplicate UUIDs.
