# <img src="docs/img/Helium-logo-512x512x32.png" alt="Alfred Helium Window Workflow" align="center" width="45"/> Helium Control | Alfred Workflow

Open Helium windows from anywhere, jump into private browsing, browse your history and bookmarks, and move through tabs instantly, right from Alfred.

## Download

- Download it directly [from GitHub here](TODO).

## Usage

### New window (hw)

<!-- Screenshot: img/hw.png -->
<img src="img/hw.png" alt="Alfred new Helium window" width="570"/>

Opens a new Helium window in the current space.

- **Keyword:** `hw`
  - `⌘` `↩` Open a new private window

#### Examples:

| Command         | Description                                                                 |
|-----------------|-----------------------------------------------------------------------------|
| `hw`            | Opens a new Helium window in the current space.                            |
| `hw x3`         | Opens 3 new Helium windows in the current space.                           |
| `hw URL`        | Opens a new Helium window with the specified URL.                          |

### Copy current tab URL (hwc)

<!-- Screenshot: img/hwc.png -->
<img src="img/hwc.png" alt="Alfred Helium copy URL" width="570"/>

Copies the URL of the currently focused Helium tab directly to your clipboard, allowing for quick sharing or referencing. Helium needs to be the frontmost app; if it is closed or in the background, you get a notification explaining why nothing was copied.

- **Keyword:** `hwc`
  - `⇧` `⌘` `↩` Copy the URL using Markdown format.

### List Helium tabs (het)

<!-- Screenshot: img/het.png -->
<img src="img/het.png" alt="Alfred Helium tabs" width="570"/>

Browse all open Helium tabs across every window and search by title or URL to instantly bring the one you need into focus.

- **Keyword:** `het`
  - `↩` Switch to the selected tab in Helium
  - `⇧` `⌘` `↩` Copy the URL using Markdown format.
  - `⌘` `↩` Copy the URL of the tab
  - `⌥` `↩` Modify the URL
  - `⌃` `↩` Close the tab
  - `⌃` `⇧` `↩` Close all tabs with the same URL

Closing is careful by design: the selected tab is checked against its URL before it is closed, and if the list went stale and several tabs share that URL, nothing is closed by guesswork.

### List Helium history (his)

<!-- Screenshot: img/his.png -->
<img src="img/his.png" alt="Alfred Helium history" width="570"/>

Browse your recent Helium browsing history and search by title or URL. Each entry shows the date of its last visit.

- **Keyword:** `his`
  - `↩` Open the selected history item in Helium
  - `⇧` `⌘` `↩` Copy the URL using Markdown format.
  - `⌘` `↩` Copy the URL to the clipboard
  - `⌥` `↩` Modify the URL

### List Helium bookmarks (bm)

<!-- Screenshot: img/bm.png -->
<img src="img/bm.png" alt="Alfred Helium bookmarks" width="570"/>

Browse your Helium bookmarks and search by title, URL or folder name. The folder each bookmark lives in is shown next to its URL, and it works even when Helium is closed.

- **Keyword:** `bm`
  - `↩` Open the selected bookmark in Helium
  - `⇧` `⌘` `↩` Copy the URL using Markdown format.
  - `⌘` `↩` Copy the URL to the clipboard
  - `⌥` `↩` Modify the URL

Bookmarks inside a folder named `Exclude-Alfred` are never listed.

## Customization

Keywords, hotkeys, and the number of history entries listed can be customized. All configuration is handled directly in Alfred.

History and bookmarks are read from Helium's `Default` profile. To read another Chromium profile, set the `profile` workflow variable to its folder name (for example `Profile 1`).

## Acknowledgments

- This workflow is inspired in [Caio Gondim's one](https://github.com/caiogondim/alfred-chrome-window-workflow?tab=readme-ov-file)
- It is the Helium counterpart of [Safari Control](https://alfred.app/workflows/vanstrouble/safari-control/).
