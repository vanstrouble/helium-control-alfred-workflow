<div align="center">
	<img src="docs/images/icon.png"
		title="Helium Control" alt="Helium Browser Control Alfred Workflow"
        width="120"/>
	<h1>Helium Control</h1>
	<p>Open windows, switch tabs, browse history, search bookmarks.</p>
</div>

> [Helium](https://helium.computer/) must be installed.

## Download

<a href='https://ko-fi.com/vanstrouble' target='_blank'><img height='36' align='right' style='border:0px;height:36px;' src='https://storage.ko-fi.com/cdn/kofi1.png?v=3' border='0' alt='Buy Me a Coffee at ko-fi.com' /></a>
- Download it directly [from GitHub here](https://github.com/vanstrouble/helium-control-alfred-workflow/releases/latest).

## Usage

### New window

<img src="docs/images/hw.png" alt="Open a new Helium window" width="570"/>

Open a new Helium Browser window in the current macOS space.

- **Keyword:** `hw`
  - `⌘` `↩` Open a new private window

### Copy tab URL

<img src="docs/images/hwc.png" alt="Copy the active Helium tab URL" width="570"/>

Copy the URL of the active tab to the clipboard.

- **Keyword:** `hwc`
  - `⌘` `↩` Copy the URL using Markdown format

### List open tabs

<img src="docs/images/het.png" alt="List Helium tabs" width="570"/>

Browse and switch between open tabs.

- **Keyword:** `het`

| Key | Action |
|---|---|
| `↩` | Switch to the tab |
| `⌥` `↩` | Edit the URL |
| `⌃` `↩` | Close the tab |
| `⌃` `⇧` `↩` | Close all tabs with the same URL |

### Bookmarks

<img src="docs/images/bm.png" alt="Search Helium bookmarks" width="570"/>

Search and open your bookmarks.

- **Keyword:** `bm`

### History

<img src="docs/images/his.png" alt="Search Helium history" width="570"/>

Search and open recently visited pages.

- **Keyword:** `his`

| Key | Action |
|---|---|
| `↩` | Open page |
| `⌥` `↩` | Edit URL |

## Configuration

- **Keywords:** Every command keyword can be changed directly in Alfred.
- **History items:** Set the `max_items` workflow variable to control the number of history entries. Values are applied in 100-entry steps: for example, `10` returns 1,000 entries and `20` returns 2,000.

## Implementation notes

This repository contains the script elements used by the Alfred workflow; the Alfred workflow configuration is distributed as part of the release.

- Helium is identified consistently through the bundle ID `net.imput.helium`.
- Tab operations use JavaScript for Automation (JXA). Listing scripts read collections in bulk to reduce Apple Events and include Alfred `match` fields for title-and-URL filtering.
- Bookmark data is read from `<profile>/Bookmarks` as JSON using `jq`. The workflow excludes `javascript:` URLs and supports searching by bookmark title, URL, and folder path.
- History data is read directly from Chromium's SQLite `History` database at `~/Library/Application Support/net.imput.helium/<profile>/History`. Queries prefer a read-only connection, then fall back to a temporary copy if the database is locked.
- Window scripts use `/usr/bin/open` with Helium's bundle ID and Chromium launch arguments. They do not use Accessibility or key simulation.
- Cached Script Filter results use Alfred's loose reload mode to show existing results while refreshing data in the background.

## Credits

Created by **Pedro Vázquez** ([vanstrouble](https://github.com/vanstrouble)), inspired by [Safari Control](https://github.com/vanstrouble/safari-control-alfred-workflow).

Built for [Helium](https://github.com/imputnet/helium). Thanks to the Helium team and contributors for the browser.
