# Royal Gujarati Wedding Invitation — Technical Breakdown & Full-Stack Architecture

> Complete component audit, feature specification, design system reference, and recommended **frontend + backend** architecture derived from inspecting **[https://ourwedding15.onrender.com/](https://ourwedding15.onrender.com/)** (*Pooja ❤️ Dhruv — Wedding Invitation, 15 Feb 2027*).

---

## Table of Contents

1. [Project Overview & Detected Tech Stack](#1-project-overview--detected-tech-stack)
2. [Website Metadata & External Assets](#2-website-metadata--external-assets)
3. [Design System (Colors, Typography, Patterns & Animations)](#3-design-system-colors-typography-patterns--animations)
4. [Complete Feature & Component Breakdown](#4-complete-feature--component-breakdown)
   - [4.1 Root App & State Orchestration](#41-root-app--state-orchestration)
   - [4.2 Reusable UI, Motion & Ornamental Components](#42-reusable-ui-motion--ornamental-components)
   - [4.3 Welcome / Opening Gate Screen](#43-welcome--opening-gate-screen)
   - [4.4 Sticky Navigation Bar & Mobile Drawer](#44-sticky-navigation-bar--mobile-drawer)
   - [4.5 Hero Section & Live Countdown Timer](#45-hero-section--live-countdown-timer)
   - [4.6 Wedding Schedule / Events Section & `.ics` Calendar Export](#46-wedding-schedule--events-section--ics-calendar-export)
   - [4.7 Couple Photo Gallery & Fullscreen Lightbox](#47-couple-photo-gallery--fullscreen-lightbox)
   - [4.8 Families & Blessings Section](#48-families--blessings-section)
   - [4.9 Venue Guide, Live Google Maps & Travel Tips](#49-venue-guide-live-google-maps--travel-tips)
   - [4.10 RSVP Form & Current Response Handling](#410-rsvp-form--current-response-handling)
   - [4.11 Contacts & Share Hub](#411-contacts--share-hub)
   - [4.12 Floating Music Player](#412-floating-music-player)
   - [4.13 QR Code Modal](#413-qr-code-modal)
   - [4.14 Print / PDF Wedding Card View](#414-print--pdf-wedding-card-view)
   - [4.15 Footer](#415-footer)
5. [Multilingual (i18n) System](#5-multilingual-i18n-system)
6. [Complete Data Inventory (Events, Venues, Gallery, Contacts, Music)](#6-complete-data-inventory)
7. [Icons Used (Lucide React — 38 Icons)](#7-icons-used-lucide-react--38-icons)
8. [Current Implementation Gaps & Improvement Opportunities](#8-current-implementation-gaps--improvement-opportunities)
9. [Recommended Full-Stack File Structure](#9-recommended-full-stack-file-structure)
   - [9.1 Frontend Architecture (`frontend/`)](#91-frontend-architecture-frontend)
   - [9.2 Backend Architecture (`backend/`)](#92-backend-architecture-backend)
10. [Backend Design for RSVP Response Handling & Storage](#10-backend-design-for-rsvp-response-handling--storage)
    - [10.1 Database Schema (PostgreSQL + Prisma)](#101-database-schema-postgresql--prisma)
    - [10.2 REST API Endpoints](#102-rest-api-endpoints)
    - [10.3 Request / Response Payload Contracts](#103-request--response-payload-contracts)
    - [10.4 Validation, Security & Reliability Checklist](#104-validation-security--reliability-checklist)
    - [10.5 Frontend-to-Backend Integration Flow](#105-frontend-to-backend-integration-flow)
11. [Environment Variables & Deployment Guide](#11-environment-variables--deployment-guide)

---

## 1. Project Overview & Detected Tech Stack

The live site is a **single-page, trilingual, animated digital wedding invitation** deployed as a Vite-bundled static React application on Render.

| Layer | Technology Detected in Live Bundle | Notes |
| --- | --- | --- |
| **UI Framework** | React `19.3.1` (`react`, `react-dom/client`) | Mounted via `createRoot` inside `React.StrictMode` at `#root`. |
| **Build Tool** | Vite | Outputs a single CSS (`./assets/wedding-app.css`, ~7.2 KB) and single JS bundle (`./assets/wedding-app.js`, ~530 KB). |
| **Animations** | Framer Motion (`MotionConfig`, `AnimatePresence`, `motion`, `useScroll`, `useSpring`, `useTransform`, `layoutId`) | Respects user preference via `<MotionConfig reducedMotion="user">`. |
| **Icons** | `lucide-react` | 38 tree-shaken SVG icons bundled inline. |
| **Celebration Effects** | `canvas-confetti` | Triggered on opening the invitation (`90` particles) and submitting an RSVP (`75` particles). |
| **QR Generation** | `qrcode.react` (`QRCodeSVG` / `QRCodeCanvas`, backed by Nayuki `QrCode`) | Encodes the site URL client-side with ECC level `M`. |
| **Styling** | Custom Vanilla CSS + React inline `style` objects | **No Tailwind CSS / Bootstrap.** Uses CSS custom properties, inline SVG data-URI textures, keyframes, and `@media print` rules. |
| **Maps** | Google Maps Embed `<iframe>` + Search deep links | No API key required. |
| **Calendar Export** | Client-side RFC 5545 `.ics` Blob generator | Downloads timezone-aware (`Asia/Kolkata`) events directly in browser. |
| **Audio** | Native HTML5 `<audio>` element | Loops local MP3 files with volume `0.65` and track switching. |
| **Storage (Current)** | `localStorage` (`dhruv_pooja_rsvp_v1`) | **Frontend-only!** No backend API calls (`fetch` / `XMLHttpRequest` are absent). |
| **Response Sharing (Current)** | WhatsApp deep link (`https://wa.me/...`) | Pre-fills RSVP summary text and opens WhatsApp chat with the bride's family number. |

---

## 2. Website Metadata & External Assets

### HTML Metadata (`index.html`)
- **Language:** `<html lang="en">`
- **Viewport:** `width=device-width, initial-scale=1.0`
- **Title:** `Pooja ❤️ Dhruv | Wedding Invitation — 15 Feb 2027`
- **Description:** `With the blessings of our families, we joyfully invite you to celebrate the wedding of Pooja DipakKumar Gajjar and Dhruv RupeshKumar Bhutwala on 15 February 2027 at Vaidehi Farm, Katargam, Surat.`
- **Open Graph:**
  - `og:title`: `Pooja ❤️ Dhruv — Wedding Invitation`
  - `og:description`: `Join us on 15 February 2027 · 8:00 PM at Vaidehi Farm, Katargam, Surat.`
- **Preconnects:** `https://fonts.googleapis.com` and `https://fonts.gstatic.com` (`crossorigin`)
- **App Assets:** `./assets/wedding-app.css`, `./assets/wedding-app.js` (`defer`)

### Google Fonts Loaded
1. `Playfair Display` (weights: `500, 600, 700`, italic `500`) — Display headings
2. `Cormorant Garamond` (weights: `500, 600, 700`, italic `500, 600`) — Italic quotes & secondary serif
3. `Plus Jakarta Sans` (weights: `400, 500, 600, 700`) — Primary body / UI sans-serif
4. `Noto Sans Gujarati` (weights: `400, 500, 600, 700`) — Gujarati (`gu`) script rendering
5. `Noto Sans Devanagari` (weights: `400, 500, 600, 700`) — Hindi (`hi`) script rendering

### Relative Media Assets Referenced
- **Photos (5):** `./images/couple/couple-1.jpg` through `./images/couple/couple-5.jpg`
- **Audio (2):**
  - `./music/wedding-theme.mp3` — *"Jalandhar"* by Kevin MacLeod (CC BY 4.0) — label: *Royal Sitar Beats*
  - `./music/royal-melody.mp3` — *"Dhaka"* by Kevin MacLeod (CC BY 4.0) — label: *Dilruba Romance*

---

## 3. Design System (Colors, Typography, Patterns & Animations)

### CSS Custom Properties (`:root`)
| Token Group | Variable | Value | Usage |
| --- | --- | --- | --- |
| **Maroon** | `--maroon-950` | `#1e0206` | Deepest frame / image backdrop |
| | `--maroon-900` | `#36050b` | Countdown tiles, dark gradient stops |
| | `--maroon-800` | `#520813` | Outline button ink, badges |
| | `--maroon-700` | `#700e1d` | Primary buttons, eyebrow labels |
| | `--maroon-600` | `#91192b` | Hover accent, mantra text |
| **Gold** | `--gold-700` | `#8a620d` | Deep gold accent |
| | `--gold-600` | `#b5861e` | Icons, borders |
| | `--gold-500` | `#d1a134` | Dividers, scrollbar, corner ornaments |
| | `--gold-400` | `#e5c163` | Shimmer highlight |
| | `--gold-300` | `#f2da92` | Light-on-dark borders/icons |
| | `--gold-200` | `#faefc9` | Light gold text on velvet |
| **Ivory** | `--ivory-50` | `#fffdf9` | Card surfaces, inputs |
| | `--ivory-100` | `#fcf5e6` | Page base background |
| | `--ivory-200` | `#f4e4c7` | Scrollbar track, soft tint |
| | `--ivory-300` | `#e7ce9f` | Borders / dividers |
| **Ink** | `--ink-900` | `#261210` | Primary body copy |
| | `--ink-700` | `#513531` | Secondary body copy |
| | `--ink-500` | `#7c5c56` | Hints & muted labels |
| **Elevation** | `--shadow-royal` | `0 24px 60px #26040924, 0 6px 18px #b5861e1a` | Light cards |
| | `--shadow-gold` | `0 14px 36px #b5861e52` | Gold CTAs |
| **Radius** | `--radius-xl` / `--radius-lg` | `28px` / `18px` | Cards & panels |

### Background Texture Classes (Inline SVG Data URIs)
- `.bg-royal-pattern` — Ivory `#fcf5e6` base with warm gold/maroon radial washes and a repeating 60×60 diamond-and-circle SVG filigree grid (used on Hero, Gallery, RSVP).
- `.bg-silk-champagne` — Champagne `#f8ecd5` base with soft highlights and a repeating 48×48 dashed lotus/star SVG pattern (used on Events, Venue, Contact).
- `.bg-maroon-velvet` — Dark velvet `#270308` base with crimson spotlight radial gradient and repeating 64×64 gold geometric SVG pattern (used on Welcome Screen, Grand Wedding Event Card, Family, Footer).

### Reusable CSS Utility Classes
- `.gold-gradient-text` — Animated metallic gold clipped gradient text (`6.5s` shimmer loop).
- `.gold-btn`, `.maroon-btn`, `.outline-gold-btn` — Branded CTA button styles with diagonal light-sheen sweep on hover (`::after` pseudo-element skewed `-22deg`).
- `.royal-sheen` — Hover shimmer sweep applied to cards and photo frames.
- `.royal-card` & `.royal-card-inner-frame` — Frosted ivory card with inset gold hairline inner frame (`inset: 9px`).
- `.glass-velvet-card` — Translucent glassmorphism card (`backdrop-filter: blur(14px)`) for dark maroon sections.
- `.section-container` — Centered `1180px` max-width container (`5.25rem 1.25rem` padding; `3.75rem 1rem` on `<= 640px`).
- `.events-royal-grid` — Single-column on mobile, 2-column grid at `>= 820px`.
- `.gallery-bento-grid` / `.gallery-bento-featured` — 1-col mobile, 2-col at `>= 640px`, 3-col at `>= 980px` where the first photo spans 2×2.
- `.print-only-card` / `.no-print` — Swaps the entire interactive site with a clean single-page printable card under `@media print`.
- Custom styled WebKit scrollbar (`9px` wide, gold-to-maroon gradient thumb).

### CSS `@keyframes` Animations
| Name | Effect | Used On |
| --- | --- | --- |
| `gold-shimmer` | Animates gradient background position `0% -> 200%` | `.gold-gradient-text` |
| `slow-spin` | Full 360° rotation (`75s` linear infinite) | Mandala watermarks |
| `float-petal` | Falls `-10vh -> 108vh` with horizontal drift & 320° spin | Welcome screen petals (`.petal`) |
| `pulse-glow` | Expanding gold halo ring (`2.6s` infinite) | "Open Invitation" CTA |
| `eq-bar` | Vertical scale bounce (`0.35 <-> 1`, `0.85s`) | Music player equalizer bars |

### Framer Motion Physics Defaults
- **Signature Royal Easing Curve:** `[0.22, 1, 0.36, 1]` (smooth decelerating expo-like ease)
- **Scroll Viewport Trigger:** `{ once: true, amount: 0.16 }`
- **Shared-element `layoutId` pills:** `welcomeLangPill`, `navLangPill`, `activeNavIndicator`, `galleryFilterPill`

---

## 4. Complete Feature & Component Breakdown

### 4.1 Root App & State Orchestration
- Wraps tree in `<MotionConfig reducedMotion="user">` and `<AnimatePresence mode="wait">`.
- Manages 4 top-level states:
  - `entered` (`boolean`) — Toggles between `WelcomeScreen` and main invitation layout.
  - `lang` (`'en' | 'gu' | 'hi'`) — Global language code synced across all sections, modals, and the printable card.
  - `isPlaying` (`boolean`) — Background music play/pause state (auto-enabled on clicking "Open Invitation").
  - `qrOpen` (`boolean`) — Controls `QrCodeModal`.
- `handleEnter()` unlocks main view, starts music, fires confetti burst (`particleCount: 90, spread: 80, origin: { y: 0.58 }`), and jumps scroll to top.
- `handlePrint()` triggers `window.print()`.

### 4.2 Reusable UI, Motion & Ornamental Components
| Component | Purpose & Behavior |
| --- | --- |
| `SectionHeading` | Animated lotus SVG crest, uppercase eyebrow pill with flanking gold dots, display `<h2>` (metallic gradient on dark variant), `OrnamentalDivider`, and italic serif subtitle. |
| `OrnamentalDivider` | Two gold hairlines expanding outward (`scaleX: 0 -> 1`) around a centered lotus/diamond SVG. |
| `MandalaWatermark` | Slowly spinning 12-petal radial SVG mandala with dashed/solid concentric rings; accepts `size`, `opacity`, `color`. |
| `CornerOrnament` | Decorative L-shaped double-border corner flourish with dot accent; rotated automatically for `top-left`, `top-right`, `bottom-right`, `bottom-left`. |
| `Reveal` | Declarative scroll-reveal wrapper (`fadeUp`, `fadeDown`, `fadeLeft`, `fadeRight`, `scaleIn`). |
| `ScrollProgressBar` | Fixed `3px` top gold progress bar driven by `useScroll` + `useSpring`. |
| `GoldenParticles` | 9 ambient glowing dust particles bobbing/fading infinitely across dark maroon sections. |

### 4.3 Welcome / Opening Gate Screen
- Full-viewport (`100vh`) velvet curtain gating the invitation (ensures user gesture unlocks audio autoplay in browsers).
- **Background layers:** Ken Burns slowly zooming `couple-1.jpg` (blurred & tinted), `GoldenParticles`, 7 CSS-falling marigold/gold petals, centered `650px` rotating mandala.
- **Foreground glassmorphic card:** Inner gold hairline frame, 4 corner ornaments, animated language switcher (`English | ગુજરાતી | हिंदी`), Ganesha mantra framed by crown icons, subtitle, circular portrait surrounded by two counter-rotating dashed/dotted rings (`26s` and `40s`), animated pulsing heart between bride & groom short names, date & venue pills, pulsing gold **Open Invitation** button, and audio hint text.

### 4.4 Sticky Navigation Bar & Mobile Drawer
- Sticky frosted maroon bar that deepens opacity and adds shadow once `window.scrollY > 36`.
- Embedded `ScrollProgressBar` along its top edge.
- **Brand mark:** Circular `P&D` monogram, couple name, `15 · 02 · 2027` subtitle (scrolls smoothly to `#home`).
- **Desktop nav (`>= 960px`):** 7 smooth-scroll buttons (`Home`, `Events`, `Gallery`, `Family`, `Venue`, `RSVP`, `Contact`) with `IntersectionObserver` scroll-spy (`rootMargin: '-38% 0px -52% 0px'`) and spring-animated `layoutId` active gold pill.
- **Right controls:** Compact language switcher (`EN | ગુજ | हिं`), desktop QR modal button, desktop PDF/Print button, and mobile hamburger button (`< 960px`).
- **Mobile drawer:** Collapsible Framer Motion panel containing a 2-column grid of all 7 section links plus QR Pass and PDF buttons.

### 4.5 Hero Section & Live Countdown Timer
- Scroll-linked parallax (`useScroll` + `useTransform`) on two corner mandalas and the hero photo frame.
- **Left column:** Arch-shaped (`225px 225px 30px 30px`) gold-framed `couple-1.jpg` portrait with ambient radial glow, dark caption scrim, top-left floating rotating `15 · FEB · 2027` crown badge, and bottom-right floating tilted `couple-2.jpg` thumbnail (`116×116`).
- **Right column:** *Shubh Vivah · Save The Date* pill, mantra, Bride & Groom full names with parent names, dark maroon `Weds` heart badge, ornamental divider, quoted invitation card with corner ornaments and date/venue strip, live **`CountdownTimer`**, and 4 CTA buttons (**View Functions**, **Confirm RSVP**, **Download / Print Card**, **QR Pass**).
- **`CountdownTimer`:** Targets `2027-02-15T20:00:00+05:30`, ticks every second, renders 4 maroon-and-gold tiles (`Days`, `Hours`, `Minutes`, `Seconds`) with `AnimatePresence mode="popLayout"` rolling digit animations. Switches to a localized celebration banner once the target time passes.

### 4.6 Wedding Schedule / Events Section & `.ics` Calendar Export
- **Interactive quick-jump timeline bar:** Horizontal pill sequence of all 4 ceremonies connected by `ArrowRight` icons. Clicking any pill smooth-scrolls to its card and highlights it with a pulsing border for `2.2s`.
- **2-column `.events-royal-grid` of `EventCard`s:** Each ceremony has its own color theme (`amber`, `rose`, `emerald`, `maroon`). The main wedding ceremony uses the dark maroon velvet grand card style with a gold `Shubh Vivah` crown badge.
- Each card contains: themed gradient header with mandala watermark + curved bottom SVG cutout, sequence pill (`01 · Saturday`), hover-animated icon circle, title/date/time, italicized description quote, detail box (Date & Day, Timing, Venue & Address, Dress Code), **Directions** link (Google Maps), and **Add to Calendar** button.
- **`.ics` Generator (`downloadIcsFile`):** Builds an RFC 5545 `VCALENDAR` / `VEVENT` file with `TZID=Asia/Kolkata` and triggers download as `Pooja-Dhruv-<eventId>.ics`.

### 4.7 Couple Photo Gallery & Fullscreen Lightbox
- **Category Filter Tabs:** `All Photos`, `Couple Portraits`, `Pre-Wedding`, `Candid Moments` with Framer Motion `layoutId="galleryFilterPill"`.
- **Adaptive Grid:** Uses the asymmetric `.gallery-bento-grid` (first image featured 2×2 with a `Featured` sparkle pill) when viewing `All Photos` (5 images), and switches to a centered auto-fit grid for filtered views.
- **Photo Cards:** Lazy-loaded images (`objectPosition: center top`), zoom-on-hover (`scale(1.07)`), inner gold frame, top-left corner flourish, expand icon badge, and gradient scrim caption.
- **Fullscreen Lightbox Modal:** `role="dialog"`, `aria-modal="true"`, blurred dark backdrop, keyboard navigation (`Escape`, `ArrowLeft`, `ArrowRight`), animated crossfade image transition, prev/next circular buttons, caption with counter (`(1 / 5)`), and clickable thumbnail strip.

### 4.8 Families & Blessings Section
- Dark velvet section with `GoldenParticles`.
- Two glass-velvet cards side-by-side (`fadeLeft` / `fadeRight` reveal): **Gajjar Family (Bride's Family)** with `couple-5.jpg` portrait and **Bhutwala Family (Groom's Family)** with `couple-3.jpg` portrait, each listing father & mother names.
- Centered glass-velvet **Warm Welcome & Blessing** card with a pulsing heart icon.

### 4.9 Venue Guide, Live Google Maps & Travel Tips
- Two selectable royal cards (**Vaidehi Farm** — *Main Wedding Venue* and **Mahidharpura Maniyara Sheri Khacho** — *Pre-Wedding Venue*), accessible via click or keyboard (`Enter` / `Space`).
- Active card updates highlight styling and swaps the embedded Google Maps `<iframe>` smoothly via `AnimatePresence`.
- Includes complete localized addresses, parking notes, external **Get Directions on Google Maps** buttons, and a **Travel & Hospitality Tips** list with approximate driving times from Surat Railway Station (~20 min / ~10 min) and Surat International Airport STV (~35 min).

### 4.10 RSVP Form & Current Response Handling
- **Current Storage:** Strictly client-side in `localStorage` under key `dhruv_pooja_rsvp_v1` — **no server persistence exists yet.**
- **Form Fields:**
  1. `name` (`text`, required) — Guest Full Name
  2. `phone` (`tel`, required) — Mobile Number (validated client-side: stripped digits length `>= 10`)
  3. `attending` (radio-styled button group: `'yes'` | `'no'`) — Joyfully Attending / Regretfully Unable to Attend
  4. `guests` (`select`, options: `1`, `2`, `3`, `4`, `5`, `6`, `7`, `8+`) — *Conditionally shown only when `attending === 'yes'`*
  5. `functions` (`checkbox[]`, options: `haldi`, `garba`, `saatak`, `wedding`, all pre-checked) — *Conditionally shown only when `attending === 'yes'`*
  6. `message` (`textarea`, 3 rows, optional) — Blessings / Special Message
- **On Submit:**
  - Saves `{ name, phone, guests, attending, functions, message, submittedAt }` to `localStorage`.
  - Fires celebratory `canvas-confetti` burst (`75` particles).
  - Transitions via `AnimatePresence` to a confirmation summary card featuring:
    - Animated green checkmark badge
    - Submitted details recap
    - **Send RSVP on WhatsApp** button (`https://wa.me/919328827474?text=...` with formatted Markdown summary)
    - **Update Response** button (re-populates the form with previous values for editing)

### 4.11 Contacts & Share Hub
- Two family contact cards (**Bride Family — Dipak Gajjar & Family**, **Groom Family — Rupesh Bhutwala & Family**) with direct `tel:+91...` **Call** and `https://wa.me/...` **WhatsApp** buttons.
- **Share This Invitation Card:**
  - **Share on WhatsApp** (opens pre-formatted invite message + `window.location.href`)
  - **Copy Invite Link** (Clipboard API with `Link Copied!` checkmark feedback lasting `2.5s`)
  - **Show QR Code** (opens `QrCodeModal`)
  - **Print / Save PDF Invite** (triggers `window.print()`)

### 4.12 Floating Music Player
- Fixed bottom-right (`bottom: 1.25rem; right: 1.25rem`) pill control.
- Contains `<audio loop preload="auto">` at `0.65` volume.
- Toggle play/pause with volume icon & animated 3-bar CSS equalizer (`.eq-bar`) while playing.
- Dedicated next-track button (`SkipForward`) cycling between *Royal Sitar Beats* (`wedding-theme.mp3`) and *Dilruba Romance* (`royal-melody.mp3`).
- Automatically hides when printing (`.no-print`).

### 4.13 QR Code Modal
- Backdrop-blurred dialog containing a `180×180` maroon (`#460710`) `QRCodeSVG` (`level="M"`) encoding `window.location.href` (SSR fallback: `https://pooja-dhruv-wedding.vercel.app`).
- Shows the encoded URL and a **Share on WhatsApp** action button.

### 4.14 Print / PDF Wedding Card View
- Hidden on screen (`.print-only-card { display: none; }`) and exclusively displayed during print (`@media print`).
- Renders a clean, double-gold-bordered invitation card with mantra, couple names, parents, quote, a 4-row schedule table (title, venue, date, time), main venue address, and both family contact numbers — localized in the user's selected language.

### 4.15 Footer
- Dark velvet footer with `GoldenParticles`, mantra, `Thank You ❤️` metallic gold title, divider, warm sign-off, **Back to Top** smooth scroll button, couple/date credit (`Crafted with ♥ for Surat`), and Creative Commons attribution for Kevin MacLeod music.

---

## 5. Multilingual (i18n) System

Every visible section supports instant live switching between **3 languages** with matching Google Fonts:

| Code | Label | Short | Font Fallback |
| --- | --- | --- | --- |
| `en` | English | `EN` | `Plus Jakarta Sans` / `Playfair Display` |
| `gu` | ગુજરાતી | `ગુજ` | `Noto Sans Gujarati` |
| `hi` | हिंदी | `हिं` | `Noto Sans Devanagari` |

Localized dictionaries cover: `mantra`, names/parents, `welcome`, `nav`, `home`, `events`, `gallery`, `family`, `venue`, `rsvp`, `contact`, `thankYou`, `music`, and `qrModal`, plus localized fields on `EVENTS`, `VENUES`, `GALLERY_PHOTOS`, `FAMILY_CONTACTS`, and `MUSIC_TRACKS`.

---

## 6. Complete Data Inventory

### Ceremonies & Schedule
| # | ID | Date & Day | Time | Venue | Accent | Dress Code (EN) |
| --- | --- | --- | --- | --- | --- | --- |
| 01 | `haldi` | 13 Feb 2027 (Saturday) | 10:00 AM – 1:00 PM | Mahidharpura Maniyara Sheri Khacho | Amber | Shades of Yellow & Ivory Traditional |
| 02 | `garba` | 13 Feb 2027 (Saturday) | 8:00 PM onwards | Mahidharpura Maniyara Sheri Khacho | Rose | Vibrant Chaniya Choli, Kurta & Festive Ethnic |
| 03 | `saatak` | 15 Feb 2027 (Monday) | 10:00 AM – 1:00 PM | Vaidehi Farm | Emerald | Pastel & Gold Gujarati Traditional |
| 04 | `wedding` | 15 Feb 2027 (Monday) | 8:00 PM onwards | Vaidehi Farm | Maroon *(Grand)* | Royal Indian Wedding Attire (Saree / Sherwani) |

### Venues
1. **Vaidehi Farm** *(Main Wedding Venue)* — Opposite Kiran Classic Towers / Kiran Homes, 1, Kiran Cross Rd, Nani Ved, Katargam, Surat, Gujarat 395004
2. **Mahidharpura Maniyara Sheri Khacho** *(Pre-Wedding Venue)* — Mahidharpura Maniyara Sheri Khacho, Mahidharpura, Surat, Gujarat 395003

### Couple & Family Contacts
- **Bride:** Pooja DipakKumar Gajjar *(d/o Shri DipakKumar Gajjar & Smt. KajalBen Gajjar)* — Contact: **+91 93288 27474**
- **Groom:** Dhruv RupeshKumar Bhutwala *(s/o Shri RupeshKumar Bhutwala & Smt. ApexaBen Bhutwala)* — Contact: **+91 78747 01992**

### Photo Gallery Categories
- `couple-1.jpg` — `portraits` (*Featured 2×2 tile*)
- `couple-2.jpg` — `candid`
- `couple-3.jpg` — `prewedding`
- `couple-4.jpg` — `candid`
- `couple-5.jpg` — `prewedding`

---

## 7. Icons Used (`lucide-react` — 38 Icons)

```text
arrow-right, arrow-up, calendar, calendar-check, calendar-plus, camera, car,
check, chevron-left, chevron-right, circle-check, clock, copy, crown, disc-3,
eighth-notes, globe, heart, map-pin, maximize-2, menu, message-circle,
navigation, pen-line, phone, printer, qr-code, send, share-2, shirt,
skip-forward, sparkles, sun, tram-front, users, volume-2, volume-x, x
```

---

## 8. Current Implementation Gaps & Improvement Opportunities

1. **No Backend / Centralized RSVP Storage:** Guest responses only persist inside the guest's own browser (`localStorage`). The families cannot view headcounts per ceremony, dietary needs, or blessings unless guests manually click *Send RSVP on WhatsApp*.
2. **Unused QR Modal Features:** The i18n dictionary already includes keys for `tabVenue`, `tabDetails`, `tabWebsite`, `localWarning`, `urlPlaceholder`, `saveUrl`, and `downloadPng`, but `QrCodeModal` currently renders only a single URL QR without tabs or PNG download.
3. **Stale Fallback URL:** `QrCodeModal` falls back to `https://pooja-dhruv-wedding.vercel.app` even though the app is deployed on Render.
4. **Hardcoded English Strings:** Minor labels (`Featured` badge in gallery, `Shubh Vivah` badge on main event card, `Crafted with ♥ for Surat` footer text, and the Vaidehi Farm address inside `PrintableCard`) bypass the i18n dictionary.
5. **Single WhatsApp Recipient:** RSVP confirmation sends only to the bride's family number (`9328827474`); supporting side selection (`bride` / `groom`) lets guests notify their host family directly.
6. **Public Blessings / Wishes Wall:** Guest messages collected in the RSVP form could optionally be moderated and displayed in a public Guestbook section.
7. **No Admin Dashboard:** Hosts need a password-protected view with event-wise headcount summaries, search/filter, duplicate detection, and CSV/Excel export for catering & seating.
8. **Static Event Data:** Moving wedding events, venues, gallery items, and contacts to config/JSON (or a DB-backed API) makes the project reusable for future wedding clients.
9. **Missing `favicon` & `og:image`:** Adding a custom favicon and Open Graph preview image improves WhatsApp/social link previews dramatically.

---

## 9. Recommended Full-Stack File Structure

A clean **monorepo** structure separating the Vite + React + TypeScript frontend from a Node.js + Express + Prisma + PostgreSQL backend (sharing Zod schemas/types if desired).

```text
royal-wedding-app/
├── README.md
├── package.json                         # Optional workspace scripts (dev, build, lint)
├── .gitignore
│
├── frontend/                            # React 19 + TypeScript + Vite
│   ├── index.html                       # Meta tags, OG tags, favicon, Google Fonts
│   ├── vite.config.ts
│   ├── tsconfig.json
│   ├── .env.example                     # VITE_API_BASE_URL, VITE_SITE_URL
│   ├── public/
│   │   ├── favicon.svg
│   │   ├── og-cover.jpg                 # Social / WhatsApp link preview image
│   │   ├── images/
│   │   │   └── couple/
│   │   │       ├── couple-1.jpg
│   │   │       ├── couple-2.jpg
│   │   │       ├── couple-3.jpg
│   │   │       ├── couple-4.jpg
│   │   │       └── couple-5.jpg
│   │   └── music/
│   │       ├── wedding-theme.mp3
│   │       └── royal-melody.mp3
│   └── src/
│       ├── main.tsx                     # React createRoot entry
│       ├── App.tsx                      # Root state, routes (/ & /admin), MotionConfig
│       ├── styles/
│       │   ├── tokens.css               # :root palette, shadows, radii, font stacks
│       │   ├── textures.css             # .bg-royal-pattern, .bg-silk-champagne, .bg-maroon-velvet
│       │   ├── animations.css           # @keyframes (shimmer, float-petal, eq-bar, pulse-glow)
│       │   ├── global.css               # Base rules, buttons, cards, responsive grids
│       │   └── print.css                # @media print rules (.print-only-card / .no-print)
│       ├── types/
│       │   ├── wedding.ts               # EventItem, Venue, GalleryPhoto, FamilyContact, Lang
│       │   └── rsvp.ts                  # RsvpPayload, RsvpRecord, RsvpStats, WishItem
│       ├── config/
│       │   └── site.ts                  # Wedding ISO date, site URL, audio tracks, feature flags
│       ├── data/
│       │   ├── events.ts                # Haldi, Garba, Saatak, Wedding + accent themes
│       │   ├── venues.ts                # Vaidehi Farm, Mahidharpura + map/embed URLs
│       │   ├── gallery.ts               # Photo metadata, categories, localized captions
│       │   ├── contacts.ts              # Bride & Groom family phone/WhatsApp info
│       │   └── i18n/
│       │       ├── index.ts             # Language registry & lookup helper
│       │       ├── en.ts
│       │       ├── gu.ts
│       │       └── hi.ts
│       ├── hooks/
│       │   ├── useCountdown.ts          # 1-second timer to wedding ISO timestamp
│       │   ├── useScrollSpy.ts          # IntersectionObserver active section tracker
│       │   ├── useAudioPlayer.ts        # Play/pause, loop, track switching, volume
│       │   ├── useLocalStorage.ts       # Cached guest RSVP token & language preference
│       │   └── useRsvp.ts               # Submit/update/lookup RSVP API state + fallback
│       ├── services/
│       │   ├── apiClient.ts             # Fetch wrapper with baseURL, timeout, error parsing
│       │   ├── rsvpService.ts           # POST / GET / PATCH /api/rsvps
│       │   ├── wishesService.ts         # GET / POST /api/wishes
│       │   └── adminService.ts          # Auth login, list RSVPs, stats, CSV download
│       ├── utils/
│       │   ├── calendar.ts              # RFC 5545 .ics Blob generator & downloader
│       │   ├── whatsapp.ts              # Build pre-filled WhatsApp RSVP & share links
│       │   ├── validation.ts            # Shared client-side form checks (phone, name)
│       │   └── confetti.ts              # Branded confetti burst presets
│       └── components/
│           ├── ui/                      # Design-system primitives
│           │   ├── SectionHeading.tsx
│           │   ├── OrnamentalDivider.tsx
│           │   ├── MandalaWatermark.tsx
│           │   ├── CornerOrnament.tsx
│           │   ├── GoldenParticles.tsx
│           │   ├── Reveal.tsx
│           │   └── ScrollProgressBar.tsx
│           ├── layout/
│           │   ├── Navbar.tsx
│           │   ├── MobileDrawer.tsx
│           │   ├── LanguageSwitcher.tsx
│           │   ├── Footer.tsx
│           │   └── MusicPlayer.tsx
│           ├── sections/
│           │   ├── WelcomeScreen.tsx
│           │   ├── HeroSection.tsx
│           │   ├── CountdownTimer.tsx
│           │   ├── EventsSection.tsx
│           │   ├── EventCard.tsx
│           │   ├── GallerySection.tsx
│           │   ├── PhotoGallery.tsx
│           │   ├── GalleryLightbox.tsx
│           │   ├── FamilySection.tsx
│           │   ├── VenueSection.tsx
│           │   ├── VenueGuide.tsx
│           │   ├── RsvpSection.tsx
│           │   ├── RsvpConfirmation.tsx
│           │   ├── WishesWall.tsx       # (Optional) Moderated guestbook wishes
│           │   └── ContactSection.tsx
│           ├── modals/
│           │   └── QrCodeModal.tsx      # Tabs: Venue Map, Wedding Info, Website + PNG download
│           ├── print/
│           │   └── PrintableCard.tsx
│           └── admin/                   # Protected /admin dashboard for host families
│               ├── AdminLogin.tsx
│               ├── AdminDashboard.tsx
│               ├── StatsOverview.tsx    # Total guests, per-event headcounts, declined
│               ├── RsvpTable.tsx        # Search, filter by event/status/side, edit/delete
│               └── ExportCsvButton.tsx
│
├── backend/                             # Node.js + Express + TypeScript + Prisma + PostgreSQL
│   ├── package.json
│   ├── tsconfig.json
│   ├── .env.example                     # DATABASE_URL, JWT_SECRET, ADMIN_PASSWORD_HASH, CORS_ORIGIN
│   ├── prisma/
│   │   ├── schema.prisma                # Models: Rsvp, Wish, AdminUser, NotificationLog
│   │   ├── migrations/
│   │   └── seed.ts                      # Seed initial admin user
│   └── src/
│       ├── server.ts                    # Entry point, graceful shutdown
│       ├── app.ts                       # Express setup, Helmet, CORS, rate limiters, routes
│       ├── config/
│       │   ├── env.ts                   # Zod-validated environment variables
│       │   └── database.ts              # Singleton PrismaClient
│       ├── routes/
│       │   ├── index.ts                 # Mounts /api/health, /api/rsvps, /api/wishes, /api/admin
│       │   ├── rsvp.routes.ts           # Public RSVP submit / lookup / update
│       │   ├── wishes.routes.ts         # Public approved wishes list & submit
│       │   └── admin.routes.ts          # Auth-protected host management & CSV export
│       ├── controllers/
│       │   ├── rsvp.controller.ts
│       │   ├── wishes.controller.ts
│       │   └── admin.controller.ts
│       ├── services/
│       │   ├── rsvp.service.ts          # Upsert logic, confirmation code generation, stats
│       │   ├── wishes.service.ts        # Moderation & public blessing listing
│       │   ├── notification.service.ts  # Email (Resend/Nodemailer) / WhatsApp webhook alerts
│       │   └── export.service.ts        # RFC 4180 CSV export stream builder
│       ├── repositories/
│       │   ├── rsvp.repository.ts       # Prisma queries isolated from business logic
│       │   └── wishes.repository.ts
│       ├── validators/
│       │   ├── rsvp.validator.ts        # Zod schemas for create/update/query
│       │   └── admin.validator.ts       # Login & filter schemas
│       ├── middlewares/
│       │   ├── validate.ts              # Request body/query/params Zod middleware
│       │   ├── auth.ts                  # JWT verification (HttpOnly cookie or Bearer)
│       │   ├── rateLimiter.ts           # IP-based spam protection
│       │   └── errorHandler.ts          # Centralized typed JSON error responses
│       └── utils/
│           ├── normalizePhone.ts        # Normalizes Indian mobile numbers (+91 / 10-digit)
│           ├── generateToken.ts         # Short confirmation code & edit lookup token
│           └── logger.ts                # Structured Pino/Winston logging
│
└── shared/                              # (Optional) Shared types & constants between FE & BE
    └── constants.ts                     # Valid eventIds, lang codes, max guest limits
```

> **Alternative Serverless Option:** If you prefer zero server maintenance, you can swap `backend/` with **Supabase** (Postgres + Row Level Security + Edge Functions) or **Firebase Firestore** while keeping the exact same `frontend/src/services/` interface.

---

## 10. Backend Design for RSVP Response Handling & Storage

### 10.1 Database Schema (PostgreSQL + Prisma)

```prisma
// backend/prisma/schema.prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum AttendingStatus {
  YES
  NO
}

enum FamilySide {
  BRIDE
  GROOM
  BOTH
}

enum LanguageCode {
  EN
  GU
  HI
}

model Rsvp {
  id               String          @id @default(cuid())
  confirmationCode String          @unique          // e.g., "PD-2027-4821"
  editToken        String          @unique          // Secret token so guest can update own RSVP
  name             String
  phone            String                           // Raw display format
  phoneNormalized  String          @unique          // Digits only (last 10) for upsert/dedupe
  attending        AttendingStatus
  guestsCount      Int             @default(1)      // 0 if NO, 1..20 if YES
  events           String[]                         // ["haldi", "garba", "saatak", "wedding"]
  familySide       FamilySide      @default(BOTH)
  language         LanguageCode    @default(EN)
  dietaryNotes     String?                          // Optional Jain / regular / allergy notes
  message          String?                          // Warm wishes / blessings
  isPublicWish     Boolean         @default(false)  // Approved to show on Wishes Wall
  source           String          @default("web")  // "web" | "qr" | "whatsapp"
  ipHash           String?                          // Hashed IP for abuse detection (privacy-safe)
  createdAt        DateTime        @default(now())
  updatedAt        DateTime        @updatedAt

  notifications    NotificationLog[]

  @@index([attending])
  @@index([familySide])
  @@index([createdAt])
}

model AdminUser {
  id           String   @id @default(cuid())
  email        String   @unique
  name         String
  passwordHash String
  role         String   @default("HOST")
  createdAt    DateTime @default(now())
}

model NotificationLog {
  id        String   @id @default(cuid())
  rsvpId    String
  rsvp      Rsvp     @relation(fields: [rsvpId], references: [id], onDelete: Cascade)
  channel   String                                  // "email" | "whatsapp" | "telegram"
  status    String                                  // "sent" | "failed"
  error     String?
  createdAt DateTime @default(now())
}
```

### 10.2 REST API Endpoints

#### Public Endpoints (Guest-facing)
| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Render health check & uptime ping (DB connectivity check). |
| `POST` | `/api/rsvps` | Create (or upsert by normalized phone) a guest RSVP; returns `confirmationCode` + `editToken`. |
| `GET` | `/api/rsvps/me?token=<editToken>` | Retrieve a guest's previously saved response for editing across devices. |
| `PATCH` | `/api/rsvps/:confirmationCode` | Update an existing RSVP (requires matching `editToken` header `x-edit-token`). |
| `GET` | `/api/wishes` | Fetch paginated **approved** guest blessings (`isPublicWish = true`) without exposing phone numbers. |

#### Protected Admin Endpoints (Host Family Dashboard)
| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/admin/login` | Public | Exchange email + password for HttpOnly JWT cookie. |
| `POST` | `/api/admin/logout` | Admin | Clear auth cookie. |
| `GET` | `/api/admin/stats` | Admin | Aggregated counts: total responses, attending/declined, total headcount, **headcount per event** (`haldi`, `garba`, `saatak`, `wedding`), breakdown by side (`BRIDE`/`GROOM`/`BOTH`). |
| `GET` | `/api/admin/rsvps` | Admin | Paginated list with `?search=`, `?attending=`, `?event=`, `?side=`, `?sort=`. |
| `PATCH` | `/api/admin/rsvps/:id` | Admin | Edit headcount, toggle `isPublicWish` approval, or update notes. |
| `DELETE` | `/api/admin/rsvps/:id` | Admin | Delete spam or duplicate entry. |
| `GET` | `/api/admin/rsvps/export.csv` | Admin | Stream downloadable CSV formatted for Excel / catering lists. |

### 10.3 Request / Response Payload Contracts

#### `POST /api/rsvps` — Request Body
```json
{
  "name": "Aarav Patel",
  "phone": "+91 98765 43210",
  "attending": "yes",
  "guests": 4,
  "functions": ["haldi", "garba", "saatak", "wedding"],
  "familySide": "bride",
  "language": "gu",
  "dietaryNotes": "Jain food preferred",
  "message": "Heartiest congratulations to Pooja & Dhruv!",
  "honeypot": ""
}
```
> Note: `honeypot` is an invisible form field; if non-empty, return `200 OK` silently without saving (blocks simple bots).

#### `POST /api/rsvps` — Success Response (`201 Created` or `200 OK` on upsert)
```json
{
  "success": true,
  "data": {
    "confirmationCode": "PD-2027-4821",
    "editToken": "b7c9d2e4f1a8...",
    "name": "Aarav Patel",
    "phone": "+91 98765 43210",
    "attending": "yes",
    "guests": 4,
    "functions": ["haldi", "garba", "saatak", "wedding"],
    "familySide": "bride",
    "message": "Heartiest congratulations to Pooja & Dhruv!",
    "submittedAt": "2026-12-19T07:45:12.000Z",
    "updatedAt": "2026-12-19T07:45:12.000Z"
  }
}
```

#### `GET /api/admin/stats` — Response (`200 OK`)
```json
{
  "totalSubmissions": 84,
  "attendingResponses": 72,
  "declinedResponses": 12,
  "totalGuests": 218,
  "byEvent": {
    "haldi": 95,
    "garba": 164,
    "saatak": 140,
    "wedding": 218
  },
  "bySide": {
    "bride": 112,
    "groom": 88,
    "both": 18
  }
}
```

### 10.4 Validation, Security & Reliability Checklist
- **Strict Zod Validation:** Trim strings, enforce `name` length (`2..100`), normalize Indian phone numbers to 10 digits, clamp `guests` to `0` when `attending === 'no'` and `1..20` when `'yes'`, allow only valid event IDs (`haldi`, `garba`, `saatak`, `wedding`), limit `message` to `1000` characters.
- **No PII Leakage:** Never expose `phone`, `phoneNormalized`, `editToken`, or `ipHash` on public endpoints like `/api/wishes`.
- **Rate Limiting:** e.g., `express-rate-limit` — max `10` RSVP submissions per IP per `15 min`, max `5` admin login attempts per `15 min`.
- **Security Headers & CORS:** Enable `helmet()`, restrict `cors({ origin: env.CORS_ORIGIN, credentials: true })`.
- **Password Hashing:** `bcrypt` (cost `>= 12`) or `argon2` for `AdminUser.passwordHash`.
- **CSV Formula Injection Protection:** Prefix cells starting with `=`, `+`, `-`, or `@` with a single quote (`'`) before exporting CSV.
- **Graceful Upsert / Deduplication:** Using `phoneNormalized` as `@unique` prevents accidental duplicate guest entries when someone submits twice (and automatically returns updated confirmation details).
- **Non-blocking Notifications:** Send email/Telegram/WhatsApp alerts asynchronously *after* database write succeeds, logging status into `NotificationLog`.

### 10.5 Frontend-to-Backend Integration Flow

```mermaid
flowchart LR
  G["Guest (Browser)"] -->|Submits RSVP| FE["React Frontend"]
  FE -->|POST /api/rsvps| API["Express API + Zod"]
  API -->|Upsert by phone| DB[("PostgreSQL (Prisma)")]
  API -.->|Async alert| NOTIF["Email / WhatsApp / Telegram"]
  API -->|confirmationCode + editToken| FE
  FE -->|Cache locally| LS["localStorage (offline backup)"]
  FE -->|Optional quick message| WA["WhatsApp Deep Link"]
  HOST["Host Families (/admin)"] -->|GET /stats, /rsvps, /export.csv| API
```

- **Graceful Degradation:** Keep the existing `localStorage` cache (`confirmationCode` + `editToken` + response snapshot) AND the optional *Send RSVP on WhatsApp* button. If the API is temporarily unreachable (e.g., Render free-tier cold start), show a friendly retry notice while preserving the guest's WhatsApp fallback.

---

## 11. Environment Variables & Deployment Guide

### `frontend/.env.example`
```env
VITE_API_BASE_URL=https://api-ourwedding.onrender.com
VITE_SITE_URL=https://ourwedding15.onrender.com
VITE_ENABLE_WISHES_WALL=true
```

### `backend/.env.example`
```env
NODE_ENV=production
PORT=4000
DATABASE_URL=postgresql://user:password@host:5432/wedding_rsvp?sslmode=require
CORS_ORIGIN=https://ourwedding15.onrender.com
JWT_SECRET=replace-with-64-char-random-secret
JWT_EXPIRES_IN=7d
ADMIN_EMAIL=hosts@family.com
ADMIN_PASSWORD_HASH=$2b$12$...
RESEND_API_KEY=re_...
HOST_NOTIFY_EMAIL=hosts@family.com
```

### Recommended Hosting Setup
| Part | Free / Starter Option | Notes |
| --- | --- | --- |
| **Frontend** | Render Static Site / Vercel / Netlify | Instant CDN delivery, zero cold starts for guests. |
| **Backend API** | Render Web Service / Railway / Fly.io | Note: Render free tier sleeps after 15 min idle — ping `/api/health` on a schedule during wedding week or upgrade to keep RSVP submissions instantaneous. |
| **Database** | Neon / Supabase / Render PostgreSQL | Automated backups & easy Prisma migration support (`npx prisma migrate deploy`). |
| **Media Assets** | `public/` (small site) or Cloudinary | Compress photos (`webp`, `<= 250 KB` each) and MP3s (`96–128 kbps`) for fast mobile loading on 4G. |

---

*Architecture and component breakdown generated from inspecting the live HTML, CSS, and JavaScript bundles served by `https://ourwedding15.onrender.com/`.*
