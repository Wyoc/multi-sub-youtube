/**
 * Background Service Worker for YouTube Dual Subtitles
 * Handles extension installation and updates
 */

// Extension installation handler
browser.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    console.log('[DualSubs] Extension installed');

    // Set default preferences
    browser.storage.sync.set({
      'language-preferences': {
        topLang: null,
        bottomLang: null,
        enabled: true
      }
    });

  } else if (details.reason === 'update') {
    const previousVersion = details.previousVersion;
    const currentVersion = browser.runtime.getManifest().version;

    console.log('[DualSubs] Extension updated from', previousVersion, 'to', currentVersion);

    // Handle any migration if needed in the future
  }
});

// Listen for messages from content scripts (if needed for future features)
browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('[DualSubs] Message received:', message);

  // Handle different message types
  switch (message.type) {
    case 'get-version':
      sendResponse({ version: browser.runtime.getManifest().version });
      break;

    default:
      console.log('[DualSubs] Unknown message type:', message.type);
  }

  return true; // Keep channel open for async responses
});

console.log('[DualSubs] Service worker loaded');
