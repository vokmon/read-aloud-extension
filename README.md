# <img src="public/icons/on-128.png" width="36" alt=""> Read Aloud with Highlighting

A Chrome extension that reads the current page aloud and highlights each sentence and word as it goes.
It uses your computer's offline voices, so page text never leaves your machine.

![An article being read aloud: the current sentence is yellow, the current word is orange, and the player sits at the bottom](docs/screenshot.png)

## Use

1. Click the icon, or press `Alt+Shift+R` (`Option+Shift+R` on Mac), to open the player.
2. Press **Play**.

| Icon | Meaning |
| :-: | -- |
| <img src="public/icons/off-48.png" width="24" alt="Grey book"> | The player is closed on this tab |
| <img src="public/icons/on-48.png" width="24" alt="Coloured book"> | The player is open on this tab |

### The player

![The player: a progress bar with section marks above the playback controls](docs/player.png)

| Control | What it does |
| -- | -- |
| Progress bar | A map of the page. Gaps mark the headings. Hover to preview, then click or drag to move there |
| Times | Time read so far, and the estimated total |
| ⏮ ⏭ | Start of this section (or the one before), and next section |
| ‹ › | Previous or next sentence |
| Play / Pause / Resume | Resume carries on from the same word |
| Stop, Restart | Ends reading, or starts again from the top |
| Target icon | Click it, then click a sentence to start there. Esc cancels |
| Speed, Voice | Remembered for next time |

### Shortcuts on the page

- **Start from a sentence:** Alt-click it (Option-click on Mac).
- **Read only part of a page:** select the text, then press Play.

### Not supported

PDFs, embedded frames and Chrome's own pages. Menus, buttons, sidebars, footers and code blocks are skipped on purpose.

## Install

You need [Bun](https://bun.sh).

```bash
bun install
bun run build
```

Then open `chrome://extensions`, turn on Developer mode, click **Load unpacked** and choose the `dist` folder.

## Develop

| Command | What it does |
| -- | -- |
| `bun run dev` | Rebuilds `dist` when a file changes |
| `bun run typecheck` | Checks types |
| `bun test` | Runs the unit tests |

After a rebuild, click reload on the extension's card and refresh the page.

## Where things are

| File | Job |
| -- | -- |
| `src/background.ts` | Opens the player on icon click and updates the icon |
| `src/content.tsx` | Mounts and closes the player on the page |
| `src/Player.tsx` | The player's React UI |
| `src/ProgressBar.tsx` | The progress bar, section marks and preview |
| `src/timeline.ts` | Positions along the progress bar, and moving between sections |
| `src/reader.ts` | Playback: play, pause, jump, speed, voice |
| `src/pageText.ts` | Finds the page's text and splits it into sentences |
| `src/highlighter.ts` | Highlights the sentence and word |
| `src/estimate.ts` | Reading time estimate |
| `public/` | Manifest, icons and highlight colours |
