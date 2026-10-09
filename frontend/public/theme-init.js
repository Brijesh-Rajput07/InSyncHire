(function() {
  try {
    var validThemes = ['light', 'dark', 'midnight', 'warm-paper', 'high-contrast', 'aurora'];
    var storageKey = 'insynchire_theme';
    var savedTheme = localStorage.getItem(storageKey);
    var appliedTheme = 'dark'; // default theme

    if (savedTheme && validThemes.indexOf(savedTheme) !== -1) {
      appliedTheme = savedTheme;
    } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
      appliedTheme = 'light';
    }

    document.documentElement.setAttribute('data-theme', appliedTheme);
  } catch (e) {
    // Fallback if localStorage or matchMedia is restricted
    document.documentElement.setAttribute('data-theme', 'dark');
  }
})();
