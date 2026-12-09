# PixelVerse evaluation pack

This project extends the original pixel editor. The original canvas, reference-image workflow, frames, onion skin, local recovery, and replay remain the base of the application.

## What to demonstrate

| Area | Working flow | Where to show it |
| --- | --- | --- |
| Drawing | Pixel tools, frames, onion skin, replay, local backup | `blank.html` |
| Image conversion | Upload an image, choose framing, palette and method, then edit its pixels | `image.html` |
| Accounts | Email verification, password reset, Google sign-in, session restoration | Account dialog |
| Cloud | Create, reopen, update and delete a private project | Account dialog and Postman |
| Collaboration | Invite members, edit one room, watch online/drawing status, replay changes, inspect contributions, save a version | Rooms in the editor |
| Gallery | Publish a fixed copy, find art by title or tag, save a post, follow an artist, react and comment | `gallery.html` |
| Town Square | Post an update, request to join a collaboration, host review, accepted Room entry | `town-square.html` |
| Challenges | Host a timed creative or reference challenge, enter and see voting or accuracy-based ranks | `challenges.html` |
| Help | Floating guides, walkthrough video and written steps | `guides.html` |

## Architecture

```mermaid
flowchart LR
  B[Browser: original HTML, CSS, JavaScript] -->|same-origin /api| E[Express API]
  B -->|offline recovery| L[localStorage]
  E -->|Mongoose| M[(MongoDB)]
  E -->|email verification/reset| S[SMTP]
  B -->|identity token| G[Google Identity Services]
  E -->|verify token| G
  E -->|built pages in production| B
```

The editor sends room strokes as ordered pixel deltas. Express validates the contributor and appends them to MongoDB. Members poll history and replay deltas in sequence. A room can have named versions and an owner archive when dismissed. The UI shows presence from short-lived heartbeats; presence is informational and is not the source of truth for artwork.

```mermaid
erDiagram
  USER ||--o{ CANVAS : owns
  CANVAS ||--o{ PIXEL_DELTA : records
  CANVAS ||--o{ CANVAS_VERSION : snapshots
  USER ||--o{ ARTWORK : publishes
  ARTWORK ||--o{ ARTWORK_BOOKMARK : saved_by
  USER ||--o{ ARTWORK_BOOKMARK : saves
  ARTWORK ||--o{ ARTWORK_COMMENT : receives
  USER ||--o{ TOWN_POST : writes
  TOWN_POST ||--o{ TOWN_JOIN_REQUEST : receives
  USER ||--o{ CHALLENGE : hosts
  CHALLENGE ||--o{ CHALLENGE_ENTRY : receives
```

## Evaluation 2 demo (about 8–10 minutes)

1. Open the original editor. Draw a few pixels, add a frame, show onion skin and replay. Reload and show the local copy still exists.
2. Sign in using a prepared test account. Save to cloud, reopen the project, change one pixel, and save again.
3. Open a second independent browser session with a second test account. Create a Room from the first account, join from the second, draw from both, then show online/drawing presence, history, contributor counts, and a named version.
4. Publish a finished canvas. In Gallery, search by title and tag, save it from the second account, open its profile, follow the artist, react and comment.
5. Show one Town Square collaboration request and the host's private approval flow.
6. In Postman, run the login, project CRUD, Gallery and Room requests from `postman/PixelVerse.postman_collection.json`. Use disposable test artwork and delete it afterward.

## Final evaluation demo (about 8–10 minutes)

1. Open the walkthrough and interactive guides. Show the current UI rather than explaining from static slides.
2. Convert an image into pixel art and edit its result. Explain how crop and fit affect a reference challenge and why blank padding does not award accuracy points.
3. Host a challenge, show its schedule and palette restrictions, submit an entry, and explain the creative-vote or reference-accuracy ranking rule. Use seeded or time-shifted demo challenges to show the finished phase.
4. Show a Town Square request moving from applicant to host approval and into a live Room. Save a version, dismiss the Room, and reopen the owner's preserved artwork archive.
5. Show Gallery discovery, artist profile and Following, saved art, comments, Activity, report/moderation controls, and a small-screen layout.
6. Show the deployed HTTPS address, a real second-device sign-in, `/api/health`, and one database backup/restore rehearsal if deployment is complete.

## Manual test record

Use two test accounts and avoid real personal passwords in Postman collections or screenshots. Record a date, browser/device, expected result, observed result, and screenshot for each row.

| Check | Expected result | Status |
| --- | --- | --- |
| Draw, reload, undo, replay | Same artwork and ordered history | Recheck in browser |
| Convert crop and fit; compare accuracy | Fit padding awards no free match points | Automated scoring test passed |
| Save/open/delete cloud project | Correct owner sees the project; other account gets denied | Integration test needs database access |
| Google and email sign-in; refresh | Session restores on same origin | Recheck in browser |
| Two members draw in one Room | Both receive the same ordered state | Integration test needs database access |
| Leave and dismiss Room | Member leave retains art; owner receives archive | Integration test needs database access |
| Publish, search title/tag, bookmark | Public art appears; private art does not | Focused integration test passed earlier; rerun before final sign-off |
| Follow, react, comment, report | Public profile and counts update with correct permissions | Integration test needs database access |
| Town join request and host approval | Only host and applicant see request details | Integration test needs database access |
| Challenge deadline, submission, rank | Server time and scoring rules control result | Integration test needs database access |
| Keyboard and phone layout | Controls remain reachable and readable | Recheck after latest UI changes |
| Production backup/restore | Archive verifies and restores to empty database | Rehearse on deployment |

On 2026-10-25, the reorganized source built successfully. The complete suite passed **33/33 tests** against a disposable local MongoDB replica set when run sequentially (`--test-concurrency=1`). This includes account/project CRUD, Room history and live previews, Gallery, challenges, Town Square, database backup/restore, and Vercel route integration. The ordinary `npm test` command without a disposable `MONGO_TEST_URI` passes 22 checks and skips 11 database integration checks. Do not run integration tests against the production Atlas database.

## Launch gate

`LAUNCH.md` is the production runbook. PixelVerse is deployed at `https://pixelverse-gilt.vercel.app`; the deployed Express API reports Atlas connected. The Gmail app password previously shared in this conversation must be rotated. Real-device checks, a deployed backup rehearsal, and the original GitHub repository connection remain separate evaluation tasks. See `EVALUATION_2.md` for the current backend presentation flow.
