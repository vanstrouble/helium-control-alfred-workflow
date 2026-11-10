#!/usr/bin/env osascript -l JavaScript

/**
 * Focuses a Helium tab selected from the Script Filter (list_helium_tabs.js).
 *
 * Input (Alfred Run Script, "with input as argv"):
 *   argv[0]            -> tab URL (the item's `arg`)
 *   $window_id         -> Chromium window id   (workflow variable)
 *   $tab_index         -> 1-based tab position (workflow variable)
 *
 * The (window_id, tab_index) pair is tried first because it is exact.
 * If the tab moved or closed since the list was built (the list is cached
 * for 5 seconds), it falls back to the first tab with the same URL.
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
 * Selects the tab, un-minimizes and raises its window, and brings Helium forward.
 * Raising is best effort: the tab switch is what matters.
 * @param {object} helium - Helium Application object.
 * @param {number} windowPos - 0-based position in `helium.windows`.
 * @param {number} tabIndex - 1-based tab position.
 */
function focus(helium, windowPos, tabIndex) {
	const win = helium.windows[windowPos];

	win.activeTabIndex = tabIndex;

	try {
		win.minimized = false;
	} catch (e) {
		/* Ignore */
	}

	try {
		win.index = 1;
	} catch (e) {
		/* Ignore */
	}

	helium.activate();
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

		// 1) Exact hit: the window and position the list reported.
		const hintWindow = windowIds.indexOf(env("window_id"));
		const hintTab = parseInt(env("tab_index"), 10);

		if (hintWindow !== -1 && urls[hintWindow]?.[hintTab - 1] === targetUrl) {
			focus(helium, hintWindow, hintTab);
			return "Tab focused successfully";
		}

		// 2) Fallback: the first tab with that URL, in any window.
		for (let w = 0; w < urls.length; w++) {
			const t = urls[w].indexOf(targetUrl);
			if (t !== -1) {
				focus(helium, w, t + 1);
				return "Tab focused successfully";
			}
		}

		return "URL not found in open tabs";
	} catch (e) {
		return `Error: ${e.message}`;
	}
}
