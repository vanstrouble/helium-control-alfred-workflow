#!/usr/bin/env osascript -l JavaScript

/**
 * Closes a Helium tab selected from the Script Filter (list_helium_tabs.js),
 * either that exact tab or every tab that shares its URL.
 *
 * Input (Alfred Run Script, "with input as argv"):
 *   argv[0]            -> tab URL (the item's `arg`)
 *   $window_id         -> Chromium window id   (workflow variable)
 *   $tab_index         -> 1-based tab position (workflow variable)
 *   $action            -> "close_url" closes all tabs with that URL;
 *                         anything else closes only the selected tab
 *
 * Single-tab mode never guesses: the (window_id, tab_index) pair is verified
 * against the tab's URL first. If the list went stale (it is cached for 5
 * seconds) and the tab moved, it only closes the tab when exactly one tab
 * has that URL; with duplicates it refuses and tells you why.
 *
 * Close-all mode closes in descending window and tab order, so a closed tab
 * (or a window that disappears with its last tab) never shifts a position
 * that has not been processed yet.
 *
 * Costs two Apple events to read (window ids, tab URLs) plus one per tab closed.
 */

ObjC.import("Foundation");

const BUNDLE_ID = "net.imput.helium";

/**
 * Reads an environment variable (Alfred exposes workflow variables this way).
 * @param {string} name
 * @returns {string|null}
 */
function env(name) {
	try {
		const value = ObjC.unwrap(
			$.NSProcessInfo.processInfo.environment.objectForKey(name)
		);
		return value ? String(value) : null;
	} catch (e) {
		return null;
	}
}

/**
 * @param {number} n
 * @returns {string} "1 tab" / "3 tabs"
 */
function tabs(n) {
	return `${n} ${n === 1 ? "tab" : "tabs"}`;
}

/**
 * Lists the [windowPos, tabPos] (0-based) of every tab with the given URL.
 * @param {string[][]} urls - Nested [window][tab] URLs.
 * @param {string} targetUrl
 * @returns {number[][]}
 */
function findMatches(urls, targetUrl) {
	const hits = [];
	urls.forEach((windowUrls, w) => {
		windowUrls.forEach((url, t) => {
			if (url === targetUrl) hits.push([w, t]);
		});
	});
	return hits;
}

/**
 * Closes the selected tab, verifying it is still where the list said it was.
 */
function closeOne(helium, windowIds, urls, targetUrl) {
	const w = windowIds.indexOf(env("window_id"));
	const t = parseInt(env("tab_index"), 10) - 1;

	// 1) Exact hit: same window, same position, same URL.
	if (w !== -1 && urls[w]?.[t] === targetUrl) {
		helium.windows[w].tabs[t].close();
		return "Closed 1 tab";
	}

	// 2) The tab moved or its window changed: act only if it is unambiguous.
	const hits = findMatches(urls, targetUrl);

	if (hits.length === 0) return "Tab not found (already closed?)";

	if (hits.length > 1) {
		return `Not closed: ${hits.length} tabs share this URL and the selected one moved. Refresh the list, or close all tabs with this URL`;
	}

	const [hw, ht] = hits[0];
	helium.windows[hw].tabs[ht].close();
	return "Closed 1 tab (it had moved)";
}

/**
 * Closes every tab with the given URL, highest positions first.
 */
function closeAll(helium, urls, targetUrl) {
	const hits = findMatches(urls, targetUrl).sort(
		(a, b) => b[0] - a[0] || b[1] - a[1]
	);

	if (hits.length === 0) return "URL not found in open tabs";

	let closed = 0;
	for (const [w, t] of hits) {
		try {
			helium.windows[w].tabs[t].close();
			closed++;
		} catch (e) {
			/* Tab vanished in the meantime: nothing left to close. */
		}
	}

	return `Closed ${tabs(closed)} with this URL`;
}

function run(argv) {
	const targetUrl = argv[0];
	if (!targetUrl) return "Error: no URL received";

	try {
		const helium = Application(BUNDLE_ID);
		if (!helium.running()) return "Helium is not running";

		// Same bulk reads as the listing script: one Apple event per property.
		const windowIds = helium.windows.id().map(String);
		const urls = helium.windows.tabs.url();

		if (env("action") === "close_url") {
			return closeAll(helium, urls, targetUrl);
		}

		return closeOne(helium, windowIds, urls, targetUrl);
	} catch (e) {
		if (/-1743|not authorized/i.test(e.message)) {
			return "Error: Alfred needs Automation permission to control Helium";
		}
		return `Error: ${e.message}`;
	}
}
