<p align="center"><a href="https://pixelverse-gilt.vercel.app/"><img src="docs/pixelverse-banner.svg" alt="Open the live PixelVerse site" width="100%"></a></p>

<h1 align="center">🎮 PixelVerse</h1>
<p align="center"><strong>Draw pixels. Animate stories. Create together.</strong><br>A pixel-art studio and creative community built with React, Express, MongoDB, and WebSockets.</p>
<p align="center"><a href="https://pixelverse-gilt.vercel.app/">🌐 Live site</a> &nbsp;·&nbsp; <a href="https://pixelverse-gilt.vercel.app/blank.html">🎨 Open editor</a> &nbsp;·&nbsp; <a href="https://pixelverse-gilt.vercel.app/gallery.html">🖼️ Gallery</a> &nbsp;·&nbsp; <a href="https://pixelverse-gilt.vercel.app/tutorial/pixelverse-tour-ava-motion.mp4">▶️ Watch tour</a></p>

| ✨ Create | ☁️ Keep | 🤝 Connect |
| :--- | :--- | :--- |
| Draw, convert images, animate frames, and export pixel art. | Recover drafts locally or save private projects to MongoDB. | Publish to Gallery, collaborate in Rooms, and join community Challenges. |

> **Final Evaluation source:** `CE1/` and `CE2/` preserve earlier evaluations; `FE/` contains the complete feature source from the three-person team. The [existing deployment](https://pixelverse-gilt.vercel.app/) may differ from this checkout. Release checks and the MongoDB dependency advisory are listed below; pushing documentation does not deploy FE.

<details>
<summary><strong>🧭 Explore the documentation</strong></summary>

- [Features at a glance](#features-at-a-glance)
- [Watch the walkthrough](#watch-the-walkthrough)
- [Data model](#data-model)
- [Architecture](#architecture)
- [Technology stack](#technology-stack)
- [Application flow](#application-flow)
- [Repository structure](#repository-structure)
- [Run locally](#run-locally)
- [User journeys](#user-journeys)
- [API and data](#api-and-data)
- [Authentication and permissions](#authentication-and-permissions)
- [Algorithms](#algorithms)
- [Edge cases and safeguards](#edge-cases-and-safeguards)
- [Tests](#tests)
- [Validation pipeline](#validation-pipeline)
- [Postman](#postman)
- [Deployment](#deployment)
- [Team handoff](#team-handoff)

</details>

## Features at a glance

<p align="center"><img src="docs/pixelverse-showcase.svg" alt="Pixel art panels showing creation, animation, and sharing in PixelVerse" width="100%"></p>

| Area | Current GitHub checkout |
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
| Help | Guides, Contact, Changelog, and full or Evaluation 2 tutorial media |

All major FE feature areas are present in the source tree. The remaining work is release hardening and verification; see [Team handoff](#team-handoff).

## Watch the walkthrough

[![Watch the PixelVerse guided tutorial](docs/pixelverse-video.svg)](https://pixelverse-gilt.vercel.app/tutorial/pixelverse-tour-ava-motion.mp4)

Click the card to play the [full FE walkthrough](https://pixelverse-gilt.vercel.app/tutorial/pixelverse-tour-ava-motion.mp4) in your browser. It covers canvas tools, animation, image conversion, cloud saves, Gallery, Rooms, Town Square, and Challenges. For the video with chapter controls and [English captions](FE/frontend/public/tutorial/pixelverse-tour.vtt), open the [Guides page](https://pixelverse-gilt.vercel.app/guides.html). The [Evaluation 2 cut](FE/frontend/public/tutorial/pixelverse-tour-evaluation-2.mp4) and its [captions](FE/frontend/public/tutorial/pixelverse-tour-evaluation-2.vtt) are also in the repository.

### Where artwork lives

| Data | Storage | Scope |
| --- | --- | --- |
| Current draft and recovery copies | Browser storage | Current browser profile and origin |
| Private cloud project | MongoDB through Express | Project owner |
| Published artwork | Separate frozen MongoDB record | Public, unlisted link, or author only |
| Room history, versions, membership | MongoDB | Members according to role |
| Account, session, notifications | MongoDB | Signed-in user and authorized API flows |

A Gallery post is a snapshot. Editing its source project later does not silently change the published art.

## Data model

~~~mermaid
erDiagram
  USER ||--o{ SESSION : starts
  USER ||--o{ CANVAS : owns
  USER ||--o{ ARTWORK : publishes
  USER ||--o{ ACTIVITY_NOTIFICATION : receives
  CANVAS ||--o{ PIXEL_DELTA : records
  CANVAS ||--o{ CANVAS_VERSION : saves
  ARTWORK ||--o{ ARTWORK_COMMENT : receives
  USER ||--o{ ARTWORK_COMMENT : writes
  USER ||--o{ TOWN_POST : authors
  TOWN_POST ||--o{ TOWN_REPLY : receives
  TOWN_POST ||--o{ TOWN_JOIN_REQUEST : receives
  USER ||--o{ CHALLENGE : hosts
  CHALLENGE ||--o{ CHALLENGE_ENTRY : accepts
  USER ||--o{ CHALLENGE_ENTRY : submits
  CHALLENGE_ENTRY ||--o{ CHALLENGE_VOTE : receives
~~~

`Canvas` holds private cloud projects and collaborative Room data. Room deltas and versions preserve ordered history; Gallery `Artwork` holds a separate frozen publication. Town Square posts have replies and join requests; Challenges have frozen entries and votes. Follows, reactions, bookmarks, reports, and moderation actions also live in related MongoDB collections. The browser reaches these collections only through authorized API routes.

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
| HTTP backend | Node.js and Express 5 | Validation, authentication, authorization, project CRUD, Gallery, Rooms, Town Square, Challenges, and Contact |
| Data layer | MongoDB with Mongoose 8 | Accounts, projects, published artwork, Room history, community posts, Challenge entries, and indexes |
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
├── docs/                        Original SVG banner and video artwork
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

Generated `dist/`, `node_modules/`, local MongoDB files, backups, `.vercel/`, and private `.env` files are not part of the repository. This documentation update adds original SVG artwork and no screenshots.

## Run locally

Requirements: Node.js 20+ with npm, MongoDB Community Server or Atlas, and a private environment file. Email flows need SMTP. Google sign-in needs an authorized Google OAuth client.

~~~powershell
cd FE
npm ci
Copy-Item .env.example .env
npm run dev
~~~

Edit `FE/.env` with your own private values before starting. Do not commit it. Keep `VITE_SHOW_FINAL_FEATURES=true` to show Rooms, Town Square, Challenges, and the full tutorial. `npm run dev` starts the API on `127.0.0.1:4000` and the Vite website on port `5173`, starting a local MongoDB process if a local URI is configured and no server is listening. Open [http://127.0.0.1:5173/](http://127.0.0.1:5173/). Keep the terminal running.

| Variable | Purpose |
| --- | --- |
| `MONGO_URI` | Local MongoDB or Atlas connection string |
| `JWT_SECRET` | Private token signing secret, at least 32 characters |
| `CLIENT_ORIGINS`, `APP_ORIGIN` | Browser origin and links in account email |
| `GOOGLE_CLIENT_ID` | Google sign-in, if enabled |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | Verification, reset, and Contact mail |
| `CONTACT_TO` | Contact inbox |
| `VITE_SHOW_FINAL_FEATURES` | Set to `true` for the full FE navigation and full tutorial; `false` presents the Evaluation 2 subset |

Run `npm run dev:web` or `npm run dev:api` when starting the two processes separately. `npm run dev:lan` exposes the Vite site to another device on a trusted local network. Google sign-in and email links depend on their configured origins; a second device must use an origin those flows support.

## User journeys

1. **Create:** Open the editor, choose a grid, draw with pencil/fill/eraser, add frames, and preview with Studio. Motion Lab can generate editable in-between frames from poses and paths.
2. **Keep:** Browser saves and recovery work without an account. Sign in with a verified account to create a private cloud project and reopen it on another device.
3. **Convert:** Upload an image, choose crop or fit and a palette, download the pixel conversion, or use it as a reference while drawing.
4. **Share:** Publish a frozen artwork copy, choose visibility and tags, then find it in Gallery and on the artist profile.
5. **Collaborate:** Create a Room, invite an editor or viewer, draw together, inspect ordered history and contributions, and save a named version. Town Square collaboration posts can lead accepted artists into a Room.
6. **Join a challenge:** Read its schedule, grid and palette rules, create one frozen entry, and submit before the server deadline. Creative and reference challenges use different ranking methods.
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

The [FE Postman collection](FE/postman/PixelVerse.postman_collection.json) currently contains health, account, cloud project, Room, and Gallery examples. Town Square and Challenges routes exist in source and tests, but their manual Postman requests still need to be added. The earlier [Evaluation 2 collection](FE/postman/PixelVerse-Evaluation-2.postman_collection.json) focuses on health, login, and private project CRUD. Use disposable verified accounts and keep tokens out of screenshots and commits.

## Authentication and permissions

~~~mermaid
sequenceDiagram
  actor Artist
  participant Browser
  participant API as Express API
  participant DB as MongoDB
  participant Mail as SMTP
  participant Google as Google Identity
  Artist->>Browser: Sign up with email and password
  Browser->>API: POST registration details
  API->>DB: Store salted password hash and verification state
  API->>Mail: Send verification link
  Artist->>API: Open verification link
  API->>DB: Mark email verified
  Artist->>Browser: Sign in or choose Google
  Browser->>API: Credentials or Google identity token
  API->>Google: Verify Google token when used
  API->>DB: Check account and refresh session
  API-->>Browser: Access token + HTTP-only refresh cookie
  Browser->>API: Project or Gallery request with access token
  API->>DB: Enforce owner, author, or Room role
  DB-->>API: Authorized data
  API-->>Browser: Response
~~~

Passwords are salted and hashed; the browser does not receive a password hash or MongoDB credential. The API checks the account again on protected requests. Password-reset and verification links depend on configured SMTP and the correct public `APP_ORIGIN`.

| Actor | Allowed action in FE |
| --- | --- |
| Guest | Draw and recover local artwork, browse public Gallery content |
| Verified account | Save private cloud projects, publish art, save or react to artwork, and manage their profile |
| Cloud project owner | Read, change, or delete only their own project |
| Room viewer / editor / owner | Read-only view / edit pixels / manage membership and versions; server checks the role |
| Artwork author / moderator | Manage their own post / review reported content according to moderator permissions |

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
| [MongoDB lease](FE/backend/mongoLease.js) | Serializes mutations for a shared resource | Prevents conflicting Room and Challenge writes across API instances |
| [Challenge ranking](FE/backend/challengeScoring.js) | Implements versioned reference scores, vote totals, and deterministic ties | Keeps submissions and results consistent |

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

The latest full FE source was checked on **10 December 2026** in an isolated Git worktree:

- `npm run build`: passed.
- `npm test` without a test URI: 37 passed, 11 database tests skipped.
- `npm test` with a disposable local MongoDB replica set: **48 passed, 0 failed, 0 skipped**. This included auth, project ownership, Room history/live preview, Gallery, Town Square, Challenges, Contact, backups, and Vercel API routing.

An isolated `npm ci` attempt could not finish because this computer's system drive ran out of space. The build and tests used the existing dependency installation from the same committed lockfile. The disposable database ran on a separate drive and was removed after the test run.

To repeat the integration run, set `MONGO_TEST_URI` to a **disposable local** database named exactly `pixelverse_m2_integration_test`, then run `npm test`. The tests create and drop several named test databases. Never point this variable at a production Atlas database. The ordinary build and test commands are:

~~~powershell
cd FE
npm run build
npm test
~~~

Automated success does not replace browser checks for mobile layout, email delivery, Google prompts, or two-device Room behavior.

The dependency audit has **two unresolved critical advisories** in the MongoDB driver used by Mongoose 8. A trial Mongoose 9 upgrade failed an integration journey, so FE keeps the version that passed all 48 current tests. The team must validate a compatible driver/Mongoose upgrade before deploying FE.

## Validation pipeline

This is the **manual release checklist**, not a claim that GitHub Actions or automatic deployment is configured:

~~~mermaid
flowchart LR
  A[Checkout FE source] --> B[npm ci]
  B --> C[npm run build]
  C --> D[npm test: unit and API checks]
  D --> E[Disposable MongoDB replica set]
  E --> F[Run all integration tests]
  F --> G[Postman: health, auth, CRUD, Gallery, Rooms, community]
  G --> H[Browser: editor, mobile, email, Google, two-device Room]
  H --> I[Dependency and secret review]
  I -->|all gates pass| J[Deploy FE later]
  I -->|blocker| K[Fix and repeat checks]
  K --> B
~~~

The repository reached the build and automated-test stages in this pipeline. The FE Postman collection still needs Town Square and Challenges examples, and manual browser coverage plus the MongoDB driver advisories remain open. A passing build alone does not establish production readiness.

## Postman

1. Import [PixelVerse.postman_collection.json](FE/postman/PixelVerse.postman_collection.json).
2. Set its base URL to `https://pixelverse-gilt.vercel.app`.
3. Start with `GET /api/health`. A healthy connected response should include `database: connected`.
4. Use a disposable verified account for login. Save the returned access token in a Postman variable.
5. Create, list, read, update, and delete a **test** project. Use the returned project ID for later requests.
6. Remove any test projects or artwork created during manual checks.

Postman cannot complete the Google account prompt; test that flow in a regular browser.

## Deployment

The existing live URL is [pixelverse-gilt.vercel.app](https://pixelverse-gilt.vercel.app/). The homepage, `/api/health`, and the Evaluation 2 video returned HTTP 200 during this documentation pass. Updating this README does **not** deploy FE or prove that the live deployment matches the latest source.

For a future Vercel deployment from this repository, choose **`FE` as the Root Directory**. Its `package.json`, `vite.config.js`, and `vercel.json` belong together. The Vite build writes `FE/dist/`. Vercel serves the pages and routes HTTP API requests to `FE/api/index.js`; the live endpoint uses `FE/api/live.js`. Configure MongoDB, JWT, OAuth, email, and origin values in private Vercel environment settings.

The current source also has `render.yaml` for an alternative host. Check email transport and live Room connection support on that host before using it. Resolve the security advisories and finish browser and API release checks before deploying this FE source.

## Team handoff

The three-person team has now contributed the editor, Gallery, Rooms, Town Square, and Challenges feature source. Remaining work is release hardening:

1. Add Town Square and Challenges requests to the [FE Postman collection](FE/postman/PixelVerse.postman_collection.json), then manually verify health, sign-in, project CRUD, publishing, and community flows against the intended deployment.
2. Validate a compatible MongoDB driver/Mongoose update that clears the two critical advisories while keeping the full integration suite green.
3. Check mobile layouts, accessibility, verification/reset email delivery, Google prompts, and two-device Room behavior on the target HTTPS origin.
4. Review Gallery/Room performance and moderation or backup operations, then deploy only after the release checks pass.

Keep [`.env.example`](FE/.env.example) as the public template and put real credentials only in private environment settings. The original banner and linked videos are documentation assets; no screenshots were added by this README update.
