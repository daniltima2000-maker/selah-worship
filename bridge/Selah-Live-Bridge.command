#!/bin/zsh

set -u

COMMAND_URL="https://selahworship.ru/ableton-api.php"
last_command="0"

clear
echo "SELΛH LIVE BRIDGE"
echo "================="
echo "Оставьте это окно открытым во время служения."
echo "Ожидаю команды с телефона…"
echo

read_command() {
  /usr/bin/curl -fsS --max-time 5 -H 'Cache-Control: no-cache' "$COMMAND_URL" 2>/dev/null \
    | /usr/bin/sed -nE 's/.*"command"[[:space:]]*:[[:space:]]*([0-9]+).*/\1/p'
}

send_next() {
  /usr/bin/osascript -l AppleScript <<'APPLESCRIPT'
tell application "System Events"
  set liveProcesses to every process whose name is "Live"
  if (count of liveProcesses) is 0 then set liveProcesses to every process whose name contains "Ableton Live"
  if (count of liveProcesses) is 0 then error "Ableton Live не запущен"
  set frontmost of item 1 of liveProcesses to true
  delay 0.15
  keystroke "n"
end tell
APPLESCRIPT
}

initial="$(read_command)"
if [[ -n "$initial" ]]; then
  last_command="$initial"
  echo "✓ Сервер подключён. Последняя команда: $last_command"
else
  echo "⚠ Не удалось подключиться к серверу. Продолжаю попытки…"
fi

while true; do
  current="$(read_command)"
  if [[ -n "$current" && "$current" != "0" && "$current" != "$last_command" ]]; then
    last_command="$current"
    echo "→ Получена команда: $current"
    if send_next; then
      echo "✓ Ableton: отправлена клавиша N"
    else
      echo "✗ Не удалось управлять Ableton. Разрешите Terminal в Универсальном доступе."
    fi
  fi
  /bin/sleep 0.7
done
