# M7 launch runbook

PixelVerse can run as one Node service: build the existing HTML entry points with Vite, then run the Express API in production mode. Express serves `dist/` and `/api` from the same HTTPS origin. For Vercel, `DEPLOY_VERCEL.md` serves the Vite build statically and routes `/api/*` to a Node function on that same origin. This keeps refresh cookies and Google sign-in on one site. The alternative no-cost Render path is in `DEPLOY_FREE.md`; no public service has been deployed yet, and a purchased domain is unnecessary.

## Before exposing the site

1. Choose an HTTPS host for a persistent Node process and a durable MongoDB database. Use one API instance for now: room and challenge write locks are process-local.
2. Configure `MONGO_URI`, a new private `JWT_SECRET` of at least 32 characters, `GOOGLE_CLIENT_ID`, SMTP settings, `MAIL_FROM`, `APP_ORIGIN` (the full HTTPS URL to `blank.html`), and `CLIENT_ORIGINS` (the exact HTTPS site origin). Production startup refuses missing or local-only values. Keep `.env` and database backups private.
3. Add the public HTTPS origin to the Google web client's authorized JavaScript origins. Finish the Google consent-screen publishing or test-user setup for the intended audience. Test a real sign-in on the public domain.
4. Rotate any credential that was shared outside the private environment before launch, including the Gmail SMTP app password previously pasted into the project conversation. Check verification and reset messages in a real inbox.
5. Install dependencies, run the test suite against a disposable MongoDB database, and build the static pages. Confirm `index.html`, `blank.html`, `image.html`, `gallery.html`, `challenges.html`, `guides.html`, `changelog.html`, and `contact.html` load on the production origin. Set `CONTACT_TO` to the support inbox if it differs from `SMTP_USER`, and send one contact message to verify delivery.
   Grant moderator access only to a verified operator account using `npm run moderator -- --grant <email>` against the intended database. The same command with `--revoke` removes it; public API calls cannot grant the role.
6. Configure an external HTTPS uptime check for `/api/health`. It returns 503 while MongoDB is disconnected. The API logs request IDs for failed requests and responses taking at least one second; send host logs to a retained log service and alert on repeated failures.

## Database recovery

Stop writes to the API before taking an archive; the local backup script reads collections in order and does not provide a multi-collection snapshot while users are writing. Run `npm run backup:db -- <new-directory>` with `MONGO_URI` set. It stores canonical Extended JSON, including MongoDB IDs and dates, with a SHA-256 checksum and count for each collection. Keep this directory private and copy it to a separate, encrypted storage location. `backups/` is ignored by Git.

Run `npm run restore:db -- <directory> --verify-only` to check the archive. For a restore rehearsal, point `RESTORE_URI` at a **different, empty** database and run `npm run restore:db -- <directory>`. The restore refuses the source database and a nonempty target. Start the API against the restored database to recreate application indexes, then check projects, room history, posts, and challenge entries. Never first test a restore against the live database.

The browser's **Export .json** saves an individual local project, including its replay journal. On another origin or device, use **Choose project .json** in Account, review the frame/grid/history preview, then **Import to cloud**. This leaves the current canvas untouched. Cloud-open recovery copies remain in browser storage and appear in Account. They are separate from server database archives and do not replace them.

## Local verification completed

- Existing Phase 1 pages remained the production build entry points. Phone and tablet checks found no horizontal overflow on the landing page, editor, gallery, challenges, or reference upload page.
- A keyboard user can focus the editor canvas, move by cell with arrow keys, apply the selected tool with Enter or Space, and undo with Ctrl+Z. Save and account status messages announce changes.
- A browser check painted a cell, reloaded, restored the local project and replay, then made and undid a new stroke.
- A disposable production-mode smoke check returned 200 for the built landing, editor, reference, gallery, and challenge pages and `/api/health`. The full 19-test suite passed with `MONGO_TEST_URI` pointing to a disposable database, including the account, room, gallery, and challenge journey.
- The archive integration check restored users, artwork, room deltas, IDs, and dates into an empty disposable database; it rejected modified archives and an occupied restore target.
- The verified operator account `sakshamsekhri51@gmail.com` has moderator access in the local database. Provision the intended production database separately when hosting is chosen.
- A local single-process room load check with eight members, 120 history polls, and 15 writes measured 62 ms at the 95th percentile for poll responses. This supports the current one-second polling model for small rooms. It does not establish internet-scale capacity or multi-instance safety.

## Remaining public-launch checks

Choose the host's HTTPS address, wire its Node process and MongoDB, provision a moderator account, test Google and SMTP on that address, run a real device flow, rehearse a backup and restore with the deployed database, and measure production traffic before increasing room size or API replicas. If polling latency or request volume becomes excessive, move room delivery to WebSockets while retaining the ordered delta format.
