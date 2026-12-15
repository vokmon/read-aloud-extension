import { createRoot } from 'react-dom/client'
import type { PlayerMessage } from './messages'
import { Player } from './Player'
import { HOST_STYLE, PLAYER_CSS } from './playerStyles'
import { Reader } from './reader'

declare global {
  interface Window {
    __readAloud?: { close: () => void }
  }
}

async function reportOpen(playerOpen: boolean) {
  try {
    await chrome.runtime.sendMessage<PlayerMessage>({ playerOpen })
  } catch {
    // The extension was reloaded while this page stayed open, so there is no icon to update.
  }
}

function openPlayer() {
  const host = document.createElement('div')
  host.dataset.readAloud = ''
  host.style.cssText = HOST_STYLE
  // Stops typing in the player from triggering the page's own keyboard shortcuts.
  for (const type of ['keydown', 'keyup', 'keypress']) host.addEventListener(type, (event) => event.stopPropagation())

  // The shadow root keeps the page's styles and ours apart.
  const shadow = host.attachShadow({ mode: 'open' })
  const sheet = new CSSStyleSheet()
  sheet.replaceSync(PLAYER_CSS)
  shadow.adoptedStyleSheets = [sheet]
  document.documentElement.append(host)

  const reader = new Reader()
  const root = createRoot(shadow)

  // The Back button can restore a page with the player still on it.
  const onPageShow = (event: PageTransitionEvent) => {
    if (event.persisted) void reportOpen(true)
  }
  window.addEventListener('pageshow', onPageShow)

  const close = () => {
    reader.destroy()
    root.unmount()
    host.remove()
    window.removeEventListener('pageshow', onPageShow)
    delete window.__readAloud
    void reportOpen(false)
  }

  window.__readAloud = { close }
  root.render(<Player reader={reader} onClose={close} />)
  void reader.init()
  void reportOpen(true)
}

// The script is injected on every icon click, so a second click closes the player.
if (window.__readAloud) window.__readAloud.close()
else openPlayer()
