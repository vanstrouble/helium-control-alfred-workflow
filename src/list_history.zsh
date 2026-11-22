#!/bin/zsh --no-rcs

# Alfred Script Filter: lists the browsing history of Helium Browser (Chromium).
#
# Chromium keeps history in <user-data-dir>/<profile>/History (SQLite). The
# `urls` table already holds one row per unique URL with its last visit, so no
# join with `visits` or DISTINCT is needed. sqlite3 builds the Alfred JSON
# itself, so there is no jq dependency. Filtering is delegated to Alfred
# ("Alfred filters results"): `match` carries title + URL.
#
# Reading strategy (least I/O first):
#   1. Read History in place, read-only. No copy, no temp files, nothing written.
#   2. Only if that fails (e.g. the browser holds an exclusive lock), query a
#      temporary snapshot instead. This path is a fallback, not the normal case.
#
# Optional workflow variables:
#   profile   -> Chromium profile directory (default: "Default")
#   max_items -> hundreds of most recent URLs to list (default: 1000)
#
# Items: title = page title (URL if empty), subtitle = "[YYYY-MM-DD] URL", arg = URL.

readonly profile="${profile:-Default}"
readonly profile_dir="${HOME}/Library/Application Support/net.imput.helium/${profile}"
readonly history_db="${profile_dir}/History"

if [[ "${max_items}" == <-> ]] && (( max_items > 0 )); then
	(( max_items *= 100 ))
else
	max_items=1000
fi

# Prints a single non-actionable item, escaping the characters JSON needs.
message() {
	local title="${1//\\/\\\\}" subtitle="${2//\\/\\\\}"
	title="${title//\"/\\\"}"
	subtitle="${subtitle//\"/\\\"}"
	subtitle="${subtitle//$'\n'/ }"
	print -r -- "{\"items\":[{\"title\":\"${title}\",\"subtitle\":\"${subtitle}\",\"valid\":false}]}"
}

if [[ ! -f "${history_db}" ]]; then
	message "Helium history not found" "${history_db}"
	exit 0
fi

# Chromium timestamps: microseconds since 1601-01-01 (11644473600 s before the Unix epoch).
# The 5 s cache with loosereload lets Alfred show the last result instantly
# and refresh in the background, so the query rarely runs.
readonly sql="SELECT CASE WHEN COUNT(*) = 0 THEN
	JSON_OBJECT('items', JSON_ARRAY(JSON_OBJECT(
		'title', 'No history found',
		'subtitle', 'Helium has no history in this profile',
		'valid', JSON('false')
	)))
ELSE
	JSON_OBJECT(
		'cache', JSON_OBJECT('seconds', 5, 'loosereload', JSON('true')),
		'items', JSON_GROUP_ARRAY(JSON_OBJECT(
			'title', title,
			'subtitle', '[' || day || '] ' || url,
			'autocomplete', title,
			'match', CASE WHEN title = url THEN url ELSE title || ' ' || url END,
			'arg', url,
			'quicklookurl', url
		))
	)
END
FROM (
	SELECT
		url,
		IIF(title IS NULL OR title = '', url, title) AS title,
		STRFTIME('%Y-%m-%d', last_visit_time / 1000000 - 11644473600, 'unixepoch', 'localtime') AS day
	FROM urls
	WHERE hidden = 0
		AND (url LIKE 'http://%' OR url LIKE 'https://%' OR url LIKE 'file://%')
	ORDER BY last_visit_time DESC
	LIMIT ${max_items}
)"

# 1) In-place, read-only read. The short timeout makes a locked database fail fast.
if result=$(/usr/bin/sqlite3 -readonly -batch -list -noheader -cmd ".timeout 300" "${history_db}" "${sql}" 2>&1); then
	print -r -- "${result}"
	exit 0
fi

# 2) Fallback: query a snapshot. `cp -c` clones on APFS (copy-on-write, no data
# blocks duplicated); plain cp is the last resort. Removed on exit.
tmp=$(mktemp -d "${TMPDIR:-/tmp}/helium-history.XXXXXX") || exit 1
trap 'rm -rf "${tmp}"' EXIT

for f in History History-wal History-journal; do
	[[ -e "${profile_dir}/${f}" ]] || continue
	cp -c "${profile_dir}/${f}" "${tmp}/${f}" 2>/dev/null || cp "${profile_dir}/${f}" "${tmp}/${f}"
done

if ! result=$(/usr/bin/sqlite3 -batch -list -noheader "${tmp}/History" "${sql}" 2>&1); then
	message "Error reading Helium history" "${result}"
	exit 0
fi

print -r -- "${result}"
