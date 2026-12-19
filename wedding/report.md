# Project Handoff Report — Wedding Invitation Template Suite (`p1`, `p2`, `p3`)

> **Purpose:** Compact technical state snapshot so any agent can jump straight into work without reading the whole codebase.
> **Root:** `c:\Users\krish_8pp2ixu\OneDrive\Desktop\buisness\`
> **Last updated:** 2026-12-19

---

## 1. Current Status Overview

| Project | Path | Theme & Couple | `weddingSlug` | Port | Build (`dist/`) | Artwork Status |
| --- | --- | --- | --- | --- | --- | --- |
| **Shared Backend** | `p1/backend/` | Express + TypeScript + Zod + JSON store | multi-tenant (`aanya-vivaan`, `rhea-kabir`, `meera-aarav`) | `4000` | Built (`dist/server.js`) | N/A |
| **`p1` Frontend** | `p1/frontend/` | **Royal Oxblood Velvet & Antique Gold** — Aanya & Vivaan · 18 Feb 2027 · Surat | `aanya-vivaan` | `5173` | Built (`dist/`) | **5 real Canva PNGs** downloaded in `public/images/` |
| **`p2` Frontend** | `p2/frontend/` | **Emerald Palace & Champagne Gold** — Rhea & Kabir · 24 Nov 2027 · Udaipur | `rhea-kabir` | `5174` | Built (`dist/`) | **5 bespoke SVGs** in `public/images/` (Canva PNG exports expired) |
| **`p3` Frontend** | `p3/frontend/` | **Ivory Pearl, Blush Lotus & Rose Gold** — Meera & Aarav · 12 Dec 2027 · Jaipur | `meera-aarav` | `5175` | Built (`dist/`) | **5 bespoke SVGs** in `public/images/` (Canva PNG exports expired) |

**Dev Servers:** All 4 were started in background during the last session (`4000`, `5173`, `5174`, `5175`).
**Docs:**
- Reference audit of `https://ourwedding15.onrender.com/`: `p1/README.md`
- Quick-start guide for all 3 templates: `TEMPLATES.md`

---

## 2. Frontend Architecture (Identical Structure Across `p1`, `p2`, `p3`)

Stack: **React 19 + TypeScript + Vite 6 + Framer Motion 12 + lucide-react 0.475 + canvas-confetti + qrcode.react** (vanilla CSS with CSS custom properties — no Tailwind).

```text
p{1|2|3}/frontend/
├── index.html                        # Fonts (Playfair Display, Cormorant Garamond, Plus Jakarta Sans, Noto Sans Gujarati/Devanagari) & OG tags
├── vite.config.ts                    # Proxies /api -> http://localhost:4000
├── public/
│   ├── favicon.svg                   # Matching wax-seal favicon per theme
│   └── images/                       # 5 stationery artworks (PNG for p1, SVG for p2/p3)
└── src/
    ├── main.tsx                      # Imports styles/* in order: tokens -> textures -> animations -> global -> print
    ├── App.tsx                       # Root state: entered (wax seal), lang (en|gu|hi), isPlaying, qrOpen, adminOpen, wishes[]
    ├── vite-env.d.ts                 # Vite client types
    ├── config/site.ts                # coupleMonogram, weddingDateIso, apiBaseUrl, canvaLinks, storageKeys, NAV_SECTIONS
    ├── types/
    │   ├── wedding.ts                # Lang, LocalizedText, WeddingEvent, Venue, GalleryPhoto, StoryMilestone, FamilyContact
    │   └── rsvp.ts                   # RsvpPayload, RsvpRecord, RsvpStats, WishItem
    ├── data/
    │   ├── events.ts                 # 4 events (haldi, garba, saatak, wedding) + EVENT_THEMES + dress-code swatches & highlights
    │   ├── venues.ts                 # 2 selectable venues with Google Maps search & embed iframe URLs
    │   ├── gallery.ts                # 5 cards mapped to ./images/*
    │   ├── story.ts                  # 4 couple timeline milestones
    │   ├── contacts.ts               # Bride & groom family phone/WhatsApp records
    │   └── i18n/{index,en,gu,hi}.ts  # Complete trilingual dictionary (English, Gujarati, Hindi)
    ├── styles/
    │   ├── tokens.css                # Palette variables, typography, radii, shadows
    │   ├── textures.css              # .bg-ivory-atelier, .bg-champagne-silk, .bg-velvet-{oxblood|emerald|blush-lotus}, .paper-grain
    │   ├── animations.css            # Keyframes: gold-shimmer, slow-spin, float-petal, seal-halo, seal-breathe, eq-bar
    │   ├── global.css                # Buttons (.btn-gold, .btn-*, .btn-outline-gold), cards, grids, 3D envelope & wax seal CSS
    │   └── print.css                 # @media print rules swapping .no-print for .print-only-card
    ├── hooks/
    │   ├── useCountdown.ts           # 1s live timer to weddingDateIso
    │   └── useScrollSpy.ts           # IntersectionObserver active nav section tracker
    ├── services/
    │   └── rsvpService.ts            # API client for /api/rsvps, /api/wishes, /api/admin/* + localStorage offline fallback
    ├── utils/
    │   ├── ambientAudio.ts           # Procedural Web Audio synthesizer (tanpura drone & pentatonic chimes; zero MP3 dependency)
    │   ├── calendar.ts               # Client-side RFC 5545 .ics file generator (TZID=Asia/Kolkata)
    │   ├── confetti.ts               # Branded canvas-confetti bursts (seal break, welcome, RSVP submit)
    │   └── whatsapp.ts               # Pre-filled WhatsApp RSVP & share URL builders
    └── components/
        ├── ui/RoyalPrimitives.tsx    # OrnamentalDivider, SectionHeading, MandalaWatermark, CornerOrnament, Reveal, ScrollProgressBar, GoldenParticles
        ├── layout/{Navbar,Footer,MusicPlayer}.tsx
        ├── sections/
        │   ├── WaxSealGate.tsx       # 3D envelope + breathing wax seal that splits in 2 halves, opens flap, slides card up
        │   ├── HeroSection.tsx       # Parallax invitation showcase, live CountdownTimer, Replay Seal link, Canva link
        │   ├── StorySection.tsx      # 4-milestone timeline grid
        │   ├── EventsSection.tsx     # Quick-jump pills + 4 themed ceremony cards with swatches, highlights, .ics export
        │   ├── GallerySection.tsx    # Filterable bento grid (layoutId) + keyboard lightbox
        │   ├── FamilySection.tsx     # Bride & groom family cards + blessing card
        │   ├── VenueSection.tsx      # Selectable venue cards + animated Google Maps iframe + travel tips
        │   ├── RsvpSection.tsx       # Full form (side, attending, guests, events, dietary, public wish toggle, honeypot) + confirmation card
        │   ├── WishesWall.tsx        # Public blessings cards from GET /api/wishes (no PII)
        │   └── ContactSection.tsx    # Call/WhatsApp cards + share hub + Host Portal trigger
        ├── modals/QrCodeModal.tsx    # 3-tab QR pass (Website, Venue Map, Wedding Info) + custom URL + PNG download
        ├── admin/HostAdminModal.tsx  # PIN-locked dashboard: event headcounts, search, wish visibility toggle, delete, CSV export
        └── print/PrintableCard.tsx   # Double-bordered print/PDF invitation view
```

