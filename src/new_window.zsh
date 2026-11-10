#!/bin/zsh

# Opens new Helium Browser windows (default profile only), with URL and
# multi-window support. Intended for an Alfred "Run Script" action.
#
# Usage:
# ./new_helium_window.zsh [x<count>] || [url]
#
# Examples:
# ./new_helium_window.zsh                  -> Opens 1 new window.
# ./new_helium_window.zsh example.com      -> Opens 1 new window with URL.
# ./new_helium_window.zsh localhost:3000   -> Opens 1 new window with http://localhost:3000.
# ./new_helium_window.zsh x3               -> Opens 3 new windows.
#
# Alfred: Language /bin/zsh, "with input as argv".

readonly BUNDLE_ID="net.imput.helium"
readonly PROCESS_NAME="Helium"
readonly MAX_WINDOWS=10

# --- Argument parsing ---

count=1
url=""
arg="$*"

if [[ "$arg" =~ '^x[0-9]{1,3}$' ]]; then
	count=$(( 10#${arg#x} ))
	(( count < 1 )) && count=1
	(( count > MAX_WINDOWS )) && count=$MAX_WINDOWS
elif [[ -n "$arg" && "$arg" != *[[:space:]]* && ( "$arg" == *.* || "$arg" == localhost* ) ]]; then
	if [[ "$arg" =~ '^[A-Za-z][A-Za-z0-9+.-]*://' ]]; then
		url="$arg"
	elif [[ "$arg" == localhost* ]]; then
		url="http://$arg"
	else
		url="https://$arg"
	fi
fi

args=(--new-window)
[[ -n "$url" ]] && args+=("$url")

# --- Helium automation ---

remaining=$count

if ! pgrep -xq "$PROCESS_NAME"; then
	# Cold start: launching the app already creates the first window.
	open -b "$BUNDLE_ID" --args "${args[@]}" || { print -u2 "Could not launch Helium."; exit 1; }
	(( remaining-- ))

	if (( remaining > 0 )); then
		# Wait for the process so the next launches hand off to it
		# instead of racing to become a second instance.
		for _ in {1..20}; do
			pgrep -xq "$PROCESS_NAME" && break
			sleep 0.25
		done
		sleep 1
	fi
fi

# Helium is already running: `open -n` spawns a launcher that Chromium's
# process singleton forwards to the running instance, which opens a new window.
for (( i = 0; i < remaining; i++ )); do
	open -n -b "$BUNDLE_ID" --args "${args[@]}" || { print -u2 "Could not open a new Helium window."; exit 1; }
	(( i < remaining - 1 )) && sleep 0.2
done
