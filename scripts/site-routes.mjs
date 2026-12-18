/**
 * The public page inventory of maitreya.org.il - ONE list that drives
 * pre-rendering (prerender.mjs), the sitemap, llms.txt, the .htaccess page
 * rules and the link checker. Keep it in sync with the routes in src/App.tsx.
 *
 * URL scheme: Hebrew (primary) unprefixed at the root, English under /en.
 * Retreat landing pages keep their historical /events/... paths.
 *
 * A route is { path, lang, alternates?: { he, en }, priority, changefreq,
 * kind } where `alternates` lists the same page in each language (used for
 * hreflang and the sitemap's xhtml:link entries).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const DIST = path.join(ROOT, "dist");
export const ORIGIN = "https://maitreya.org.il";

/** Client-rendered areas: served the SPA shell (index.html), never pre-rendered or indexed. */
export const SPA_PREFIXES = ["courses", "admin", "auth", "reset-password", "discover", "heb"];

/** Minimal frontmatter reader (flat `key: value` pairs, quotes optional) - mirrors src/site/frontmatter.ts. */
export function readFrontmatter(file) {
  const raw = fs.readFileSync(file, "utf8");
  const meta = {};
  const m = raw.match(/^---\n([\s\S]*?)\n---\n?/);
  if (m) {
    for (const line of m[1].split("\n")) {
      const i = line.indexOf(":");
      if (i === -1) continue;
      let v = line.slice(i + 1).trim();
      if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
      meta[line.slice(0, i).trim()] = v;
    }
  }
  return { meta, body: m ? raw.slice(m[0].length).trim() : raw.trim() };
}

export function listContent(lang, kind) {
  const dir = path.join(ROOT, "content", lang, kind);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".md"))
    .map((f) => ({ slug: f.replace(/\.md$/, ""), ...readFrontmatter(path.join(dir, f)) }));
}

const pageMeta = (lang, name) => {
  const file = path.join(ROOT, "content", lang, "pages", `${name}.md`);
  return fs.existsSync(file) ? readFrontmatter(file).meta : {};
};