### Theme-Specific Class/Token Differences
- **`p1`**: `.bg-velvet-oxblood`, `.btn-oxblood`, localStorage prefix `aanya_vivaan_*`, slug `aanya-vivaan`.
- **`p2`**: `.bg-velvet-emerald`, `.btn-emerald`, localStorage prefix `rhea_kabir_*`, slug `rhea-kabir`.
- **`p3`**: `.bg-velvet-blush-lotus`, `.btn-blush-lotus`, localStorage prefix `meera_aarav_*`, slug `meera-aarav`.

---

## 3. Shared Backend Architecture (`p1/backend/`)

- **Entry:** `p1/backend/src/server.ts` (Express 4 + CORS + Zod 3)
- **Persistence:** Atomic JSON file store at `p1/backend/data/store.json` (auto-seeded with 5 sample RSVPs: 3 for `p1`, 1 for `p2`, 1 for `p3`).
- **Production DB Ready:** `p1/backend/prisma/schema.prisma` defines the PostgreSQL `Rsvp` model (`@@unique([weddingSlug, phoneNormalized])`).
- **Env template:** `p1/backend/.env.example` (`PORT=4000`, `ADMIN_PIN=2027`, `DATABASE_URL`).
- **Demo Host PIN:** `2027` (HMAC-signed bearer token returned by `/api/admin/login`; also accepts `x-admin-pin` header).

### Endpoints
| Method | Endpoint | Auth | Notes |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Returns `{ ok, service, totalRecords, timestamp }` |
| `POST` | `/api/rsvps` | Public | Zod-validated upsert by `(weddingSlug, last 10 phone digits)`; honeypot drops bots silently; generates `XX-2027-####` confirmation code |
| `GET` | `/api/wishes?weddingSlug=...` | Public | Returns approved wishes (`isPublicWish && message`) with **no phone numbers/PII** |
| `POST` | `/api/admin/login` | Public | Body `{ pin }` -> `{ token }` |
| `GET` | `/api/admin/stats?weddingSlug=...` | Admin | Total guests, attending/declined, `byEvent`, `bySide` |
| `GET` | `/api/admin/rsvps?weddingSlug=...&search=...&attending=...&event=...` | Admin | Filtered RSVP rows |
| `PATCH` | `/api/admin/rsvps/:id` | Admin | Toggle `isPublicWish` |
| `DELETE` | `/api/admin/rsvps/:id` | Admin | Remove entry |
| `GET` | `/api/admin/rsvps/export.csv?weddingSlug=...` | Admin | Formula-injection-safe CSV download |

