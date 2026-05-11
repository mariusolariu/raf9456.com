# RAF Lodge 9456 — Migration Brief for Claude Code

**Goal:** Migrate the existing CRA + Ant Design React site (`raf9456.com-main/`) to the redesign in `RAF Lodge 9456.html`. **Preserve the original architecture** (Create React App, React Router, the existing build pipeline) — only the visual design system, layout, copy treatment, and component structure change.

You are migrating **into the existing repository**, not replacing it. Keep CRA, keep the folder layout under `src/components/`, keep deployment/hosting setup intact.

---

## 1. Hard rules (do not deviate)

1. **Preserve every word of original copy verbatim.** Hero strapline, "About" paragraphs, the "ROAD TO FREEMASONRY" pack link, blog article bodies (RoadToFM, CharityBowl, TheRAF), FAQ Q&As, Privacy text, footer affiliations, "Per Ardua Ad Astra", the lodge motto, dates, addresses. If wording differs between the original site and the redesign, **the original wins**.
2. **Additions are allowed** to enrich the page (eyebrows, section labels, captions, transition phrases, micro-copy on cards), but every addition must be:
   - Written in the **masonic register**: measured, reverent, slightly archaic, never markety. Prefer "brethren" over "members" where natural; "the Craft" over "Freemasonry" in headings; "lodge" lower-case in body, capitalised when used as a proper noun ("the Lodge", "RAF Lodge 9456").
   - Approved by re-reading the United Grand Lodge of England's house style (clear, plain, dignified) before committing.
   - Never invented facts. Don't make up dates, founding members, ranks, or quotes — only the lodge's own materials supply those.
