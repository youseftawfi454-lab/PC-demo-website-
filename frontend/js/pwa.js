window.PCZ_PWA = (() => {
  function init(_unusedInstallBtnId, offlineBannerId) {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/service-worker.js').catch(() => {});
    }

    const offlineBanner = document.getElementById(offlineBannerId);

    const updateOnline = () => {
      if (!offlineBanner) return;
      offlineBanner.style.display = navigator.onLine ? 'none' : 'flex';
    };
    window.addEventListener('online', updateOnline);
    window.addEventListener('offline', updateOnline);
    updateOnline();
  }

  return { init };
})();
