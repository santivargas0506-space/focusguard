let lastCheckedUrl = null;

async function checkAndEnforce() {
  const url = location.href;
  if (url === lastCheckedUrl) return;
  lastCheckedUrl = url;
  try {
    const resp = await chrome.runtime.sendMessage({ type: 'YT_CHECK_URL', url });
    if (resp?.block && resp.redirectUrl) {
      location.replace(resp.redirectUrl);
    }
  } catch (e) {
    /* extension context invalidated (reload/update) - ignore */
  }
}

['pushState', 'replaceState'].forEach((fn) => {
  const original = history[fn];
  history[fn] = function (...args) {
    const result = original.apply(this, args);
    checkAndEnforce();
    return result;
  };
});

window.addEventListener('popstate', checkAndEnforce);
document.addEventListener('yt-navigate-finish', checkAndEnforce);

checkAndEnforce();
setInterval(checkAndEnforce, 1000);
