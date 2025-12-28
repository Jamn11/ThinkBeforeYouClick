// Content script for Think Before You Click
// Uses DOMContentLoaded since document_start is unreliable in Safari

console.log('[TBYC] Content script loaded on:', window.location.href);

// Check immediately and on DOMContentLoaded
checkAndBlock();
document.addEventListener('DOMContentLoaded', checkAndBlock);

function checkAndBlock() {
  const currentUrl = window.location.href;
  console.log('[TBYC] checkAndBlock running for:', currentUrl);

  // Don't block extension pages
  if (currentUrl.startsWith('safari-web-extension://') ||
      currentUrl.startsWith('about:') ||
      currentUrl.startsWith('blob:')) {
    console.log('[TBYC] Skipping extension/about page');
    return;
  }

  // Check for bypass flag
  const bypassKey = 'tbyc_bypass';
  const bypassed = sessionStorage.getItem(bypassKey);
  if (bypassed === currentUrl) {
    console.log('[TBYC] Bypass flag found, allowing page');
    sessionStorage.removeItem(bypassKey);
    return;
  }

  // Get blocked URLs from storage
  console.log('[TBYC] Checking storage for blocked URLs...');
  browser.storage.local.get('blockedUrls').then(function(result) {
    const blockedUrls = result.blockedUrls || [];
    console.log('[TBYC] Blocked URLs from storage:', blockedUrls);

    if (blockedUrls.length === 0) {
      console.log('[TBYC] No blocked URLs configured');
      return;
    }

    // Check if current URL matches any blocked pattern
    const isBlocked = blockedUrls.some(function(pattern) {
      try {
        const regex = new RegExp(pattern.replace(/\*/g, '.*'), 'i');
        const matches = regex.test(currentUrl);
        console.log('[TBYC] Pattern:', pattern, 'matches:', matches);
        return matches;
      } catch(e) {
        const matches = currentUrl.toLowerCase().includes(pattern.toLowerCase());
        console.log('[TBYC] Pattern (simple):', pattern, 'matches:', matches);
        return matches;
      }
    });

    console.log('[TBYC] Is blocked:', isBlocked);

    if (isBlocked && !document.getElementById('tbyc-overlay')) {
      console.log('[TBYC] Showing overlay!');
      showBlockOverlay(currentUrl);
    }
  }).catch(function(err) {
    console.error('[TBYC] Error getting storage:', err);
  });
}

function showBlockOverlay(targetUrl) {
  // Create full-page overlay
  const overlay = document.createElement('div');
  overlay.id = 'tbyc-overlay';
  overlay.style.cssText = `
    position: fixed !important;
    top: 0 !important;
    left: 0 !important;
    right: 0 !important;
    bottom: 0 !important;
    width: 100% !important;
    height: 100% !important;
    background: #1a1a1a !important;
    z-index: 2147483647 !important;
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
    padding: 40px 20px !important;
    box-sizing: border-box !important;
    overflow: auto !important;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
  `;

  overlay.innerHTML = `
    <div style="
      max-width: 400px;
      width: 100%;
      text-align: center;
    ">
      <p style="
        font-size: 15px;
        font-weight: 400;
        color: #888;
        margin: 0 0 32px 0;
        letter-spacing: 0.02em;
      ">take a breath</p>

      <p style="
        font-size: 17px;
        color: #ccc;
        margin: 0 0 40px 0;
        line-height: 1.6;
        font-weight: 300;
      ">You added this site to your pause list. Is this where you want to be right now?</p>

      <div style="
        font-size: 13px;
        color: #666;
        background: #252525;
        padding: 14px 18px;
        border-radius: 8px;
        margin: 0 0 48px 0;
        word-break: break-all;
        font-family: 'SF Mono', Menlo, Monaco, monospace;
        border: 1px solid #333;
      ">${targetUrl.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</div>

      <div style="display: flex; flex-direction: column; gap: 12px; align-items: center;">
        <button id="tbyc-back" style="
          padding: 12px 32px;
          font-size: 15px;
          font-weight: 500;
          border: none;
          border-radius: 6px;
          cursor: pointer;
          background: #2a2a2a;
          color: #e0e0e0;
          transition: background 0.2s;
          width: 100%;
          max-width: 200px;
          display: flex;
          align-items: center;
          justify-content: center;
          text-align: center;
          line-height: 1;
          box-sizing: border-box;
        ">Go Back</button>
        <button id="tbyc-proceed" disabled style="
          padding: 12px 32px;
          font-size: 14px;
          font-weight: 400;
          border: none;
          border-radius: 6px;
          cursor: default;
          background: transparent;
          color: #555;
          width: 100%;
          max-width: 200px;
          display: flex;
          align-items: center;
          justify-content: center;
          text-align: center;
          line-height: 1;
          box-sizing: border-box;
        ">continue anyway</button>
      </div>

      <p id="tbyc-timer" style="
        font-size: 13px;
        color: #444;
        margin: 24px 0 0 0;
      ">wait 3s...</p>
    </div>
  `;

  // Hide the page content
  document.documentElement.style.overflow = 'hidden';
  document.body.appendChild(overlay);

  // Set up buttons
  const backBtn = document.getElementById('tbyc-back');
  const proceedBtn = document.getElementById('tbyc-proceed');
  const timerEl = document.getElementById('tbyc-timer');

  backBtn.onclick = function() {
    if (window.history.length > 1) {
      window.history.back();
    } else {
      window.close();
    }
  };

  // Countdown
  let countdown = 3;
  const interval = setInterval(function() {
    countdown--;
    if (countdown > 0) {
      timerEl.textContent = 'wait ' + countdown + 's...';
    } else {
      clearInterval(interval);
      proceedBtn.disabled = false;
      proceedBtn.style.color = '#888';
      proceedBtn.style.cursor = 'pointer';
      timerEl.textContent = '';
    }
  }, 1000);

  proceedBtn.onclick = function() {
    // Set bypass and remove overlay
    sessionStorage.setItem('tbyc_bypass', targetUrl);
    overlay.remove();
    document.documentElement.style.overflow = '';
  };
}
