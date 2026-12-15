import type { PlayerMessage } from './messages'

chrome.action.onClicked.addListener(async ({ id: tabId }) => {
  if (tabId === undefined) return
  const target = { tabId }
  try {
    await chrome.scripting.insertCSS({ target, files: ['highlight.css'] })
    await chrome.scripting.executeScript({ target, files: ['content.js'] })
  } catch (error) {
    // Chrome blocks extensions on chrome:// pages, the Web Store and similar.
    console.warn('Cannot read this page:', error)
    await chrome.action.setBadgeText({ tabId, text: '✕' })
    await chrome.action.setTitle({ tabId, title: 'Chrome does not allow extensions on this page' })
  }
})

// The icon is coloured while the player is open on a tab. Chrome resets it when the tab navigates.
chrome.runtime.onMessage.addListener(({ playerOpen }: PlayerMessage, sender) => {
  const tabId = sender.tab?.id
  if (tabId === undefined) return
  const name = playerOpen ? 'on' : 'off'
  chrome.action.setIcon({ tabId, path: { 16: `/icons/${name}-16.png`, 32: `/icons/${name}-32.png` } })
  chrome.action.setTitle({ tabId, title: playerOpen ? 'Close the reader' : 'Read this page aloud' })
})
