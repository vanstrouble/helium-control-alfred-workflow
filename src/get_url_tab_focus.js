#!/usr/bin/env osascript -l JavaScript

/**
 * Returns the URL of the active tab of the front Helium window to the next
 * Alfred object, only if Helium is the frontmost app.
 *
 * Alfred setup: Run Script, language /usr/bin/osascript -l JavaScript.
 * No input is needed. The output is Alfred's JSON format:
 *   success -> arg = URL,      variables.status = "ok"
 *   failure -> arg = "",       variables.status = "error", variables.message = reason
 *
 * Suggested wiring: Run Script -> Conditional ({var:status} is equal to ok)
 *   then -> your action (the URL arrives as {query})
 *   else -> Post Notification with {var:message}
 *
 * The frontmost check uses NSWorkspace (no Apple event, no System Events
 * permission), and the URL is read with a single Apple event.
 */

ObjC.import("AppKit");

const BUNDLE_ID = "net.imput.helium";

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
		const url = helium.windows[0].activeTab.url();

		if (!url) {
			return respond("error", "", "The active tab has no URL");
		}

		return respond("ok", url, "");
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
