#!/bin/zsh --no-rcs

# Opens a new Helium Browser private (incognito) window with an optional URL.
# Intended for an Alfred "Run Script" action (Language /bin/zsh, "with input as argv").
#
# Usage:
# ./new_private_helium_window.zsh [url]
#
# Examples:
# ./new_private_helium_window.zsh                  -> Opens 1 new private window.
# ./new_private_helium_window.zsh example.com      -> Opens 1 new private window with URL.
# ./new_private_helium_window.zsh localhost:3000   -> Opens http://localhost:3000 in a private window.

readonly BUNDLE_ID="net.imput.helium"

# --- Argument parsing ---
# Reject multi-word input, require a dot (or localhost) for it to count as a URL.

url=""
arg="$*"

if [[ -n "$arg" && "$arg" != *[[:space:]]* && ( "$arg" == *.* || "$arg" == localhost* ) ]]; then
	if [[ "$arg" =~ '^[A-Za-z][A-Za-z0-9+.-]*://' ]]; then
		url="$arg"
	elif [[ "$arg" == localhost* ]]; then
		url="http://$arg"
	else
		url="https://$arg"
	fi
fi

args=(--incognito --new-window)
[[ -n "$url" ]] && args+=("$url")

# --- Helium automation ---
# `open -n` spawns a launcher whose command line Chromium's process singleton
# forwards to the running instance (or becomes the main instance if Helium is
# closed), so one command covers both cases and needs no Accessibility
# permission or key simulation.

open -n -b "$BUNDLE_ID" --args "${args[@]}" || {
	print -u2 "Could not open a Helium private window."
	exit 1
}
