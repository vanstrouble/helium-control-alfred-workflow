#!/usr/bin/env osascript -l JavaScript

/**
 * Returns the URL and title of the active tab of the front Helium window to
 * the next Alfred object, only if Helium is the frontmost app.
 *
 * Alfred setup: Run Script, language /usr/bin/osascript -l JavaScript.
 * No input is needed. The output is Alfred's JSON format:
 *   success -> arg = "<url>\t<title>", variables.status = "ok"
 *   failure -> arg = "",               variables.status = "error", variables.message = reason
 *
 * The two values travel in a single argument separated by a TAB, ready for a
 * Split Arg utility set to "Split with: Tab". A tab is the safe delimiter here:
 *   - Comma / Space: titles (and URLs) routinely contain them.
 *   - Tab / New Line: a URL never contains a raw one (it is percent-encoded),
 *     and the script strips them from the title, so the split is always 2 parts.
 * The URL goes first and the title second; the title falls back to the URL when
 * the page has none, so neither part is ever empty (this also keeps the split
 * stable if "remove empty items" is enabled).
 *
 * Suggested wiring:
 *   Run Script -> Conditional ({var:status} is equal to ok)
 *     then -> Split Arg (Tab) -> your actions
 *     else -> Post Notification with {var:message}
 *
 * The frontmost check uses NSWorkspace (no Apple event, no System Events
 * permission); URL and title are read with two Apple events.
 */

ObjC.import("AppKit");

const BUNDLE_ID = "net.imput.helium";
const DELIMITER = "\t";

/**
 * Builds the Alfred JSON response.
 * @param {string} status - "ok" or "error".
 * @param {string} arg - Value passed to the next object.
 * @param {string} message - Human-readable reason (errors only).
 * @returns {string}
 */
function respond(status, arg, message) {
	return JSON.stringify({
		alfredworkflow: { arg, variables: { status, message } },
	});
}

/**
 * Makes a title safe to join with DELIMITER: whitespace runs (tabs and line
 * breaks included) collapse to a single space, and the URL is the fallback.
 * @param {string|null} title
 * @param {string} url
 * @returns {string}
 */
function cleanTitle(title, url) {
	const clean = String(title || "").replace(/\s+/g, " ").trim();
	return clean || url;
}

function run() {
	const helium = Application(BUNDLE_ID);

	// `running()` does not launch the app or send an Apple event.
	if (!helium.running()) {
		return respond("error", "", "Helium is not running");
	}

	let frontmostId = "";
	try {
		frontmostId =
			ObjC.unwrap(
				$.NSWorkspace.sharedWorkspace.frontmostApplication.bundleIdentifier
			) || "";
	} catch (e) {
		/* Ignore: treated as "not frontmost" below. */
	}

	if (frontmostId !== BUNDLE_ID) {
		return respond("error", "", "Helium is not the frontmost app");
	}

	try {
		// windows[0] is the front window; its active tab is the one in focus.
		const tab = helium.windows[0].activeTab;
		const url = tab.url();

		if (!url) {
			return respond("error", "", "The active tab has no URL");
		}

		const title = cleanTitle(tab.title(), url);

		return respond("ok", url + DELIMITER + title, "");
	} catch (e) {
		if (/-1743|not authorized/i.test(e.message)) {
			return respond(
				"error",
				"",
				"Alfred needs Automation permission to control Helium"
			);
		}
		return respond("error", "", "Helium has no open window or active tab");
	}
}
