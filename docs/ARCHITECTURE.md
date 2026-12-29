# DUANGJAI architecture

## Audit (Milestone 0)

| Item | Finding |
| --- | --- |
| Working directory | Empty: no source, package.json or git history |
| Remote `zhepS-z/DUANGJAI` | Exists, no branches or commits |
| Reusable code, tarot data, 3D scene | None |
| Runtime | Node 26, npm 11 |
| PostgreSQL / Docker on the dev machine | Not installed |

The project is therefore greenfield, and nothing had to be preserved.

## Modules

```
packages/core      Pure TypeScript. No React, no Three.js, no I/O.
  tarot/           78-card data, artwork manifest, repository, spreads, draw logic
  mbti/            16 profiles, personality lens, two-type comparison
  birth/           Date/time validation, zodiac and Thai weekday symbolism
  reading/         Card interpretation, spread analysis, composer
  relationship/    Two-person analysis, What If? scenarios
  ai/              Provider interface (optional prose enhancement)
packages/artwork   SVG generator, writes apps/web/public/cards
apps/server        Fastify REST API, validation, PostgreSQL
apps/web           React UI
  components/glass Liquid Glass components: panels, chips, icon buttons, selection cards, bubble
  state/           Reading answers, profile and settings. The step rules live in reading.ts
  three/           TarotScene and friends. Knows card indexes and art URLs, never meanings
```

Dependency direction: `web -> core`, `server -> core`. `core` depends on nothing.

```
User input -> Reading context
  -> Tarot module   (card data + orientation + position + topic)
  -> MBTI module    (omitted when no MBTI or personalisation is off)
  -> Birth module   (omitted when no birth date; time never invented)
  -> Composer       -> structured reading -> optional AI provider -> result
```

Each module returns structured data. MBTI and birth context add a perspective beside the
traditional card meaning and never replace it.

## Decisions

1. **npm workspaces.** Package boundaries enforce the rendering / data / interpretation split.
2. **Vite + React, not Next.js.** The product is a client-heavy WebGL app. SSR adds complexity
   around Three.js and buys little. The cost is weaker SEO for inner pages.
3. **Vanilla Three.js, not React Three Fiber.** `TarotScene` is an imperative class with a small
   event interface. React renders cannot recreate GPU objects.
4. **Individual meshes, not InstancedMesh.** Each card needs its own hover, drag, flip and
   artwork. All 78 share one geometry and one back material, so a face-down deck costs 78 small
   draw calls. Instancing would save calls and make every interaction harder.
5. **Tiered arc.** 78 cards on one semicircle would each show about a quarter of their width.
   Concentric tiers, filled in proportion to radius, keep every card separately clickable.
   Positions come from `arcLayout.ts` and its config.
6. **Hidden and open decks.** Cards are face down while drawing, so hovering shows the card's
   place in the arc. Names on hover appear in Explore mode, where the deck is face up, and on
   revealed cards. Showing names during a draw would defeat the draw.
7. **PostgreSQL, with PGlite for zero-install development.** `DATABASE_URL` selects a real
   server through `pg`. Without it the API uses PGlite (PostgreSQL compiled to WASM) in `.data/`.
   Both run the same migrations.
8. **Anonymous sessions.** An httpOnly cookie identifies a visitor; only its hash is stored.
   No email or password is collected. The cost is no cross-device sync.
9. **Interpretation runs on the server.** Because `core` is isomorphic, the web app can run the
   same engine locally if the API is unreachable. Saving still needs the API.
10. **Partner data is minimised.** Another person's birth date and time are used to compute a
    reading and are never stored. A saved relationship reading does contain the partner's name,
    MBTI, zodiac sign and birth card, because they are part of its text. Shared links leave them out.
11. **No compatibility score.** A percentage would imply a certainty the method does not have.
12. **Original SVG artwork and synthesised audio.** No third-party licences to track.
13. **Node runs TypeScript directly.** The server has no build step (Node 22.18+).
14. **AI is an interface only.** `core/ai/provider.ts` defines `InterpretationProvider`, with a
    timeout and a fallback to the rule-based reading. No vendor is wired in, so no key is needed.
    Pass a provider to `buildApp` to add one; keys stay on the server.
15. **A browser-only build for GitHub Pages.** `vite build --mode pages` replaces the HTTP client
    with `browserApi.ts`, which answers the same routes from `core` and local storage. Pages and
    components do not know the difference. The cost is that data is per browser, unprotected from
    other scripts on the same `github.io` origin, and share links cannot be revoked.
16. **One question per screen.** `/reading` asks for the mode, then the topic, then the deck. The
    step is in the address, so the browser's back button works, and `reachableStep` stops any
    address from skipping an unanswered question. Changing an answer clears the drawn cards and
    keeps every other answer. A relationship reading asks who it is about instead of the topic,
    because its topic is always love. `/reading/love` redirects into the same flow.
17. **Two decks.** The full 78 cards, or the 22 Major Arcana. The choice changes the 3D arc, the
    draw, the composed text, and what the API accepts. Every reading uses five cards, because the
    positions and the composer are written for five.