3. **Remove these from the original** (the client confirmed they are out of date):
   - The Officers section with personal names (`src/components/Officers.js`).
   - The Ant Design Calendar of meetings (`src/components/Meetings.js`'s calendar UI).
   - "Send us a message" form and "Enquire" CTA in `src/components/Contact.js`.
   - Any personal contact names (Neil Merch…, etc.). Replace with role-only ("Lodge Secretary", "Worshipful Master", "Lodge Treasurer") and route all correspondence "c/o the Lodge Secretary".
4. **No emoji. No marketing hyperbole. No invented officer photos.** Where placeholder imagery is needed, use the heritage Spitfire photo (`public/images/spitfire.jpg`) or the lodge crest (`public/images/raf9456logo.png`).
5. **Accessibility is non-negotiable.** WCAG AA minimum, AAA where the palette allows. Skip-link, visible focus rings, `aria-current="page"` on active nav, `aria-expanded` on disclosure widgets, `aria-pressed` on text-size toggles, semantic landmarks (`<header>`, `<main>`, `<footer>`, `<nav aria-label="Primary">`).

---

## 2. Architecture & dependencies

**Keep:** React 18, CRA, React Router (if present). **Remove:** `antd` everywhere — replace with native HTML and the new CSS. Drop `Form`, `Input`, `Button`, `Layout`, `Menu`, `Carousel`, `Calendar`, `Badge`, `Flex`, `Image` from `antd` imports.

```bash
npm uninstall antd
```

Move to **one CSS file** at `src/styles/site.css`, imported once from `src/index.js`. Delete the per-component CSS files (`Home.css`, `Footer.css`, `Card.css`, `MyCarouselStyle.css`, `BlogArticle.css`) once their rules are merged.

Add the Google Fonts link to `public/index.html`:

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500;600;700&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&family=Fraunces:wght@400;500;600&family=Lora:wght@400;500;600&family=Source+Sans+3:wght@400;500;600&family=Playfair+Display:wght@400;500;600&family=Manrope:wght@400;500;600;700&display=swap" rel="stylesheet">
```

---

## 3. Design tokens (CSS custom properties)

Copy `site.css` from the redesign into `src/styles/site.css` **wholesale** as the starting point. The full token block at `:root` defines:

- `--ink: #1f3a6e` (heritage navy default)
- `--ink-soft`, `--ink-line`
- `--paper: #f3ecdb`, `--paper-2: #e8dec7`, `--paper-warm: #f8f2e3`
- `--gold: #a07d3e`, `--gold-deep: #80622d`
- `--burgundy: #6b2f3a`, `--muted: #5d6a7e`
- `--font-display`, `--font-body`, `--font-mono`
- `--ease`, `--radius`

Theme variants under `[data-theme="wedgwood"]` and `[data-theme="onyx"]`.

Hero/dark-section background variants under `[data-hero-bg="royal" | "navy" | "teal" | "burgundy" | "parchment"]`.

**RAF Royal Blue** (the client's exact value, R 0.060 / G 0.180 / B 0.360) is **`#0F2E5C`** at the top and **`#0A2249`** at the bottom of the gradient. When this background is active, headings/accents shift to **`#e9c97a`** (a brighter gold) for AAA legibility — see the `[data-hero-bg="royal"]` rules in `site.css`. Do not regress to a generic navy.

Font pairings under `[data-fonts="classical" | "modern" | "humanist" | "serif" | "sans"]`.

---

## 4. Text-size accessibility (critical)

The original has no text-size control. The redesign has a 4-step control in the header (`Small / Medium / Large / Extra-Large`) backed by:

```css
html {
  --text-scale: 1.15;            /* MEDIUM is the default. Do not set it to 1. */
  font-size: calc(17px * var(--text-scale));
}
```

Every other size in the stylesheet uses `rem` or `clamp()` so the entire page scales coherently.

State persists in `localStorage` under `raf-textsize`. See `nav.jsx → TextSizeControl` in the redesign for the React implementation — port verbatim into `src/components/TextSizeControl.js`. Mirror the control inside the mobile drawer footer.

---

## 5. Component map (old → new)

| Original (delete or replace) | New component | Notes |
|---|---|---|
| `src/components/NavBar.js` (antd Menu) | `src/components/Header.js` | Sticky header, primary nav, mobile drawer, text-size control. See `nav.jsx`. |
| `src/components/MyHeader.js` | merge into `Header.js` | Single header element. |
| `src/components/Home.js` (one big file) | split into `Hero.js`, `About.js`, `Values.js`, `JoinSteps.js`, `Meetings.js`, `FAQ.js`, `Contact.js`, `StoriesTeaser.js` | One concern per file. |
| `src/components/About.js` | `src/components/About.js` (rewritten) | Keep all body copy. Drop antd `Flex`. |
| `src/components/Meetings.js` (Calendar) | `src/components/Meetings.js` (4-card grid) | Replace the antd Calendar with a static four-card grid: **September · November · February · April** — "Second Monday of the month". Footer line: venue + dress code. |
| `src/components/Officers.js` | **delete** | Names are out of date. |
| `src/components/Card.js` | **delete** | Bespoke officer card no longer used. |
| `src/components/MyCarousel.js` (antd Carousel) | **delete or repurpose** | The redesign uses a heritage banner (full-bleed Spitfire) instead. Keep the photo, lose the carousel. |
| `src/components/Contact.js` | `src/components/Contact.js` (rewritten) | **No form.** Three role-only contact blocks + a single CTA "Email the Lodge Secretary" → `mailto:` of choice (ask the client; until known, link to a generic alias). |
| `src/components/YoungMasons.js` | `src/components/YoungMasons.js` or merge into Values/About | Keep copy. |
| `src/components/MyFooter.js` | `src/components/Footer.js` (rewritten) | Three-column footer: brand block, navigation, affiliations + privacy link. Keep all affiliation logos. |
| `src/components/Blog.js` (antd Menu/Layout) | `src/components/Blog.js` (native list + article view) | Two-pane: sticky list of articles on the left, article body on the right. Three articles preserved: RoadToFM, CharityBowl, TheRAF. |
| `src/components/blogs/RoadToFM.js`, `CharityBowl.js`, `TheRAF.js` | unchanged JSX, restyled via `.blog-article` class | **Do not edit the prose.** Replace antd `<Image>` with native `<img>` and add `loading="lazy"`. |
| `src/components/Privacy.js` | unchanged content | Restyle with `.section` wrapper and `.container`. |
| `src/components/constants.js` | keep | Section IDs remain. |

---

## 6. Page sections, in order

Use this exact order on the home view. Each `<section>` gets an `id` matching the nav constants. The redesign's `App.jsx` shows the canonical order.

1. **Hero** (`#home`, `.hero`, dark) — motto, h1 with `<em>Royal Air Force</em>` gilded, lead paragraph, two CTAs, meta strip (Founded · Meets · Province), framed crest panel on the right with the lodge logo at 88% width sitting in the upper portion of the frame (top-aligned grid with 10% top-padding).
2. **About** (`#about`, paper) — "An RAF lodge with an open door." Preserve the founding history paragraph verbatim, including the `<em>Tirpitz</em>` reference (which now renders upright — italics are disabled site-wide).
3. **Values** (`#values`, paper-2) — four cards: Brotherly Love, Relief, Truth, and a Service-specific value. Each card has a small mono numeral, display title, body line of original-style masonic copy.
4. **Heritage banner** (full-bleed Spitfire) — image `object-position: center 50%`, bottom-aligned overlay with: gold mono motto "— Per Ardua ad Astra —", a single display line, mono caption "Spitfire TD314 · P-FX over the Warwickshire countryside". Text-shadow on all three for legibility.
5. **The path from interest to initiation** (paper-2, split layout) — left: eyebrow/heading/lede + intro pack link; right: numbered `JoinSteps` (Make an enquiry → Meet a member → Petition to join → Initiation). Pull every step caption from the original "Becoming a Mason" copy if present; otherwise write four lines in the lodge's measured register.
6. **Meetings** (`#meetings`, paper) — four-card grid of months + venue footer. **No calendar.**
7. **FAQ** (`#faq`, paper-2) — `<details>` accordion. Questions preserved from the original FAQ where they exist; new ones must be answered factually only.
8. **Stories** (`#blog`, paper-2) — teaser card list pointing to the Blog view. Toggleable via the Tweaks panel.
9. **Contact** (`#contact`, dark) — three rows (Secretary / Worshipful Master / Treasurer), role-only, plus a single mailto button. **No form. No officer names.**
10. **Footer** — affiliations row (UGLE, Provincial Grand Lodge of Warwickshire, etc.), nav, privacy link.

---

## 7. Heritage banner (Spitfire) — exact spec

```css
.heritage-banner { height: clamp(360px, 56vh, 620px); overflow: hidden; }
.heritage-banner img { object-fit: cover; object-position: center 50%; }
.heritage-banner__overlay { background: linear-gradient(180deg, rgba(0,29,61,.25) 0%, rgba(0,29,61,0) 35%, rgba(0,29,61,.45) 60%, rgba(0,29,61,.85) 85%, rgba(0,29,61,.96) 100%); }
.heritage-banner__motto { color: #f0d488; text-shadow: 0 1px 2px rgba(0,20,45,.9); }
```

Copy `public/images/spitfire.jpg` from the redesign project.

---

## 8. Brand / header

- Crest from `public/images/raf9456logo.png` (the full crest, not the cropped mini variant), 56×56 in the header, 44×44 below 520px viewport.
- Wordmark: `RAF Lodge 9456` on one line (`white-space: nowrap`), `WARWICKSHIRE` underneath in gold-deep mono caps.
- Sticky header with `backdrop-filter`. Border-bottom in `--ink-line`.

---

## 9. Tweaks panel (optional but recommended)

The redesign exposes a drag-and-drop "Tweaks" panel powered by `tweaks-panel.jsx`. In the production migration, **decide whether to ship it**. Options:

- **Ship it** — port `tweaks-panel.jsx` as `src/components/TweaksPanel/` (it's already framework-agnostic React). Useful for client-side preview during stakeholder review.
- **Strip it** — pick the final values (Heritage + Royal blue + Classical font pair) and hard-code them. Remove the panel and the `data-theme` / `data-fonts` / `data-hero-bg` attributes from `<html>`.

Default to **strip** for production unless the client requests otherwise.

---

## 10. Accessibility checklist (verify before PR)

- [ ] Skip-link present and visible on focus.
- [ ] Every interactive element keyboard-reachable; visible `:focus-visible` ring on gold (`outline: 2px solid var(--gold)`).
- [ ] `aria-current="page"` on active nav; `aria-pressed` on text-size buttons; `aria-expanded` on FAQ `<summary>` (browser handles this for `<details>`).
- [ ] Heading order monotonic per section.
- [ ] All images have meaningful `alt`. Decorative crests `alt=""`.
- [ ] Colour contrast: body text ≥ 7:1 on paper; headings on royal blue ≥ 4.5:1 with the brighter gold.
- [ ] Default text size = Medium (1.15× of 17px = ~19.5px base). Verify by opening the page and inspecting `html`'s computed `font-size`.
- [ ] `prefers-reduced-motion: reduce` should disable card hover translations.

---

## 11. Out of scope / do not do

- Do not introduce TypeScript.
- Do not add a CMS, MDX, or markdown-loader.
- Do not add analytics, cookie banners, or third-party widgets.
- Do not change the deployed URL or hosting setup.
- Do not change blog article wording — only their visual container.
- Do not add officer photos or invent officer biographies.

---

## 12. Acceptance criteria

The migrated site, served from the existing CRA dev server, must:

1. Render the home page with all 10 sections in the order above.
2. Pass Lighthouse Accessibility ≥ 95 on a desktop run.
3. Reflow cleanly at 360px, 768px, 1024px, 1440px.
4. Have zero `antd` imports left in the tree.
5. Persist a text-size choice across reloads.
6. Show the RAF Royal Blue (`#0F2E5C`) as the hero background by default.
7. Have **no** officer names, **no** "Send us a message" form, **no** Enquire button, **no** calendar UI.
8. Preserve every word of the original About, FAQ, blog and Privacy copy.

---

## 13. Reference files

The redesign that this brief is derived from lives in the sibling project. The canonical files to port from:

- `RAF Lodge 9456.html` — the shell + Google Fonts + EDITMODE markers + `<div id="app">` mount.
- `site.css` — every design token, every layout, every responsive breakpoint.
- `nav.jsx` — `Header`, `Logo`, `TextSizeControl`, mobile drawer, scroll-spy.
- `sections-1.jsx` — `Hero`, `About`, `Values`.
- `sections-2.jsx` — `JoinSteps`, `Meetings` (4-card grid, no calendar), and accessory components.
- `sections-3.jsx` — `FAQ`, `Contact` (role-only, no form), `Footer`.
- `blog.jsx` — blog list/article switcher and the three article components.
- `app.jsx` — view router, theme/fonts/hero-bg attribute application, Tweaks panel wiring.

Treat these as **specifications**. The CRA migration must produce equivalent DOM and identical visual output, not a literal source copy.
