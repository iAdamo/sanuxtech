/**
 * Theme: light and dark, both first-class (NFR-07, AC-14).
 * Order of preference: the visitor's saved choice, then their OS setting.
 * The init script is inlined in <head> so the right theme is set before
 * the first paint.
 */
export const THEME_STORAGE_KEY = "sanux-theme";

export const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("${THEME_STORAGE_KEY}");if(t!=="light"&&t!=="dark"){t=window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}document.documentElement.dataset.theme=t}catch(e){}})();`;
