/**
 * VOX Background Service Worker (Manifest V3)
 */

// Open the full-height side panel (not a small popup) when the toolbar icon is clicked.
function enableSidePanelOnClick() {
  if (chrome.sidePanel && chrome.sidePanel.setPanelBehavior) {
    chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch((err) => {
      console.warn('[VOX] Failed to set sidePanel behavior:', err);
    });
  }
}

// Run on every service-worker start, plus install/update and browser startup
enableSidePanelOnClick();
chrome.runtime.onInstalled.addListener(() => {
  console.log('[VOX] Extension installed successfully.');
  enableSidePanelOnClick();
});
chrome.runtime.onStartup.addListener(enableSidePanelOnClick);

// Listen for action click fallback (if sidePanel is not supported or popup toggled)
chrome.action.onClicked?.addListener((tab) => {
  if (tab.id && chrome.sidePanel && chrome.sidePanel.open) {
    chrome.sidePanel.open({ tabId: tab.id }).catch((err) => {
      console.warn('[VOX] Failed to open side panel:', err);
    });
  }
});
