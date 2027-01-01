# Selah Worship

**Plan a service, rehearse in your own key, and follow the setlist on stage.**

Selah Worship is a mobile-first web app for worship teams. A leader puts songs in order and shares rehearsal notes. Each musician can transpose the same chart, mark a capo position, and open a compact view for the performance. Teams using Ableton Live can also control backing tracks from a phone through Selah Bridge for macOS.

[Русское руководство](docs/README.ru.md) · [Releases](https://github.com/daniltima2000-maker/selah-worship/releases) · [Report an issue](https://github.com/daniltima2000-maker/selah-worship/issues) · [MIT license](LICENSE)

| Plan the set | Rehearse a song | Play live |
| :---: | :---: | :---: |
| <img src="docs/screenshots/setlist.png" width="270" alt="Five songs in order with a rehearsal message and a start button"> | <img src="docs/screenshots/song.png" width="270" alt="Chord chart in D with key, capo, zoom and auto-scroll controls"> | <img src="docs/screenshots/live.png" width="270" alt="Compact performance view with large chords and playback controls"> |

The interface is in Russian. Screenshots show the app running locally with sample songs.

## From rehearsal to the stage

- **Prepare charts.** Paste a chord sheet using English or Russian section names. Keep line breaks, slash chords and repeat counts such as `(4)`.
- **Personalize a song.** Change the displayed key or capo setting. A separate reminder such as `CAPO +2` records where to place the capo without changing the chords.
- **Follow the set.** Adjust chart size from 30% to 160%, start auto-scroll, or hide the top controls to give the music more space.
- **Cue backing tracks.** With playback linking enabled, supported setlist positions map to Live keys `1`–`9`. Stop maps to `P`. Turn linking off to navigate silently.

## Run locally

The web client uses React, TypeScript and Vite. The hosted version uses PHP endpoints and Supabase. Development has been tested with Node.js 24 and pnpm 11.

```sh
git clone https://github.com/daniltima2000-maker/selah-worship.git
cd selah-worship
pnpm install --frozen-lockfile
pnpm exec vite --config reg-vite.config.ts --host 127.0.0.1
```

Open `/reg-index.html` at the address Vite prints. This starts the frontend. Sign-in requires a configured backend. Vite does not execute PHP.

### Use your own backend

This release is configured for one team. Before deploying a fork, review the team-specific settings below.

1. Create a Supabase project. Review [the schema and access policies](supabase-schema.sql) and [migrations](supabase/migrations) for your own members before applying them. Create their accounts in Supabase Auth.
2. Update the account list in [reg-main.tsx](reg-main.tsx), project and member settings in [reg-supabase.ts](reg-supabase.ts), and permissions in [event-permissions.ts](app/event-permissions.ts) and [service-playback.ts](app/service-playback.ts). Keep database policies aligned with those choices.
3. Copy [the storage configuration example](selah-storage-config.example.php) outside the web root and set your own values. Adjust the configuration paths in the PHP files. Serve `supabase-proxy.php` and `audio-api.php` on the same origin as the client. Keep storage credentials and privileged keys out of Git and browser code.
4. For a production build, run `pnpm exec vite build --config reg-vite.config.ts`. Publish the assets from `reg-dist/` before replacing the site's `index.html` with `reg-dist/reg-index.html`. Preserve the separate `/soundtrainer/` deployment if present.

The repository does not include team data, audio storage or the separate SoundTrainer source project.

## Selah Bridge for macOS

Bridge is optional. It listens for playback commands over Supabase Realtime and sends mapped keystrokes to Ableton Live. The included binaries target the original team's setup. For an independent deployment, configure your own project, channel and authorized senders in the client and [Bridge source](bridge/SelahBridge.m). Review channel permissions before connecting a live set.

Build on macOS with Apple developer tools. The app targets macOS 13 or later on Intel and Apple silicon.

```sh
sh bridge/build-v9.sh
sh bridge/build-installer.sh
```

The build scripts write to `public/downloads/`. Keep the v8 archive in place because the build extracts its app icon. See the [Russian setup guide](bridge/INSTALL-v9.txt) for Live mappings and macOS Accessibility permissions.

## Tests and contributions

```sh
node --experimental-strip-types --test app/*.test.mjs
```

The tests cover chord parsing, transposition, song matching and playback commands. For a chart bug, include a short example, the selected key and capo, and the expected result. For mobile layout issues, include the browser and screen size. Remove personal notes and credentials from screenshots.

## License

The project's original source code is available under the [MIT License](LICENSE). Third-party assets, song lyrics, recordings and dependencies retain their respective rights and licenses.
