# Read Aloud with Highlighting

A Chrome extension that reads the current page aloud and highlights each sentence and word.
It uses the computer's offline voices, so page text never leaves the machine.

## Set up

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
| `src/reader.ts` | Playback: play, pause, jump, speed, voice |
| `src/pageText.ts` | Finds the page's text and splits it into sentences |
| `src/highlighter.ts` | Highlights the sentence and word |
| `src/estimate.ts` | Reading time estimate |
| `public/` | Manifest, icons and highlight colours |

## Use

- Click the icon or press `Alt+Shift+R` (`Option+Shift+R` on Mac) to open or close the player.
- Alt-click (Option-click) a sentence to start there.
- Drag the slider to move through the page, or pick a heading from the section menu.
- Select text before pressing Play to read only that part.

PDFs, embedded frames and Chrome's own pages are not supported.
