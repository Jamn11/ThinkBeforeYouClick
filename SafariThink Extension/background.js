// Background service worker for Think Before You Click extension

// Store temporarily bypassed URLs
let bypassedUrls = new Set();

// Listen for navigation events
browser.webNavigation.onBeforeNavigate.addListener(async (details) => {
  // Only check main frame navigations
  if (details.frameId !== 0) return;

  const url = details.url;

  // Don't intercept our own blocked page
  if (url.includes('blocked.html')) return;

  // Check if this URL is temporarily bypassed
  if (bypassedUrls.has(url)) {
    bypassedUrls.delete(url);
    return;
  }

  // Get the blocked URLs from storage
  const result = await browser.storage.local.get('blockedUrls');
  const blockedUrls = result.blockedUrls || [];

  // Check if this URL matches any blocked pattern
  const isBlocked = blockedUrls.some(pattern => {
    try {
      // Support simple wildcard matching
      const regex = new RegExp(pattern.replace(/\*/g, '.*'), 'i');
      return regex.test(url);
    } catch {
      // If regex fails, do simple includes check
      return url.toLowerCase().includes(pattern.toLowerCase());
    }
  });

  if (isBlocked) {
    // Redirect to the blocked page with the original URL as a parameter
    const blockedPageUrl = browser.runtime.getURL('blocked.html') +
      '?url=' + encodeURIComponent(url);

    browser.tabs.update(details.tabId, { url: blockedPageUrl });
  }
});

// Listen for messages from popup or blocked page
browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'bypassUrl') {
    // Add URL to bypass list
    bypassedUrls.add(message.url);
    // Clean up after 5 seconds in case navigation fails
    setTimeout(() => bypassedUrls.delete(message.url), 5000);
    sendResponse({ success: true });
    return true;
  }

  if (message.action === 'getBlockedUrls') {
    browser.storage.local.get('blockedUrls').then(result => {
      sendResponse({ blockedUrls: result.blockedUrls || [] });
    });
    return true;
  }

  if (message.action === 'addBlockedUrl') {
    browser.storage.local.get('blockedUrls').then(result => {
      const blockedUrls = result.blockedUrls || [];
      if (!blockedUrls.includes(message.url)) {
        blockedUrls.push(message.url);
        browser.storage.local.set({ blockedUrls }).then(() => {
          sendResponse({ success: true, blockedUrls });
        });
      } else {
        sendResponse({ success: false, error: 'URL already in list' });
      }
    });
    return true;
  }

  if (message.action === 'removeBlockedUrl') {
    browser.storage.local.get('blockedUrls').then(result => {
      let blockedUrls = result.blockedUrls || [];
      blockedUrls = blockedUrls.filter(u => u !== message.url);
      browser.storage.local.set({ blockedUrls }).then(() => {
        sendResponse({ success: true, blockedUrls });
      });
    });
    return true;
  }
});
