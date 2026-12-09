# FE backend

`app.js` configures Express and middleware. `routes/index.js` mounts health, authentication, cloud projects, canvases/Rooms, Gallery, Challenges, Contact, notifications, and Town Square. `controllers/` contains extracted request handlers, and `models/` defines Mongoose schemas and validation. Some feature-specific routers also contain handlers.

`index.js` starts the persistent local server. `../api/index.js` adapts Express for Vercel; `../api/live.js` handles the live Room endpoint. Browser code calls same-origin `/api`; MongoDB credentials remain server-side. Configure private `MONGO_URI`, `JWT_SECRET`, origins, and optional OAuth/SMTP values in the environment.

Run `npm test` from `FE/`. Integration suites require a disposable local `MONGO_TEST_URI`; the live Room suite needs a replica set. Do not run tests against production Atlas. The root [README](../../README.md) records the verified results and team handoff.
