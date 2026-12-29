# DUANGJAI ดวงใจ

A Thai-language 3D tarot table that combines tarot, MBTI and birth symbolism. It is a tool for
reflection. It does not predict the future or diagnose anyone.

- 78-card deck with original artwork, laid out in an arc on a Three.js table
- A guided start, one question at a time: how to draw, what to ask, which deck
- Three reading modes: pick your own cards, automatic draw, and a relationship reading
- Two decks: all 78 cards, or the 22 Major Arcana
- 16 MBTI profiles with tarot associations and a two-type comparison
- "What If?" relationship scenarios
- Saved history, private share links, and deletion of all stored data

## Run it

Needs Node 22.18 or newer. No database setup is required.

```
npm install
npm run dev
```

Open http://localhost:5173. The API runs on port 8787 and stores data in `.data/`.

To use a PostgreSQL server, copy `.env.example` to `.env` and set `DATABASE_URL`. Migrations run
when the API starts.

## Production

```
npm run build
```

Then start the server with `NODE_ENV=production` set. It serves the site and the API on one port
(`PORT`, default 8787):

```
npm start
```

Session cookies are `Secure` in production, so serve the site over HTTPS. Behind a reverse proxy,
set `HOST` as needed and `TRUST_PROXY=true`.

## Release features

V1 is standard tarot. MBTI, What If? and relationship readings are locked and marked Coming Soon.
The switches are in `packages/core/src/features.ts`. To work on locked features, set
`DUANGJAI_FEATURES=all` in `.env` and run `npm run dev`.

## Vercel

`vercel.json` holds the whole setup: import the repository and deploy `main`. Vercel reads that file
only from the project's Root Directory, so there are two copies that differ only in `outputDirectory`:
one in the repository root and one in `apps/web`. Either Root Directory works. Change both together;
`npm test` checks that they match. No environment variables are needed. Leave `DUANGJAI_FEATURES` unset there, because
it would open locked features. Build it locally with `npm run build:vercel`.

## GitHub Pages

Every push to `main` tests the project and publishes a browser-only version to
https://zheps-z.github.io/DUANGJAI/ through `.github/workflows/pages.yml`. It has no server:

- Profile and history stay in the visitor's browser, in local storage.
- A share link contains the topic and the five cards. It cannot be revoked.

Build it locally with `npm run build:pages`.

## Tests

| Command | Covers |
| --- | --- |
| `npm test` | Tarot data, decks, draw, engine, reading flow rules, arc layout, API |
| `npm run test:e2e` | The release with its locks, then the full version: guided flow, journeys, five screen widths and the 3D table. Uses installed Edge or Chrome |
| `npm run test:pages` | The GitHub Pages and Vercel builds. Run `build:pages` and `build:vercel` first. `SITE_URL` tests a live site |
| `npm run typecheck` | Types |

## More

- [Architecture and decisions](docs/ARCHITECTURE.md)
- `npm run artwork` regenerates the card images from `packages/artwork`
