/**
 * Alfred Script Filter (JXA): lists the tabs open in Helium Browser.
 *
 * Language: /usr/bin/osascript -l JavaScript (with input as argv, no argument needed).
 * Searching and filtering are delegated to Alfred ("Alfred filters results"):
 * each item carries a `match` field with title + URL so both are searchable.
 *
 * Item layout: title = tab title, subtitle = URL, arg = URL.
 * `window_id` and `tab_index` are exposed as workflow variables so a later
 * step can focus or close a specific tab without re-querying.
 */

const BUNDLE_ID = "net.imput.helium";

/**
 * Builds a non-actionable single-item response.
 * @param {string} title
 * @param {string} subtitle
 * @returns {{items: object[]}}
 */
function message(title, subtitle) {
	return { items: [{ title, subtitle, valid: false }] };
}

/**
 * Reads every tab of every Helium window and maps it to an Alfred item.
 * @returns {{cache?: object, items: object[]}}
 */
function listTabs() {
	const helium = Application(BUNDLE_ID);

	// Checking first avoids launching Helium just by sending it an Apple event.
	if (!helium.running()) {
		return message("Helium is not running", "Open Helium to list its tabs");
	}

	// Specifier-level collection reads: one Apple event per property
	// (nested arrays indexed [window][tab]) instead of one per tab.
	const windowIds = helium.windows.id();
	const titles = helium.windows.tabs.title();
	const urls = helium.windows.tabs.url();

	const items = [];

	urls.forEach((windowUrls, w) => {
		windowUrls.forEach((url, t) => {
			if (!url) return;

			const title = titles[w]?.[t] || "Untitled";

			items.push({
				title: title,
				subtitle: url,
				autocomplete: title,
				match: `${title} ${url}`,
				arg: url,
				quicklookurl: url,
				variables: {
					window_id: String(windowIds[w]),
					tab_index: String(t + 1),
				},
			});
		});
	});

	if (items.length === 0) {
		return message("No tabs found", "No open tabs in Helium");
	}

	return { cache: { seconds: 5, loosereload: true }, items };
}

function run() {
	try {
		return JSON.stringify(listTabs());
	} catch (e) {
		return JSON.stringify(message("Error getting Helium tabs", e.message));
	}
}
