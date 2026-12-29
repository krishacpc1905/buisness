# Wedding Invitation Template Suite (`p1`, `p2`, `p3`)

All three templates upgrade the reference site with a **3D Wax Seal Envelope Gate**, a **Love Story Timeline**, **Ceremony Dress-Code Swatches**, a **Public Wishes Wall**, a **Multi-Tab Downloadable QR Pass**, a **PIN-Protected Host RSVP Portal with CSV Export**, offline-safe **Procedural Ambient Audio** (Royal Tanpura / Evening Chimes), and a **single shared Express + Zod RSVP backend** partitioned by `weddingSlug`.

| Folder | Couple & Date | Aesthetic Theme | Dev Port | `weddingSlug` | Artwork & Canva Designs |
| --- | --- | --- | --- | --- | --- |
| **`p1/frontend`** | Aanya & Vivaan · 18 Feb 2027 · Surat | **Royal Oxblood Velvet & Antique Gold** | `5173` | `aanya-vivaan` | 5 exported Canva PNGs in `public/images/` ([Main Invite](https://www.canva.com/d/ADYbrZTKjiytAeI), [Edit](https://www.canva.com/d/lEnyw0a3MWimJF5)) |
| **`p2/frontend`** | Rhea & Kabir · 24 Nov 2027 · Udaipur | **Emerald Palace & Champagne Gold** | `5174` | `rhea-kabir` | 5 bespoke SVG palace cards + Canva links ([Invite](https://canva.link/eysnict535psvk0), [Sangeet](https://canva.link/e86dn82f6h1sao5)) |
| **`p3/frontend`** | Meera & Aarav · 12 Dec 2027 · Jaipur | **Ivory Pearl, Blush Lotus & Rose Gold** | `5175` | `meera-aarav` | 5 bespoke SVG lotus cards + Canva links ([Invite](https://canva.link/nad187m4kyw761q), [Save-the-Date](https://canva.link/a8u38x59iu7ybqx)) |

## Quick Start (Windows PowerShell)

1. **Start the shared RSVP Backend** (port `4000`, demo Host PIN: **`2027`**):
   ```powershell
   cd p1\backend
   npm.cmd run dev
   ```
   *(Stores data atomically in `p1/backend/data/store.json` out of the box; includes a production PostgreSQL schema at `p1/backend/prisma/schema.prisma`.)*

2. **Start any template frontend** in a second terminal:
   ```powershell
   # p1 — Royal Oxblood Velvet (http://localhost:5173)
   cd p1\frontend; npm.cmd run dev

   # p2 — Emerald Palace (http://localhost:5174)
   cd p2\frontend; npm.cmd run dev

   # p3 — Ivory Blush Lotus (http://localhost:5175)
   cd p3\frontend; npm.cmd run dev
   ```

> **Note:** On PowerShell systems where `npm.ps1` is blocked by execution policy, use `npm.cmd` (as shown above).
> All three frontends proxy `/api` requests to `http://localhost:4000` automatically via `vite.config.ts`.

## `p9`: Ram Darbar, Ayodhya (3D walkthrough)

A guided walk through a 3D Ayodhya mandir: Shri Ganesh, the Ram Darbar, then the invitation on a stack of cards (each tap pops one away and shows the next celebration, the last has the venue), countdown, photographs and reply. The wedding itself is in Adajan, Surat. It keeps its own replies and does not need the shared backend.

| Folder | Couple & Date | Aesthetic Theme | Dev Port | Edit |
| --- | --- | --- | --- | --- |
| **`p9`** | Raghav & Vaidehi (sample) · 5 Dec 2027 (sample) · Adajan, Surat | **Saffron flags, turmeric paper, carved sandstone** | `5182` | `p9/src/wedding.ts` |

```powershell
cd p9; npm.cmd run dev
```
