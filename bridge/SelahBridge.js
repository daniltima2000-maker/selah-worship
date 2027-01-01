const app = Application.currentApplication();
app.includeStandardAdditions = true;
const systemEvents = Application('System Events');
const commandURL = 'https://selahworship.ru/ableton-api.php';
let lastCommand = '0';

function fetchCommand() {
  const text = app.doShellScript("/usr/bin/curl -fsS --max-time 5 -H 'Cache-Control: no-cache' " + JSON.stringify(commandURL));
  const match = text.match(/"command"\s*:\s*(\d+)/);
  return match ? match[1] : '0';
}

function run() {
  try { lastCommand = fetchCommand(); } catch (_) {}
}

function idle() {
  try {
    const current = fetchCommand();
    if (current !== '0' && current !== lastCommand) {
      lastCommand = current;
      let live = systemEvents.processes.whose({name: 'Live'})();
      if (!live.length) live = systemEvents.processes.whose({name: {_contains: 'Ableton Live'}})();
      if (live.length) {
        live[0].frontmost = true;
        delay(0.12);
        // A regular letter is mapped more reliably in Ableton than a
        // synthetic F13 event on recent macOS versions.
        systemEvents.keystroke('n');
      }
    }
  } catch (_) {}
  return 0.7;
}