---

## 4. Canva Designs & Asset Registry

### `p1` (Downloaded PNGs in `p1/frontend/public/images/`)
- `canva-invitation.png` — Main Invite `DAHeLSf0DN4` (`https://www.canva.com/d/ADYbrZTKjiytAeI` / edit: `https://www.canva.com/d/lEnyw0a3MWimJF5`)
- `canva-save-the-date.png` — Save the Date `DAHeLb9BuYA` (`https://canva.link/tnjgq80vgez42xj`)
- `canva-haldi-garba.png` — Haldi & Garba `DAHeLQYudbI` (`https://canva.link/aheh9z7czm95rcd`)
- `canva-mandap-vivah.png` — Mandap & Vivah `DAHeLe_l7Kw` (`https://canva.link/m4q3ixxrsvldt51`)
- `canva-keepsake.png` — Keepsake Card `DAHeLcYk9I0` (`https://canva.link/f1gy8f016wfxu6n`)

### `p2` (Bespoke SVGs locally; Canva designs created & ready to re-export)
- Local SVGs: `emerald-invitation.svg`, `emerald-save-the-date.svg`, `emerald-sangeet.svg`, `emerald-pheras.svg`, `emerald-keepsake.svg`
- Canva IDs: `DAHeLYxnc8c` (`https://canva.link/eysnict535psvk0`), `DAHeLaGOo3s` (`https://canva.link/e86dn82f6h1sao5`)

### `p3` (Bespoke SVGs locally; Canva designs created & ready to re-export)
- Local SVGs: `lotus-invitation.svg`, `lotus-save-the-date.svg`, `lotus-haldi.svg`, `lotus-vivah.svg`, `lotus-keepsake.svg`
- Canva IDs: `DAHeLXNJ5yk` (`https://canva.link/nad187m4kyw761q`), `DAHeLWW1nRQ` (`https://canva.link/a8u38x59iu7ybqx`)

---

## 5. Verified Checks & Environment Quirks

- **PowerShell:** `npm.ps1` is blocked by execution policy — always run **`npm.cmd`** (`npm.cmd run dev`, `npm.cmd run build`).
- **Icons (`lucide-react` `0.475.0`):** `CloudCheck` does not exist; use `Cloud` (already fixed across all 3 templates).
- **Verified Builds:** `p1/backend`, `p1/frontend`, `p2/frontend`, `p3/frontend` all compile cleanly with `tsc` + `vite build`.
- **Verified API Smoke Test:** `/api/health` (`ok=True, total=5`), `/api/wishes` (`p1=3, p2=1, p3=1`), `/api/admin/login` + `/api/admin/stats` (`p1 totalGuests=9, haldi=6, garba=7, saatak=7, wedding=9`).
- **Note on `p1/backend/package.json`:** `npm audit` reported 1 high severity advisory in transitive dev/runtime deps; not yet modified to avoid breaking versions.
- **Note on `image-generator` subagent:** Returned HTTP 500 earlier in the session, which is why Canva PNGs (`p1`) and bespoke SVGs (`p2`/`p3`) were used instead of generated couple photos.

---

## 6. Suggested Next Steps for Future Agents

1. **Swap `p2`/`p3` SVGs for Canva PNGs** (when Canva MCP is connected): re-export `DAHeLYxnc8c`, `DAHeLaGOo3s`, `DAHeLXNJ5yk`, `DAHeLWW1nRQ` and update `p{2|3}/frontend/src/data/gallery.ts`, `HeroSection.tsx`, `FamilySection.tsx`, and `WaxSealGate.tsx`.
2. **Add real couple photos** (once image generation or user photos are provided) into `public/images/couple/` and add them to the gallery filter.
3. **Database migration:** Wire `PrismaClient` inside `p1/backend/src/server.ts` behind `process.env.DATABASE_URL`, keeping `store.json` as local fallback.
4. **Security hardening for production:** Replace static `ADMIN_PIN` with hashed passwords + HttpOnly JWT cookie, add `helmet` + `express-rate-limit`, and restrict CORS `origin` to deployed domains.
5. **Cross-device RSVP edit:** Add `GET /api/rsvps/me?token=` and `PATCH /api/rsvps/:confirmationCode` UI so guests can retrieve/update saved responses on another device.
6. **Code splitting:** Frontends emit Vite's >500 KB chunk warning (~562 KB JS / ~170 KB gzip); lazy-load `HostAdminModal` and `QrCodeModal` or split `framer-motion` via `manualChunks`.
7. **Deployment:** Add `render.yaml` (or separate Render/Vercel configs) pointing `VITE_API_BASE_URL` to the deployed backend URL.
8. **Optional `p2`/`p3` copy polish:** Double-check Gujarati/Hindi strings in `p2` and `p3` `src/data/i18n/{gu,hi}.ts` for venue/event names specific to Udaipur/Jaipur.