18. **Glass without heavy blur.** `backdrop-filter` is only on elements that float over content,
    normally two at a time. Tiles and panels in the page use the same light and edges with no
    blur. Browsers without the filter, and visitors who ask for less transparency, get solid
    surfaces. One bubble per group moves by transform; there is no page-wide pointer tracking.
19. **Quiet by default.** Ambient sound is off until the visitor turns it on. Effects play only
    after a gesture, and the sound button mutes everything at once.

20. **Features are switched in one file.** `packages/core/src/features.ts` says what the public
    can use. The server and `browserApi.ts` enforce it and answer 403 `feature-locked`. The web app
    reads the same switches to guard routes and draw the Coming Soon states (`ComingSoon.tsx`).
    `DUANGJAI_FEATURES` opens locked features for development and tests. It is read when the web app
    is built and when the server starts, and is not a secret.
21. **V1 on Vercel is the browser-only build.** It needs no database, API or secrets. Moving the
    Fastify API to Vercel would need serverless adapters, pooled PostgreSQL and a shared rate
    limiter, and V1 gains only cross-tab storage from it. The cost is the same as decision 15:
    history stays in one browser.
22. **Story pictures are drawn on the device.** `apps/web/src/story/` turns a reading or an MBTI type
    into a 1080×1920 PNG with Canvas 2D. `content.ts` takes only cards, topic, type and one line of
    text, so names, birth data and ids cannot reach the picture. The other option was rendering on
    the server, which would send private readings away and which the public release has no server
    for. The cost is a layout written by hand. The QR code leads to `/reading`, the same
    for everyone. `uqr` makes it (MIT, no dependencies); tests read it back with `jsqr`. It is gold on
    the dark sky to match the design; a few old scanners only read dark on light. The address
    is also written out, for people who see the story on the only phone they have.
23. **Sharing stops at the system share sheet.** A website cannot open Instagram's story editor or
    learn whether something was posted. The picture is made before the tap, because browsers only
    open the sheet during one. Without file sharing, download is the main button.
24. **AdSense on the Vercel site only.** `vite.config.ts` adds the script to that build. Google reads
    `ads.txt` from the root of a domain, which a project page on `github.io` cannot provide. Where
    ads appear is set in the AdSense console (Auto ads); keep `/reading/table` excluded, because an
    ad there would cover the 3D controls. The script shares the page's origin, so it could read
    local storage; that is the price of any ad network on a browser-only site.

## Releases

| Feature | V1 |
| --- | --- |
| Standard tarot: both draw modes, six topics, both decks, history, sharing, birth symbolism | Open |
| MBTI: profiles, comparison, the MBTI view inside readings | Coming Soon |
| What If? | Coming Soon |
| Relationship readings | Coming Soon |

Data saved while a feature was open is kept. A saved relationship reading can be deleted but not
opened, and MBTI text is hidden from older readings.

To release a feature, set it to `true` in `features.ts`. The `full` browser tests already cover it.

`main` is the public release. `development` is the full version for V2.

## Not in the product

Login, a premium tier, daily tarot and a choice of card count do not exist, so the interface does
not offer them.

## Technical risks

| Risk | Mitigation |
| --- | --- |
| 78 cards hurt frame rate | Shared geometry/material, one shadow light, adaptive pixel ratio |
| 78 full-size textures exhaust memory | One thumbnail atlas; high resolution only for drawn cards |
| Camera drag versus card drag | Press target decides; movement threshold; second finger always goes to camera |
| Leaks on route change | `dispose()` owns every GPU resource and listener |
| No WebGL | 2D picker with the same draw logic |
| Rule-based text feels generic | Text is chosen by theme, position, topic, orientation and MBTI axis together |

## Roadmap

| # | Milestone | Size |
| --- | --- | --- |
| 0 | Audit and architecture | S |
| 1 | Foundation and design system | M |
| 2 | 78-card data and draw engine | L |
| 3 | 3D table and card arc | L |
| 4 | Interactions, shuffle, sound | L |
| 5 | Interpretation engine and three reading modes | L |
| 6 | MBTI profiles and comparison | M |
| 7 | Relationship and What If? | M |
| 8 | API, persistence, profile, history, sharing | L |
| 9 | Tests, optimisation, documentation | M |
| 10 | Liquid Glass redesign and guided reading flow | L |

All milestones are implemented.

## API

| Route | Purpose |
| --- | --- |
| `GET PUT DELETE /api/profile` | Own profile. DELETE erases everything stored for the visitor |
| `POST /api/interpretations` | Composes a reading, stores nothing |
| `POST /api/relationships/analysis`, `POST /api/what-if` | Two-person analysis and scenarios, store nothing |
| `GET POST /api/readings`, `GET DELETE /api/readings/:id` | History |
| `POST DELETE /api/readings/:id/share`, `GET /api/shared/:token` | Sharing without personal details |
| `GET /api/health` | Health check |

## Not verified

- A real PostgreSQL server. Tests run on PGlite. Set `TEST_DATABASE_URL` to run them on a server.
- Frame rate on low-end devices and real phones. Phone layouts were checked at emulated sizes.
- Browsers other than Chromium, and screen readers.
- Sharing to Instagram on a real iPhone or Android phone. Tests stand in for the share sheet.
