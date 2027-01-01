use scripting additions

property commandURL : "https://selahworship.ru/ableton-api.php"
property lastCommand : "0"

on run
	set lastCommand to my fetchCommand()
end run

on idle
	try
		set currentCommand to my fetchCommand()
		if currentCommand is not "0" and currentCommand is not lastCommand then
			set lastCommand to currentCommand
			my launchNextScene()
		end if
	end try
	return 0.7
end idle

on fetchCommand()
	set endpoint to commandURL as text
	set responseText to do shell script ("/usr/bin/curl -fsS --max-time 5 -H 'Cache-Control: no-cache' " & (quoted form of endpoint))
	set AppleScript's text item delimiters to ":"
	set pieces to text items of responseText
	set AppleScript's text item delimiters to {"}", ","}
	set valueText to text item 1 of item 2 of pieces
	set AppleScript's text item delimiters to ""
	return valueText
end fetchCommand

on launchNextScene()
	tell application "System Events"
		set liveProcesses to every process whose name contains "Ableton Live"
		if (count of liveProcesses) is 0 then error "Ableton Live не запущен"
		set frontmost of item 1 of liveProcesses to true
		delay 0.12
		keystroke "n"
	end tell
end launchNextScene
