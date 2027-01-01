# Deployment: remove team chat

Date: 2026-09-07

Production: https://selahworship.ru/

## Change

- Removed the team-chat navigation item and chat view.
- Stopped loading and sending chat messages from the client.
- Preserved the existing `chat_messages` table and stored history as a backup.
- Updated the bottom navigation to four evenly sized sections.

## Validation

- Service playback tests: 6 passed.
- Vite production build completed successfully.
- Published HTML, CSS, and JavaScript checksums match the local build.
- Production bundle contains no `Чат команды`, `sendChat`, or `chat_messages` references.

## Production files

- `index.html`: `0c798d36bbf195b94d140220d44e46267f56847330cac2a396e90be2f722756a`
- `assets/reg-index-DusNCnv0.css`: `7b5cbc400b746854b380936228ac8ea3c94d3da1e8b47dbc3a0be4c25ec9e814`
- `assets/reg-index-CBkt9Aow.js`: `fa1ef2502aa902a3d6b4281c6740b94bd0c041b379c7315d22b370d33aa8cf33`

## Rollback

- Server backup directory: `/var/www/u3622525/data/selah-no-chat-stage.EMc3ES/backup`
- Release archive: `/var/www/u3622525/data/selah-no-chat-release-20260907.zip`
