# 🎮 PixelVerse

### Final Evaluation · A pixel art studio, Gallery, and shared creative space

**React 19** · **Vite** · **Express 5** · **MongoDB Atlas** · **WebSockets** · **Vercel**

[**🚀 Open the live site**](https://pixelverse-gilt.vercel.app/) · [Editor](https://pixelverse-gilt.vercel.app/blank.html) · [Gallery](https://pixelverse-gilt.vercel.app/gallery.html) · [Guides](https://pixelverse-gilt.vercel.app/guides.html) · [API health](https://pixelverse-gilt.vercel.app/api/health)

> **FE milestone, approximately 80% of the planned team delivery.** This repository push adds Town Square, tutorial poster assets, browser QA/comparison scripts, and deployment/evaluation runbooks on top of the core FE application. The remaining ~20% team work is listed below. The live link is the existing Vercel deployment; pushing this commit does not by itself publish the new FE source.

PixelVerse lets artists draw and animate pixel art, turn images into references, keep local or cloud copies, publish work to a Gallery, and collaborate. The FE application adds React views, Motion Lab, live Rooms, Town Square, and timed Challenges while retaining the original canvas algorithms. No screenshots are included in this repository update.

## Contents

- [What's in this milestone](#whats-in-this-milestone)
- [Architecture](#architecture)
- [Technology stack](#technology-stack)
- [Application flow](#application-flow)
- [Repository structure](#repository-structure)
- [Run locally](#run-locally)
- [User journeys](#user-journeys)
- [API and data](#api-and-data)
- [Algorithms](#algorithms)
- [Edge cases and safeguards](#edge-cases-and-safeguards)
- [Tests](#tests)
- [Postman](#postman)
- [Deployment](#deployment)
- [Team handoff](#team-handoff)

## What's in this milestone

| Area | Included now |
| --- | --- |
| Pixel editor | Pencil, eraser, fill, picker, palettes, grid sizes, undo/redo, selection, replay, local recovery, and export |
| Animation | Frame timeline, onion skin, Studio playback, and Motion Lab pose/path interpolation |
| Image reference | Upload, crop or fit, palette reduction, comparison, and export of converted pixel art |
| Accounts | Email verification, password reset, Google sign-in/linking when configured, refresh sessions, and profile settings |
| Cloud work | Private project create, list, read, update, delete, and recovery before replacing the open canvas |
| Gallery | Publish frozen artwork, public/unlisted/private visibility, search, feeds, saved art, artist profiles, follows, reactions, comments, and reports |
| Collaboration | Invite-only Rooms, roles, ordered pixel changes, presence, contributor views, shared replay, and named versions |
| Community | Town Square discussions, collaboration requests, host decisions, and entry into accepted Rooms |
| Challenges | Scheduled creative/reference prompts, entry limits, server deadlines, voting or reference scoring, and rankings |
| Help | Guides, Contact, Changelog, and tutorial media |

The percentage describes a **team milestone**, not the number of files or automated test coverage. The remaining work is operational and quality focused; see [Team handoff](#team-handoff).

### Where artwork lives

| Data | Storage | Scope |
| --- | --- | --- |
| Current draft and recovery copies | Browser storage | Current browser profile and origin |
| Private cloud project | MongoDB through Express | Project owner |
| Published artwork | Separate frozen MongoDB record | Public, unlisted link, or author only |
| Room history, versions, membership | MongoDB | Members according to role |
| Account, session, notifications | MongoDB | Signed-in user and authorized API flows |

A Gallery post is a snapshot. Editing its source project later does not silently change the published art.

## Architecture

~~~mermaid
flowchart LR
  U[Browser: React views + canvas modules] -->|HTTP /api| E[Express routes]
  U -->|live Room preview| W[WebSocket adapter]
  U -->|drafts and recovery| L[(Browser storage)]
  E --> C[Handlers and domain logic]
  W --> C
  C -->|Mongoose| M[(MongoDB Atlas)]
  C -->|verification, reset, Contact| S[SMTP]
  U -->|Google identity token| G[Google Identity]
  C -->|verify token| G
~~~

Vite builds the HTML entry points and React pages in `FE/frontend/react/`. Drawing, animation, image conversion, storage, and replay modules remain in `FE/frontend/js/`. Express mounts the HTTP API from `FE/backend/routes/index.js`. Mongoose schemas are in `FE/backend/models/`. `FE/api/index.js` adapts Express to Vercel Functions; `FE/api/live.js` handles the live Room endpoint. The local server entry is `FE/backend/index.js`.

The browser calls the API over the same site origin in production. Database credentials and SMTP credentials stay in server environment variables.

## Technology stack

| Layer | Technology | Role in PixelVerse |
| --- | --- | --- |
| Interface | React 19, JavaScript modules, HTML, CSS | Page views, dialogs, canvas controls, responsive layouts, and browser interactions |
| Drawing and media | Canvas API and browser media APIs | Pixel editing, image conversion, animation preview, and exports |
| Frontend tooling | Vite 6 | Local development server, `/api` proxy, and multi-page production build |
| HTTP backend | Node.js and Express 5 | Validation, authentication, authorization, project CRUD, community APIs, and Contact |
| Data layer | MongoDB with Mongoose 8 | Accounts, projects, published artwork, Rooms, challenges, and indexes |
| Live collaboration | WebSockets with `ws` | Low-latency Room previews and sync signals; ordered changes are stored through the API |
| Identity and mail | `jose`, Google Auth Library, Nodemailer | Access tokens, Google credential verification, account email, and Contact delivery |
| Hosting | Vercel Functions and Vite output | Serves the frontend and same-origin API from the configured `FE/` root |
| Verification | Node.js test runner and Postman collections | Automated unit/integration checks and manual API requests |

The frontend never opens a direct MongoDB connection. Express owns database access and checks the signed-in account and feature permissions before reading or changing private data. Atlas, Google, and SMTP settings are supplied through private environment variables.

## Application flow

~~~mermaid
flowchart TD
  Start[Open PixelVerse] --> Create[Draw pixels or convert an image]
  Create --> Local[(Local draft and recovery)]
  Create --> Account{Sign in?}
  Account -->|Email verification or Google| Auth[Express authentication]
  Auth --> Session[Access token and refresh session]
  Session --> Cloud[Save or open a private cloud project]
  Session --> Publish[Publish a frozen artwork copy]
  Session --> Room[Create or join a Room]
  Session --> Challenge[Enter a timed Challenge]
  Cloud --> Data[(MongoDB)]
  Publish --> Data
  Publish --> Gallery[Gallery and artist profile]
  Room --> Live[Live preview and ordered Room history]
  Live --> Data
  Challenge --> Score[Server validation and scoring]
  Score --> Data
~~~

1. **Enter and create:** The landing page opens the editor, image converter, Gallery, Guides, and community pages. Drawing changes update the browser canvas immediately. Local drafts and recovery copies stay in the current browser profile.
2. **Authenticate when needed:** Manual sign-up sends a verification email; Google sign-in verifies a Google credential on the backend. Express issues an access token and manages refresh sessions. Guests can draw locally, while protected API actions require a valid account.
3. **Store private work:** The browser sends project JSON to `/api/projects`. Express validates the project and ownership, then Mongoose saves it in MongoDB. Before opening another cloud project, the browser makes a separate local recovery copy of the current work.
4. **Publish and discover:** Publishing creates a frozen Gallery record with visibility settings. Gallery feeds, search, reactions, comments, and artist profiles read authorized views of those records; later edits to the source project do not alter the published copy.
5. **Collaborate and compete:** Room edits pass role checks and are written as ordered changes; WebSockets carry temporary previews. Challenge submissions pass server-side deadline, grid, palette, and entry checks before voting or reference scoring determines results.
6. **Get help:** Guides and the tutorial work in the frontend. The Contact form sends a validated request to Express, which delivers it through configured SMTP.

For the corresponding routes and storage boundaries, see [API and data](#api-and-data) and [Architecture](#architecture).

## Repository structure

~~~text
MERN-PROJECT-/
├── CE1/                         Earlier evaluation source
├── CE2/                         Evaluation 2 source and its test collection
├── FE/                          Final Evaluation application
│   ├── api/                     Vercel Express and live adapters
│   ├── backend/
│   │   ├── models/              Mongoose schemas and validation
│   │   ├── controllers/         Health and private-project handlers
│   │   ├── routes/              API mounting and project routes
│   │   └── *.js                 Auth, Rooms, Gallery, Town Square, Challenges
│   ├── frontend/
│   │   ├── react/               React pages, dialogs, and shared UI
│   │   ├── js/                  Canvas, animation, image, storage, and API modules
│   │   ├── css/                 Responsive and feature styles
│   │   ├── public/tutorial/     Shipped videos, captions, and chapters
│   │   └── *.html               Vite page entry points
│   ├── postman/                 Manual API collections
│   ├── scripts/                 Local startup and operator tools
│   ├── tests/                   Unit and integration tests
│   ├── .env.example             Variable names and safe placeholders
│   ├── package.json             Commands and dependencies
│   ├── vite.config.js           Multi-page React build
│   ├── vercel.json              Function routing
│   └── README.md                FE quick start
├── .gitignore
└── README.md                    This FE guide
~~~

Generated `dist/`, `node_modules/`, local MongoDB files, backups, `.vercel/`, and private `.env` files are not part of the repository. Experimental demos and screenshots are intentionally outside this milestone.

## Run locally

Requirements: Node.js 20+ with npm, MongoDB Community Server or Atlas, and a private environment file. Email flows need SMTP. Google sign-in needs an authorized Google OAuth client.

~~~powershell
cd FE
npm ci
Copy-Item .env.example .env
npm run dev
~~~

Edit `FE/.env` with your own private values before starting. Do not commit it. `npm run dev` starts the API on `127.0.0.1:4000` and the Vite website on port `5173`, starting a local MongoDB process if a local URI is configured and no server is listening. Open [http://127.0.0.1:5173/](http://127.0.0.1:5173/). Keep the terminal running.

| Variable | Purpose |
| --- | --- |
| `MONGO_URI` | Local MongoDB or Atlas connection string |
| `JWT_SECRET` | Private token signing secret, at least 32 characters |
| `CLIENT_ORIGINS`, `APP_ORIGIN` | Browser origin and links in account email |
| `GOOGLE_CLIENT_ID` | Google sign-in, if enabled |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | Verification, reset, and Contact mail |
| `CONTACT_TO` | Contact inbox |
| `VITE_SHOW_FINAL_FEATURES` | Set to `false` only for an Evaluation 2 presentation |

Run `npm run dev:web` or `npm run dev:api` when starting the two processes separately. `npm run dev:lan` exposes the Vite site to another device on a trusted local network. Google sign-in and email links depend on their configured origins; a second device must use an origin those flows support.

## User journeys

1. **Create:** Open the editor, choose a grid, draw with pencil/fill/eraser, add frames, and preview with Studio. Motion Lab can generate editable in-between frames from poses and paths.
2. **Keep:** Browser saves and recovery work without an account. Sign in with a verified account to create a private cloud project and reopen it on another device.
3. **Convert:** Upload an image, choose crop or fit and a palette, download the pixel conversion, or use it as a reference while drawing.
4. **Share:** Publish a frozen artwork copy, choose visibility and tags, then find it in Gallery and on the artist profile.
5. **Collaborate:** Create a Room, invite another account as editor or viewer, draw, inspect ordered history and contributions, and save a named version.
6. **Join a challenge:** Read its schedule, grid and palette rules, create an entry, and submit before the server deadline. The ranking method depends on the challenge type.
7. **Get help:** Open Guides for the walkthrough or send a Contact message.

## API and data

| API prefix | Main responsibility |
| --- | --- |
| `GET /api/health` | API and database readiness |
| `/api/auth` | Registration, verification, login, sessions, Google linking, password reset |
| `/api/projects` | Owner-only cloud project CRUD |
| `/api/canvases` | Room membership, ordered changes, versions, contribution data |
| `/api/gallery` | Publishing, discovery, profiles, follows, reactions, comments, moderation |
| `/api/town-square` | Posts, replies, collaboration requests and decisions |
| `/api/challenges` | Hosting, entries, votes, review, results |
| `/api/notifications` | Activity feed and read state |
| `/api/contact` | Validated message delivery |

The [FE Postman collection](FE/postman/PixelVerse.postman_collection.json) has request examples for manual API checks. The earlier [Evaluation 2 collection](FE/postman/PixelVerse-Evaluation-2.postman_collection.json) focuses on health, login, and private project CRUD. Use disposable verified accounts and keep tokens out of screenshots and commits.

**Authentication flow:** manual registration creates a verification token and sends a link; login is allowed after verification. Passwords are salted and hashed. Google credentials are verified by the backend. Access tokens authorize API requests, while refresh sessions are tracked server side with an HTTP-only cookie. Private project routes filter by owner. Rooms additionally enforce owner, editor, and viewer roles.

## Algorithms

| Algorithm | How it works | Why it is used |
| --- | --- | --- |
| [Bresenham line](FE/frontend/js/canvas/tools.js) | Walks integer grid cells between pointer positions | Keeps quick pencil and eraser drags continuous |
| [Iterative flood fill](FE/frontend/js/canvas/tools.js) | Uses an explicit stack and four-way neighbours | Fills large regions without recursive stack overflow |
| [Palette + run-length codec](FE/frontend/js/core/codec.js) | Stores distinct colours once, then alternating run lengths and palette indexes | Reduces local/project payload size; `-1` represents transparency |
| [Median-cut palette](FE/frontend/js/image/palette.js) | Repeatedly divides colours across the widest channel | Reduces an imported image to a pixel-art palette |
| [Crop/fit sampling](FE/frontend/js/image/pixelate.js) | Maps an image rectangle to a square grid, handling transparency | Converts diverse image shapes into editable cells |
| [Reference comparison](FE/frontend/js/compare/similarity.js) | Classifies exact, close, wrong, missing, extra and empty cells | Gives accuracy feedback without awarding free points for empty padding |
| [Motion interpolation](FE/frontend/js/animation/motion.js) | Interpolates timed poses; inverse rasterization maps output cells back to the source | Generates editable frames without holes in scaled artwork |
| [Ordered Room deltas](FE/backend/canvases.js) | Validates strokes, appends sequenced changes, and replays history | Keeps multiple editors converged and supports undo/version history |
| [MongoDB lease](FE/backend/mongoLease.js) | Serializes mutations for a shared resource | Prevents conflicting room/challenge writes across API instances |
| [Challenge ranking](FE/backend/challengeScoring.js) | Applies server phases, versioned reference scores or vote totals, then deterministic tie order | Keeps submissions and results consistent |

## Edge cases and safeguards

| Situation | Expected behavior |
| --- | --- |
| Browser storage is full | Recovery keeps the current art and may discard large history payloads |
| Saved grid data is truncated | The decoder bounds dimensions and returns a partial/empty grid safely |
| Opening a cloud project would replace unsaved art | A separate local recovery copy is made first; opening stops if it cannot be saved |
| Guest calls a private project route | Authentication is required; owners cannot read or change each other's projects |
| Viewer attempts a Room edit | The server rejects the edit; saved Room history remains authoritative |
| Network drops during a Room session | Clients can resync from ordered history; presence can expire independently of art |
| Two Room strokes overlap | Server ordering and a MongoDB lease resolve mutation order |
| Challenge submitted late or with wrong grid/palette | Server time and validation reject the entry |
| Blank padding surrounds a fitted image | Reference scoring ignores empty/empty cells and penalizes extra paint |
| Email service is unavailable | Registration/reset/Contact return an error instead of claiming delivery |
| API or MongoDB is unavailable locally | Account and cloud flows fail visibly; browser-only drawing remains usable |

## Tests

The FE source was checked on **9 December 2026**:

- `npm run build`: passed.
- `npm test` without a test URI: 37 passed, 11 database tests skipped.
- `npm test` with a disposable local MongoDB replica set: **48 passed, 0 failed, 0 skipped**. This included auth, project ownership, Room history/live preview, Gallery, Town Square, Challenges, Contact, backups, and Vercel API routing.

To repeat the integration run, set `MONGO_TEST_URI` to a **disposable local** database named exactly `pixelverse_m2_integration_test`, then run `npm test`. The tests create and drop several named test databases. Never point this variable at a production Atlas database. The ordinary build and test commands are:

~~~powershell
cd FE
npm run build
npm test
~~~

Automated success does not replace browser checks for mobile layout, email delivery, Google prompts, or two-device Room behavior.

The dependency audit has **two unresolved critical advisories** in the MongoDB driver used by Mongoose 8. Updating Mongoose to 9 removed those advisories but failed the integration journey test, so this milestone keeps the version that passed all 48 tests. The team must validate a compatible driver/Mongoose upgrade before deploying FE.

## Postman

1. Import [PixelVerse.postman_collection.json](FE/postman/PixelVerse.postman_collection.json).
2. Set its base URL to `https://pixelverse-gilt.vercel.app`.
3. Start with `GET /api/health`. A healthy connected response should include `database: connected`.
4. Use a disposable verified account for login. Save the returned access token in a Postman variable.
5. Create, list, read, update, and delete a **test** project. Use the returned project ID for later requests.
6. Remove any test artwork or posts created during manual checks.

Postman cannot complete the Google account prompt; test that flow in a regular browser.

## Deployment

The existing live URL is [pixelverse-gilt.vercel.app](https://pixelverse-gilt.vercel.app/). The homepage and `/api/health` returned HTTP 200 during this documentation pass, and the health response reported `database: connected`. This push does **not** deploy or prove that the live deployment contains this FE milestone.

For a future Vercel deployment from this repository, choose **`FE` as the Root Directory**. Its `package.json`, `vite.config.js`, and `vercel.json` belong together. The Vite build writes `FE/dist/`. Vercel serves the pages and routes HTTP API requests to `FE/api/index.js`; the live endpoint uses `FE/api/live.js`. Configure MongoDB, JWT, OAuth, email, and origin values in private Vercel environment settings.

The current source also has `render.yaml` for an alternative host. Check email transport and live Room connection support on that host before using it.

## Team handoff

The remaining **approximately 20%** is for the next teammate to add and verify: Timed Challenges (pages, API routes, seed script, and integration/journey tests), re-enabling the final community UI gate, the MongoDB dependency security upgrade, cross-device and mobile QA, accessibility, performance under larger Rooms and Gallery feeds, production moderation and backup operations, deployment of the reviewed FE commit, and final polish. This is a planning split; the implementation and tests above describe what is actually in this push.

Start with the [FE quick start](FE/README.md), [frontend notes](FE/frontend/README.md), [backend notes](FE/backend/README.md), and [environment template](FE/.env.example). Keep future work in focused commits so each teammate's contribution is visible.
