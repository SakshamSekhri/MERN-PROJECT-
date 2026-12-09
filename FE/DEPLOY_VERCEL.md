# Deploy PixelVerse on Vercel

## Current production deployment

PixelVerse is deployed at **https://pixelverse-gilt.vercel.app** on the Vercel Hobby plan. The site is public, the Express API reports Atlas connected, and the Contact form has sent a test message through the configured SMTP account. This deployment was made with the Vercel CLI; edits to local files require another `vercel deploy --prod` until a Git repository is connected.

The existing multi-page Vite UI is built into `dist/`. Vercel serves those pages and assets directly. Ordinary requests under `/api/*` go to the Express app through `api/index.js`; the Room WebSocket upgrade at `/api/auth/live` goes to `api/live.js`. Both use the same HTTPS origin as the pages. MongoDB Atlas stores accounts, cloud projects, artwork, Rooms, and challenges. The local MongoDB process and `npm run dev` are for development only.

## Before importing the project

1. Put the project in a private or public Git repository without `.env`, `.mongo-data`, `.mongo-vercel-test`, `backups`, or `node_modules`. The existing `.gitignore` excludes them. If the repository contains the outer `pixelverse_tablet_responsive` folder, choose **`pixelverse_tablet` as the Vercel Root Directory**. `vercel.json` and `package.json` must be in that root.
2. Use the existing Atlas database that was initialized by the local API. The Vercel function reuses database connections but does not run index migrations on requests. In Atlas Network Access, allow connections from the deployment. Vercel Hobby does not give this project a fixed outbound IP; review Atlas's network-access options and protect the database with a dedicated, least-privilege user and a strong password. A temporary rule for your laptop's IP does not admit Vercel.
3. Rotate the Gmail app password shared earlier in chat, then save the replacement only in Vercel's environment variables. Do not commit or paste secrets into Git.

## Vercel project settings

Import the repository into Vercel. Select the root directory above, then use the included `vercel.json`: Vite framework, `npm run build`, `dist` output, an Express API function, and a Room WebSocket function. Keep the generated `*.vercel.app` production domain; a purchased domain is unnecessary.

Set these **Production** environment variables in Vercel Project Settings (the values below are descriptions, not literal credentials):

| Name | Value |
| --- | --- |
| `MONGO_URI` | Optional complete Atlas URI; useful for local development |
| `MONGO_USER` | Atlas database username for Vercel (currently `USER`) |
| `MONGO_PASSWORD` | Password for that database user; save as a Vercel Secret |
| `MONGO_HOST` | Atlas cluster host, without `mongodb+srv://` |
| `MONGO_DB` | `pixelverse` |
| `JWT_SECRET` | New private random value of at least 32 characters |
| `GOOGLE_CLIENT_ID` | PIXELVERSE Web OAuth client ID ending in `.apps.googleusercontent.com` |
| `SMTP_HOST` | `smtp.gmail.com` |
| `SMTP_PORT` | `465` |
| `SMTP_USER` | Dedicated sender email address |
| `SMTP_PASS` | Newly rotated Gmail app password |
| `MAIL_FROM` | Sender address displayed on PixelVerse email |
| `CONTACT_TO` | Optional inbox for Contact messages; defaults to `SMTP_USER` |
| `APP_ORIGIN` | `https://YOUR-PRODUCTION-DOMAIN.vercel.app/blank.html` |
| `CLIENT_ORIGINS` | `https://YOUR-PRODUCTION-DOMAIN.vercel.app` with no trailing slash |

Use either `MONGO_URI` or the four separate `MONGO_*` fields above. The deployed app uses the separate fields so the password can be pasted into Vercel without building a URI by hand. The Atlas user has the `pixelverseAppRW` custom role, which grants `readWrite` on only the `pixelverse` database. Use `SMTP_URL` instead of the separate SMTP host/user/password fields only if you have a correctly encoded SMTP URL. Do not copy the local `PORT`, `localhost` origins, or local MongoDB URI into Vercel. Environment changes need a new deployment.

The exact `https://pixelverse-gilt.vercel.app` origin is in **Authorized JavaScript origins** for the PIXELVERSE Google web client. Keep the existing localhost origins for development. Google's audience is still in **Testing**; Google says the test-user restriction has an exception for Sign in with Google requesting only basic name, email, and profile. PixelVerse uses that basic sign-in flow. Test it in Chrome or Edge on a separate device before presenting it as verified there. Email/password sign-in is separate.

## Verify the deployed URL

1. Open `/api/health` on the production domain. It must return `database: connected`.
2. Open `/`, `/blank.html`, `/image.html`, `/gallery.html`, `/town-square.html`, `/challenges.html`, and `/guides.html`. Check the tutorial video loads.
3. In a real browser, create and verify an email account, sign in with Google, reset a password, and send a Contact message. Check the inbox and spam folder.
4. In two independent browser sessions, save and reopen a cloud project, draw in one Room, leave and rejoin, publish artwork, follow an artist, and submit to a challenge. Confirm both users see the same Room event order and that gallery reactions persist.
5. Run the Postman collection against the public `/api` URL using disposable accounts, then remove the test content. Make a manual Atlas backup and verify it separately.

## Hosting limits

Vercel Functions limit request and response bodies to 4.5 MB; the Express JSON parser uses a 4 MB limit on Vercel so an oversized save gets a clear 413 response. Export especially large projects as a local file. Room previews use WebSockets and short-lived MongoDB relay events across function instances. Saved pixels still use the ordered history API; it polls slowly as a recovery path, or faster if the socket is unavailable. WebSocket connections, relay writes, and recovery polls consume free-tier allowances. Atlas Free limits concurrent change streams, so larger public rooms need capacity planning. The database-backed mutation lock keeps Room strokes and challenge entry caps ordered across function instances.

Atlas network access currently permits connections from any IPv4 address because Vercel Hobby has changing outbound IPs. Keep the dedicated database user limited to `pixelverse` and its password private. Rotate the Gmail app password that was previously shared in chat before treating this as a long-term public service.

References: [Vite with Vercel Functions](https://vercel.com/docs/frameworks/frontend/vite), [Vercel configuration](https://vercel.com/docs/project-configuration/vercel-json), [function payload limit](https://vercel.com/docs/functions/limitations), [Google authorized origins](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid), [Google OAuth audience](https://support.google.com/cloud/answer/15549945?hl=en).
