#!/bin/zsh --no-rcs

# Alfred Script Filter: lists the bookmarks of Helium Browser (Chromium).
#
# Helium keeps bookmarks as plain JSON in <user-data-dir>/<profile>/Bookmarks,
# so there is no database or app to query: jq reads the file directly. This
# also works while Helium is closed. Filtering is delegated to Alfred
# ("Alfred filters results"); `match` carries title + URL + folder names.
#
# Optional workflow variable:
#   profile -> Chromium profile directory (default: "Default")
#
# Items: title = bookmark name, subtitle = "[Folder / Subfolder] URL", arg = URL.
# Bookmarks inside a folder named "Exclude-Alfred" are skipped.

export PATH="/usr/bin:/opt/homebrew/bin:/usr/local/bin:${PATH}"

readonly profile="${profile:-Default}"
readonly bookmarks_file="${HOME}/Library/Application Support/net.imput.helium/${profile}/Bookmarks"

if ! command -v jq >/dev/null 2>&1; then
	print -r '{"items":[{"title":"jq not found","subtitle":"Install it with: brew install jq","valid":false}]}'
	exit 0
fi

if [[ ! -f "${bookmarks_file}" ]]; then
	jq -nc --arg path "${bookmarks_file}" \
		'{items:[{title:"Helium bookmarks file not found",subtitle:$path,valid:false}]}'
	exit 0
fi

jq -c '
# Depth-first walk that yields one object per bookmark, remembering the
# chain of folder names above it (root folders such as "Bookmarks bar" excluded).
def bookmarks($path):
	if .type == "url" then
		{guid, name, url, path: $path}
	elif .type == "folder" and .name != "Exclude-Alfred" then
		.name as $folder | (.children[]? | bookmarks($path + [$folder]))
	else
		empty
	end;

[
	.roots[] | objects | .children[]? | bookmarks([])
	| select((.url // "") != "" and (.url | startswith("javascript:") | not))
] as $marks

| if ($marks | length) == 0 then
	{items: [{title: "No bookmarks found", subtitle: "Helium has no bookmarks in this profile", valid: false}]}
  else
	{
		cache: {seconds: 10, loosereload: true},
		items: [
			$marks[] | . as $b
			| (if .name == "" then .url else .name end) as $title
			| ((.path | join(" / ")) as $folders
				| if $folders == "" then "" else "[\($folders)] " end) as $prefix
			| {
				uid: .guid,
				title: $title,
				subtitle: "\($prefix)\(.url)",
				autocomplete: $title,
				match: ([$title, (if .name == "" then "" else .url end), (.path | join(" "))] | map(select(. != "")) | join(" ")),
				arg: .url,
				quicklookurl: .url,
				text: {largetype: .url}
			}
		]
	}
  end
' "${bookmarks_file}"
