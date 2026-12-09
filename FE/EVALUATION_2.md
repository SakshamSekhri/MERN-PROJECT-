# Second evaluation: backend demonstration

## Evaluation 2 presentation view

The local React version shows Town Square, Rooms, and Challenges by default. Set `VITE_SHOW_FINAL_FEATURES=false` before starting or building Vite to hide them for Evaluation 2. In that mode, the Home and Guides videos show the separate Evaluation 2 recording, which covers drawing, Studio, image conversion, accounts, cloud saving, publishing, Gallery, and profiles. The original full tutorial and final-evaluation features remain in the project. Remove that flag or set it to `true` to reveal them and select the full video again. This is a presentation gate in the frontend, not an API authorization boundary. The Evaluation 2 video lives at `frontend/public/tutorial/pixelverse-tour-evaluation-2.mp4`; the original full video remains at `frontend/assets/tutorial/pixelverse-tour-ava.mp4`.

The local React migration and unlocked final features have not been pushed or redeployed. Keep the Evaluation 2 GitHub version separate until you decide what to publish.

## Current deployment

- App and API: https://pixelverse-gilt.vercel.app
- Health endpoint: https://pixelverse-gilt.vercel.app/api/health
- Database: MongoDB Atlas, `pixelverse` database. The browser never connects to Atlas directly.
- Backend host: Vercel Node functions running the same Express app used locally. The API is deployed even though the code was uploaded by Vercel CLI rather than GitHub.
- The latest local route organization and focused Postman collection are prepared for the upcoming GitHub push. Redeploy after that push so the presented source and running deployment match.
- Render is **not named** in the supplied evaluation guidelines. If the evaluator requires Render specifically, a separate deployment is needed. Render Free currently blocks SMTP ports, so the app's email flows need an HTTPS mail provider before that deployment is feature-complete.

## Seven-point evidence map

| Requirement | What to show |
| --- | --- |
| Backend development | `backend/app.js` configures Express middleware; `backend/routes/index.js` mounts auth, projects, collaborative canvases, Gallery, challenges, Contact, notifications, and Town Square. |
| MVC | **Model:** `backend/models/index.js` and `backend/models/projectValidation.js`. **View:** the actual pages, styles, and browser modules in `frontend/`. **Controller:** `backend/controllers/projectsController.js` handles cloud-project CRUD and `backend/controllers/healthController.js` checks database health. **Route:** `backend/routes/projects.js` maps HTTP verbs and applies auth; `backend/routes/index.js` mounts all feature routers. Other feature routers keep their handlers co-located in `backend/`. |
| Backend deployment | Open `/api/health` and show HTTP 200 with `database: connected`; then show a live Gallery GET and a private project request. |
| API testing | Import `postman/PixelVerse-Evaluation-2.postman_collection.json`. Its `baseUrl` defaults to the deployed URL, and each request checks its expected response. Use a disposable verified email/password account, enter its credentials only in Postman variables, and run the ten requests in order. Do not put a password in a screenshot or commit it. The broader `PixelVerse.postman_collection.json` also covers Room, Gallery, Town Square, and challenge APIs. |
| Frontend integration | Production browser code calls same-origin `/api`, which resolves to the deployed Vercel Express function. Local Vite proxies `/api` to the local API only during development. |
| Same GitHub repository | **Pending:** this copy has no `.git` metadata or remote URL. Add these files to the exact repository used in evaluation 1; do not create a replacement repository. |
| One repository, two folders | `frontend/` is the real browser source. `backend/` is the real Express and Mongoose source. `api/` contains Vercel entry points. |

## Postman walk-through

1. Import `PixelVerse-Evaluation-2.postman_collection.json`. Confirm `baseUrl` is `https://pixelverse-gilt.vercel.app`.
2. Run **Health**. Expect `200` and `database: connected`.
3. Put a disposable verified account's email and password in collection variables. Run **Login**. Expect `200`; the test script stores `accessToken` in the collection variable.
4. Run **Private projects require authentication**. Expect `401` with no token.
5. Run **Create project**. Expect `201`; the test script stores `projectId`.
6. Run **List projects** and **Read project**. Expect `200`, and the ID and title created above.
7. Run **Update project**. Expect `200` and the new title. Read again to prove persistence in Atlas.
8. Run **Delete project**. Expect `204`. Read again; expect `404`.

## Viva prompts

- **Node.js:** the JavaScript runtime on the server; it starts Express and handles asynchronous I/O.
- **Express:** maps HTTP methods and paths to middleware and handlers. `app.js` registers CORS, JSON parsing, routes, and an error handler.
- **Middleware:** functions in the request pipeline. `requireAuth` verifies the session before project routes run.
- **MVC:** MongoDB/Mongoose models store data, browser pages render it, controllers validate requests and perform operations, and routes map endpoints to controllers.
- **REST CRUD:** `POST /api/projects` creates, `GET` reads, `PUT` updates, and `DELETE` removes a private canvas project.
- **Authentication:** passwords are salted and hashed; Google identity tokens are verified server-side; the API issues short-lived access tokens and manages a persistent session.
- **MongoDB Atlas:** stores users, canvases, ordered pixel deltas, publications, comments, follows, challenges, and Town Square data. `MONGO_URI` is a server secret.
- **Local versus deployed:** local development uses Vite plus Express; production uses Vercel static pages plus Express functions. Both call `/api` from the frontend.

Do a real Postman run with your disposable account immediately before presenting. The public read endpoints and health check can be checked without credentials; authenticated CRUD cannot be verified without that account.

## Verification completed locally

On 2026-10-25, `npm run build` succeeded and all 33 tests passed against a disposable local MongoDB replica set with sequential test execution. The deployed public `/api/health` returned HTTP 200 with `database: connected`; public Gallery returned HTTP 200 and private Projects without a token returned HTTP 401. The final local route layout and focused Postman collection still need to be pushed to the original GitHub repository and redeployed before presentation.
