# FE frontend

Vite builds the HTML entry pages and mounts React components from `react/pages/`. `react/app.jsx` starts the editor, image conversion, Gallery, account, Motion Lab, Rooms, Town Square, and Challenges browser modules after each page mounts. Drawing algorithms and API clients remain in `js/`.

The editor is `blank.html`, Create from Image is `image.html`, and the other pages include Gallery, Town Square, Challenges, Guides, Contact, and the landing page. Styles are in `css/`. The shipped tutorial is under `public/tutorial/`.

Run `npm run dev` or `npm run dev:web` from `FE/`. Vite proxies local `/api` requests to Express on port 4000; deployed requests use the same-origin API. Set `VITE_SHOW_FINAL_FEATURES=false` only for an Evaluation 2 presentation. The root [README](../../README.md) has the full FE guide.
