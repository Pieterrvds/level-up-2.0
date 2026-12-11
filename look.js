/* LEVEL-UP: the look. Three looks: midnight (the standard), dark and light. Loaded in <head> on every page, after
   i18n.js where a page has it, so the choice is set before anything shows and the button speaks the page's language.
   Remembered per browser ("levelup.theme"). The colours themselves are in look.css (html[data-theme="…"]).
   - A button next to every NL | EN switch (added below) goes to the next look.
   - [data-theme-set="midnight|dark|light"] picks one (Profile -> Settings -> Look). */
(function () {
  const KEY = "levelup.theme";
  const root = document.documentElement;
  const tr = (s) => (typeof window.t === "function" ? window.t(s) : s);
  const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  // each look: the colour of the phone's own bar, the name on the button that leads to it, and its icon
  const LOOKS = {
    dark: { bar: "#0b0c0e", label: "Dark look", icon: svg('<path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"/>') },
    light: { bar: "#f5f6f2", label: "Light look", icon: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>') },
    midnight: { bar: "#0d0f1a", label: "Midnight look", icon: svg('<path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z"/><path d="M20 2v4"/><path d="M22 4h-4"/><circle cx="4" cy="20" r="2"/>') },
  };
  const ORDER = ["midnight", "dark", "light"];
  // who never chose gets Midnight; a stored choice (also "dark") is kept
  const known = (v) => (ORDER.includes(v) ? v : "midnight");
  let theme = "midnight";
  try { theme = known(localStorage.getItem(KEY)); } catch { /* storage unavailable */ }
  const next = () => ORDER[(ORDER.indexOf(theme) + 1) % ORDER.length];
  function paint() {
    root.dataset.theme = theme;
    window.LEVELUP_THEME = theme;
    document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute("content", LOOKS[theme].bar));
    document.querySelectorAll("button[data-theme-switch]").forEach((el) => {
      const to = LOOKS[next()];
      el.innerHTML = `${to.icon}<span>${tr(to.label)}</span>`;
      el.setAttribute("aria-label", tr(to.label));
      el.title = tr(to.label);
    });
    document.querySelectorAll("[data-theme-set]").forEach((el) => el.setAttribute("aria-pressed", String(el.dataset.themeSet === theme)));
  }
  window.setTheme = (value) => {
    theme = known(value);
    try { localStorage.setItem(KEY, theme); } catch { /* storage unavailable */ }
    paint();
    document.dispatchEvent(new CustomEvent("levelup:theme", { detail: theme }));
  };
  document.addEventListener("click", (event) => {
    const pick = event.target.closest?.("[data-theme-set]");
    if (pick) { window.setTheme(pick.dataset.themeSet); return; }
    if (event.target.closest?.("button[data-theme-switch]")) window.setTheme(next());
  });
  paint();
  document.addEventListener("DOMContentLoaded", () => {
    // the button sits right after every NL | EN switch (the top bar, the phone menu, the footer)
    document.querySelectorAll("[data-lang-switch]").forEach((sw) => {
      if (sw.nextElementSibling?.matches?.("[data-theme-switch]")) return;
      const b = document.createElement("button");
      b.type = "button"; b.className = "theme-switch"; b.dataset.themeSwitch = "";
      sw.after(b);
    });
    paint();
  });
  // what is drawn later (the settings tab) gets the right choice marked too
  document.addEventListener("levelup:change", paint);
})();