export function getRoutes() {
  const routes = [];
  const bilingual = (sub, { priority, changefreq, kind, he = true, en = true }) => {
    const alt = {};
    if (he) alt.he = sub || "/";
    if (en) alt.en = `/en${sub}`;
    if (he) routes.push({ path: sub || "/", lang: "he", alternates: alt, priority, changefreq, kind });
    if (en) routes.push({ path: `/en${sub}`, lang: "en", alternates: alt, priority, changefreq, kind });
  };

  bilingual("", { priority: 1.0, changefreq: "weekly", kind: "home" });
  bilingual("/events", { priority: 0.9, changefreq: "weekly", kind: "page" });
  bilingual("/about", { priority: 0.8, changefreq: "monthly", kind: "page" });
  bilingual("/articles", { priority: 0.7, changefreq: "monthly", kind: "page" });
  bilingual("/gallery", { priority: 0.5, changefreq: "monthly", kind: "page", en: false });
  bilingual("/dana", { priority: 0.6, changefreq: "yearly", kind: "page" });
  bilingual("/contact", { priority: 0.5, changefreq: "yearly", kind: "page" });

  for (const lang of ["he", "en"]) {
    for (const a of listContent(lang, "articles")) {
      const p = lang === "he" ? `/articles/${a.slug}` : `/en/articles/${a.slug}`;
      routes.push({
        path: p,
        lang,
        alternates: { [lang]: p },
        priority: 0.7,
        changefreq: "yearly",
        kind: "article",
        title: a.meta.title,
        description: a.meta.description,
        date: a.meta.date,
        // A post whose `canonical` names another post stays live but out of the sitemap.
        ...(a.meta.canonical ? { noindex: true } : {}),
      });
    }
  }

  // App pages outside the content layer (React components with their own SEO hooks)
  // /practices = the members' schedule with Zoom links: pre-rendered but noindex and unlisted.
  // /weekly-practice = the public schedule (no links, join form): indexed, in the sitemap.
  // English twins of both since 2026-12-17.
  routes.push({ path: "/practices", lang: "he", alternates: { he: "/practices", en: "/en/practices" }, priority: 0.9, changefreq: "weekly", kind: "app", noindex: true });
  routes.push({ path: "/en/practices", lang: "en", alternates: { he: "/practices", en: "/en/practices" }, priority: 0.5, changefreq: "weekly", kind: "app", noindex: true });
  routes.push({ path: "/weekly-practice", lang: "he", alternates: { he: "/weekly-practice", en: "/en/weekly-practice" }, priority: 0.9, changefreq: "weekly", kind: "page" });
  routes.push({ path: "/en/weekly-practice", lang: "en", alternates: { he: "/weekly-practice", en: "/en/weekly-practice" }, priority: 0.8, changefreq: "weekly", kind: "page" });
  // Support page for the December 2026 visit: volunteering form + dana. Hebrew only
  // (Shahaf, 2026-09-16), and tied to this visit rather than standing, so it retires with it.
  // English twin since 2026-09-21: donations only (USD), linked from the English newsletter.
  routes.push({ path: "/support-visit-dec-2026", lang: "he", alternates: { he: "/support-visit-dec-2026", en: "/en/support-visit-dec-2026" }, priority: 0.7, changefreq: "monthly", kind: "page" });
  // Hidden ride-offer form for the Tel Aviv retreat (2-4.12.2026): pre-rendered so the link works,
  // but noindex and out of the sitemap - shared only in the participants' WhatsApp group. Retire after 4.12.
  routes.push({ path: "/tremp-tlv-k7q3", lang: "he", alternates: { he: "/tremp-tlv-k7q3" }, priority: 0.1, changefreq: "yearly", kind: "page", noindex: true });
  // Same for the Ein Gedi retreat (6-12.12.2026). Retire after 12.12.
  routes.push({ path: "/tremp-egn-w6r9", lang: "he", alternates: { he: "/tremp-egn-w6r9" }, priority: 0.1, changefreq: "yearly", kind: "page", noindex: true });
  // Hidden feedback form for the December 2026 retreats (Shahaf, 2026-12-04): noindex, out of the sitemap.
  routes.push({ path: "/feedback-dec26-m4t7", lang: "he", alternates: { he: "/feedback-dec26-m4t7", en: "/en/feedback-dec26-m4t7" }, priority: 0.1, changefreq: "yearly", kind: "page", noindex: true });
  routes.push({ path: "/en/feedback-dec26-m4t7", lang: "en", alternates: { he: "/feedback-dec26-m4t7", en: "/en/feedback-dec26-m4t7" }, priority: 0.1, changefreq: "yearly", kind: "page", noindex: true });
  // QR signs at the December retreats (Shahaf, 2026-11-24): donation per retreat + the book table.
  // Pre-rendered so the printed QR codes work; noindex, out of the sitemap. Retire after 12.12.2026.
  for (const slug of ["dana-antakarana", "dana-ein-gedi", "dana-teachers", "mala", "book-buddhism", "book-tantra-he", "book-tantra-en"]) {
    const he = `/qr/${slug}`, en = `/en/qr/${slug}`;
    routes.push({ path: he, lang: "he", alternates: { he, en }, priority: 0.1, changefreq: "yearly", kind: "page", noindex: true });
    routes.push({ path: en, lang: "en", alternates: { he, en }, priority: 0.1, changefreq: "yearly", kind: "page", noindex: true });
  }
  // Hidden personal payment pages in US dollars (Shahaf, 2026-12-18) - src/pages/PersonalPay.tsx.
  // noindex, out of the sitemap; remove a slug once that person has paid.
  for (const slug of ["andrea-ein-gedi-x4p9"]) {
    routes.push({ path: `/en/pay/${slug}`, lang: "en", alternates: { en: `/en/pay/${slug}` }, priority: 0.1, changefreq: "yearly", kind: "page", noindex: true });
  }
  // QR check-in + forward links at the December retreats (Shahaf, 2026-11-27). Hebrew only. Retire after 12.12.2026.
  for (const slug of ["checkin-antakarana", "checkin-ein-gedi", "register-ein-gedi", "whatsapp-antakarana"]) {
    routes.push({ path: `/qr/${slug}`, lang: "he", alternates: { he: `/qr/${slug}` }, priority: 0.1, changefreq: "yearly", kind: "page", noindex: true });
  }
  routes.push({ path: "/join-practice-tlv-m4w8", lang: "he", alternates: { he: "/join-practice-tlv-m4w8", en: "/en/join-practice-tlv-m4w8" }, priority: 0.1, changefreq: "yearly", kind: "page", noindex: true });
  routes.push({ path: "/en/join-practice-tlv-m4w8", lang: "en", alternates: { he: "/join-practice-tlv-m4w8", en: "/en/join-practice-tlv-m4w8" }, priority: 0.1, changefreq: "yearly", kind: "page", noindex: true });
  routes.push({ path: "/join-practice-egn-r6k2", lang: "he", alternates: { he: "/join-practice-egn-r6k2", en: "/en/join-practice-egn-r6k2" }, priority: 0.1, changefreq: "yearly", kind: "page", noindex: true });
  routes.push({ path: "/en/join-practice-egn-r6k2", lang: "en", alternates: { he: "/join-practice-egn-r6k2", en: "/en/join-practice-egn-r6k2" }, priority: 0.1, changefreq: "yearly", kind: "page", noindex: true });
  routes.push({ path: "/en/support-visit-dec-2026", lang: "en", alternates: { he: "/support-visit-dec-2026", en: "/en/support-visit-dec-2026" }, priority: 0.7, changefreq: "monthly", kind: "page" });
  const retreat = (he, en, priority = 0.8) => {
    routes.push({ path: he, lang: "he", alternates: { he, ...(en ? { en } : {}) }, priority, changefreq: "monthly", kind: "event" });
    if (en) routes.push({ path: en, lang: "en", alternates: { he, en }, priority, changefreq: "monthly", kind: "event" });
  };
  // December 2026 pages: Hebrew LISTED since 2026-09-15, English opened 2026-09-18
  // when the English promotion started - both now carry their content/en/events entry,
  // so they reach the sitemap, llms.txt and the English events list alike.
  for (const slug of ["six-yogas-niguma-retreat", "healing-kundalini-retreat"]) {
    const he = `/events/${slug}`;
    const en = `/events/en/${slug}`;
    routes.push({ path: he, lang: "he", alternates: { he, en }, priority: 0.9, changefreq: "monthly", kind: "event" });
    routes.push({ path: en, lang: "en", alternates: { he, en }, priority: 0.9, changefreq: "monthly", kind: "event" });
  }
  retreat("/events/death-dying-enlightenment", null, 0.9);
  retreat("/events/white-dakini-yamantaka-initiations", null, 0.9);
  retreat("/events/white-dakini-chulen-practice", null, 0.9);
  retreat("/events/heart-sutra", null, 0.9);
  retreat("/events/yamantaka-online-2026", null, 0.9);
  retreat("/events/uma-zub-tri", null, 0.7);
  retreat("/events/ein-gedi-healing-retreat", "/events/en/ein-gedi-healing-retreat", 0.7);
  retreat("/events/heart-of-wisdom-retreat", "/events/en/heart-of-wisdom-retreat", 0.7);
  // Terms pages: pre-rendered so the form link works, but noindex and out of the sitemap -
  // small print reached from a registration form, never a Google landing page.
  for (const terms of [
    "/events/ein-gedi-healing-retreat/terms",
    "/events/six-yogas-niguma-retreat/terms",
    "/events/online-terms",
  ]) {
    routes.push({ path: terms, lang: "he", alternates: { he: terms }, priority: 0.2, changefreq: "yearly", kind: "page", noindex: true });
  }

  return routes;
}

/** Where a route's pre-rendered HTML lives inside dist ("/" -> _pages/index.html, "/en/about" -> _pages/en/about.html). */
export function pageFile(routePath) {
  const rel = routePath === "/" ? "index" : routePath.replace(/^\//, "");
  return path.join(DIST, "_pages", `${rel}.html`);
}

/** Human-readable descriptions for llms.txt, from the content files where they exist. */
export function describeRoute(route) {
  if (route.title) return { title: route.title, description: route.description };
  const name = route.path === "/" || route.path === "/en" ? "home" : route.path.replace(/^\/(en\/)?/, "");
  const meta = pageMeta(route.lang, name);
  return { title: meta.title, description: meta.description };
}
