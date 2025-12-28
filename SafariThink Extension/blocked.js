// Script for the blocked page

document.addEventListener('DOMContentLoaded', () => {
  const urlParams = new URLSearchParams(window.location.search);
  const targetUrl = urlParams.get('url');

  const targetUrlDisplay = document.getElementById('targetUrl');
  const goBackBtn = document.getElementById('goBackBtn');
  const proceedBtn = document.getElementById('proceedBtn');
  const timerDisplay = document.getElementById('timer');

  if (targetUrl) {
    targetUrlDisplay.textContent = targetUrl;
  } else {
    targetUrlDisplay.textContent = 'Unknown URL';
  }

  // Go back button
  goBackBtn.addEventListener('click', () => {
    // Try to go back, or close the tab if there's no history
    if (window.history.length > 1) {
      window.history.back();
    } else {
      window.close();
    }
  });

  // Proceed button - add a small delay to encourage reflection
  let countdown = 3;
  proceedBtn.disabled = true;
  proceedBtn.style.opacity = '0.5';

  const timer = setInterval(() => {
    countdown--;
    if (countdown > 0) {
      timerDisplay.textContent = `Proceed button available in ${countdown}...`;
    } else {
      clearInterval(timer);
      proceedBtn.disabled = false;
      proceedBtn.style.opacity = '1';
      timerDisplay.textContent = '';
    }
  }, 1000);

  timerDisplay.textContent = `Proceed button available in ${countdown}...`;

  proceedBtn.addEventListener('click', async () => {
    if (targetUrl) {
      // Tell background script to bypass this URL, then navigate
      await browser.runtime.sendMessage({ action: 'bypassUrl', url: targetUrl });
      window.location.href = targetUrl;
    }
  });
});
