// Popup script for managing blocked URLs

document.addEventListener('DOMContentLoaded', () => {
  const urlInput = document.getElementById('urlInput');
  const addBtn = document.getElementById('addBtn');
  const urlList = document.getElementById('urlList');

  // Load and display current blocked URLs
  loadBlockedUrls();

  // Add URL on button click
  addBtn.addEventListener('click', addUrl);

  // Add URL on Enter key
  urlInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      addUrl();
    }
  });

  async function loadBlockedUrls() {
    const result = await browser.storage.local.get('blockedUrls');
    const blockedUrls = result.blockedUrls || [];
    renderUrlList(blockedUrls);
  }

  async function addUrl() {
    const url = urlInput.value.trim();
    if (!url) return;

    const result = await browser.storage.local.get('blockedUrls');
    const blockedUrls = result.blockedUrls || [];

    if (!blockedUrls.includes(url)) {
      blockedUrls.push(url);
      await browser.storage.local.set({ blockedUrls });
      renderUrlList(blockedUrls);
      urlInput.value = '';
    }
  }

  async function removeUrl(urlToRemove) {
    const result = await browser.storage.local.get('blockedUrls');
    let blockedUrls = result.blockedUrls || [];
    blockedUrls = blockedUrls.filter(u => u !== urlToRemove);
    await browser.storage.local.set({ blockedUrls });
    renderUrlList(blockedUrls);
  }

  function renderUrlList(urls) {
    if (urls.length === 0) {
      urlList.innerHTML = '<div class="empty-state">no sites added yet</div>';
      return;
    }

    urlList.innerHTML = urls.map(url => `
      <div class="url-item">
        <span class="url-text">${escapeHtml(url)}</span>
        <button class="remove-btn" data-url="${escapeHtml(url)}">remove</button>
      </div>
    `).join('');

    // Add click handlers for remove buttons
    urlList.querySelectorAll('.remove-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        removeUrl(btn.dataset.url);
      });
    });
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
});
