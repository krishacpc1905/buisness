# P7: Marigold Press

A wedding invitation printed like a block-printed cloth, in English and Hindi, with replies that are really kept.
It is the first theme of the plan in `invitation-studio.html`. The other two (Written in the Stars, The Wedding Premiere) are not built.

The couple, dates, addresses, phone numbers and photos in it are samples.

## Run it

You need Node 24 or newer.

```powershell
npm install
npm run dev
```

The invitation is at http://localhost:5179/asha-veer/, Hindi at `/asha-veer/hi/`, and the hosts' page at `/asha-veer/host/`.
While working, `?now=2028-02-14T08:00%2B05:30` shows the page as it will be at another time.

The finished version, in one process with its replies:

```powershell
npm run build
npm start
```

It answers at http://localhost:8787. `PORT` changes that. Set `BEHIND_PROXY=1` only behind a proxy that sets the `X-Forwarded-*` headers itself.

## Where the replies are

| | |
|---|---|
| Normally | `data/replies.db`, an SQLite file in this folder. `DATA_DIR` moves it. Back up the whole `data` folder. |
| With `DATABASE_URL` | That Postgres database. The tables are made on the first request. |

- A guest sees "saved" only after the database has confirmed it. If it fails, everything they wrote stays in the form.
- A guest can change their reply from the same browser. Sending twice never counts twice.
- After the last day for replies the server refuses new ones, whatever the guest's clock says.

### The hosts' passcode

There is none until you make one. It is shown once, in your own terminal, and only a scrambled copy is kept.

```powershell
npm run passcode -- asha-veer
```

Run it again to replace it. That also signs everybody out. With `DATABASE_URL` set, it changes the passcode in that database.

## Make it yours

1. Copy `content/weddings/asha-veer.ts`, change it, and add it to `content/index.ts`. The first wedding in that list also answers at `/`.
2. Put your photos in a folder and run `npm run photos -- <folder>`. It cuts them to shape and removes the place and camera details. List them in the record.
3. Replace the sample phone numbers. The build warns while they are still samples, and stops if something is missing or does not fit.

`npm run art` prints the pictures of the theme again after a change in `tools/blocks.ts`.

## Put it online

**Any server with Node:** `npm run build`, then `npm start`, with a disk that keeps files.

**Vercel, as a demo:** set the project's folder to this one and deploy. Only the pages go online, with no backend and no hosts' page. The form says that it is a demo, and nothing a visitor writes is sent or saved. `DEMO=1` shows the same thing with `npm run dev`.

**Vercel, with replies:** it keeps no files, so it needs a Postgres database. Add `DATABASE_URL`, the address of the database, to the project's settings and deploy again. The backend and the hosts' page are then included. Make the passcode from your own computer, with the same `DATABASE_URL`.

Link previews show the project's own address. With your own domain, set `SITE_URL`, such as `https://example.com`. `npm run build:vercel` shows what will be sent, in `.vercel/output`.

## Checks

```powershell
npm test
```

This runs the same rules on SQLite and on a small built-in Postgres. `TEST_DATABASE_URL` runs them on a real server; use an empty database, because they write to it.

## Where things are

| Folder | What |
|---|---|
| `content/` | The weddings, the words in both languages, times and calendar files |
| `server/` | The replies: one function used by the dev server, the Node server and Vercel |
| `themes/marigold/` | The page and its look |
| `src/` | What moves and answers in the browser |
| `tools/` | Makes the pages, the prints, the photos and the share picture |
| `tests/` | The checks |

Type: Caprasimo, Anek Latin and Anek Devanagari, all under the SIL Open Font License.
