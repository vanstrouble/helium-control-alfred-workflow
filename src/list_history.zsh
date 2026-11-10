#!/bin/zsh --no-rcs

# Alfred Script Filter: lists the browsing history of Helium Browser (Chromium).
#
# Chromium keeps history in <user-data-dir>/<profile>/History (SQLite). The
# `urls` table already holds one row per unique URL with its last visit, so no
# join with `visits` or DISTINCT is needed. sqlite3 builds the Alfred JSON
# itself, so there is no jq dependency. Filtering is delegated to Alfred
# ("Alfred filters results"): `match` carries title + URL.
#
# Optional workflow variables:
#   profile   -> Chromium profile directory (default: "Default")
#   max_items -> number of most recent URLs to list (default: 1000)
#
# Items: title = page title (URL if empty), subtitle = "[YYYY-MM-DD] URL", arg = URL.

readonly profile="${profile:-Default}"
readonly profile_dir="${HOME}/Library/Application Support/net.imput.helium/${profile}"

max_items="${max_items:-1000}"
[[ "${max_items}" == <-> ]] && (( max_items > 0 )) || max_items=1000

# Prints a single non-actionable item, escaping the characters JSON needs.
message() {
	local title="${1//\\/\\\\}" subtitle="${2//\\/\\\\}"
	title="${title//\"/\\\"}"
	subtitle="${subtitle//\"/\\\"}"
	subtitle="${subtitle//$'\n'/ }"
	print -r -- "{\"items\":[{\"title\":\"${title}\",\"subtitle\":\"${subtitle}\",\"valid\":false}]}"
}

if [[ ! -f "${profile_dir}/History" ]]; then
	message "Helium history not found" "${profile_dir}/History"
	exit 0
fi

# Chromium keeps History locked while the browser runs, so query a copy.
# `cp -c` clones the file on APFS (instant, no real I/O); plain cp is the fallback.
tmp=$(mktemp -d "${TMPDIR:-/tmp}/helium-history.XXXXXX") || exit 1
trap 'rm -rf "${tmp}"' EXIT

for f in History History-wal History-journal; do
	[[ -e "${profile_dir}/${f}" ]] || continue
	cp -c "${profile_dir}/${f}" "${tmp}/${f}" 2>/dev/null || cp "${profile_dir}/${f}" "${tmp}/${f}"
done

# Chromium timestamps: microseconds since 1601-01-01 (11644473600 s before the Unix epoch).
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

if ! result=$(/usr/bin/sqlite3 "${tmp}/History" "${sql}" 2>&1); then
	message "Error reading Helium history" "${result}"
	exit 0
fi

print -r -- "${result}"
