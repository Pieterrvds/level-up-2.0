// LEVEL-UP service worker: makes the site installable as an app.
// - Pages, scripts and styles always come from the network, so the app is always the latest version.
//   Without a connection, pages show offline.html (bookings and accounts need the server anyway).
// - Images and fonts come from the cache and are refreshed in the background, so the app opens fast.
// - Supabase, payments and other servers are never touched.
// - Push: shows the notifications the Edge Function "push" sends; tapping one opens the right page.
// This copy shares its address (pieterrvds.github.io) with the original LEVEL-UP site, and caches are kept per
// address, not per folder. So every cache of this copy starts with PREFIX, and only those are ever deleted here:
// the caches of the original site ("levelup-…") are never touched.
// Bump VERSION to clear this copy's old caches.
const PREFIX = "levelup2-";
const VERSION = `${PREFIX}v1`;
const PREFS = `${PREFIX}prefs`; // the language the site last used; kept across versions
const PRECACHE = ["offline.html", "i18n-nl.js", "i18n.js", "img/app/icon-192.png", "img/app/badge-96.png"];

// Push texts come from the server in English; in Dutch (the language the site last used) they are translated here
try { importScripts("i18n-nl.js"); } catch { /* translations unavailable: show English */ }
async function pushLang() {
  try { const r = await (await caches.open(PREFS)).match("lang"); return r ? await r.text() : "nl"; } catch { return "nl"; }
}
const trPush = (s, lang) => (s && lang === "nl" && self.LEVELUP_NL ? self.LEVELUP_NL.translate(s) ?? s : s);

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(VERSION).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== VERSION && k !== PREFS).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const isFont = (url) => url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com";

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  if (req.mode === "navigate") {
    event.respondWith(fetch(req).catch(() => caches.match("offline.html")));
    return;
  }

  const image = url.origin === self.location.origin && req.destination === "image";
  if (image || isFont(url)) {
    event.respondWith(caches.open(VERSION).then(async (cache) => {
      const cached = await cache.match(req);
      const fresh = fetch(req)
        .then((res) => { if (res.ok || res.type === "opaque") cache.put(req, res.clone()); return res; })
        .catch(() => cached || Response.error());
      return cached || fresh;
    }));
  }
  // everything else (scripts, styles, Supabase, Mollie, PayPal …): straight to the network
});

// ---------- Push notifications ----------
self.addEventListener("push", (event) => {
  let msg = {};
  try { msg = event.data ? event.data.json() : {}; } catch { msg = { body: event.data?.text() }; }
  const chat = /^chat-/.test(msg.tag || ""); // a chat message: people's own words, never translated
  const note = /^note-/.test(msg.tag || ""); // e.g. bonus XP: the title is ours, the text is Pieter's own words
  event.waitUntil((async () => {
    const open = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    open.forEach((c) => c.postMessage({ type: "push", tag: msg.tag || "" })); // open pages refresh right away
    // Already reading this conversation: no notification needed
    if (chat && open.some((c) => c.focused && c.visibilityState === "visible" && (c.url.includes(`chat.html?t=${msg.tag.slice(5)}`) || c.url.includes(`#chat/t/${msg.tag.slice(5)}`)))) return;
    const lang = chat ? "en" : await pushLang();
    await self.registration.showNotification(trPush(msg.title, lang) || "LEVEL-UP", {
      body: (note ? msg.body : trPush(msg.body, lang)) || "",
      icon: "img/app/icon-192.png",
      badge: "img/app/badge-96.png",
      tag: msg.tag || undefined,
      renotify: Boolean(msg.tag),
      data: { url: msg.url || "profile.html" }
    });
  })());
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || "profile.html", self.registration.scope).href;
  event.waitUntil((async () => {
    const open = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const tab = open.find((c) => c.url.startsWith(self.registration.scope));
    if (tab) {
      await tab.focus();
      return tab.navigate(url).catch(() => self.clients.openWindow(url));
    }
    return self.clients.openWindow(url);
  })());
});
