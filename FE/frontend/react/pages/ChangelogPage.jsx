// Converted from the original PixelVerse page. Keep element IDs used by the drawing modules.
import React from 'react';

export default function ChangelogPage() {
  return <>
    {"\n"}
    <header className="topbar gallery-topbar">
      {"\n"}
      <a href="index.html" className="topbar__back" title="Back to home">
        {"←"}
      </a>
      {"\n"}
      <a href="index.html" className="topbar__brand">
        {"PIXEL"}
        <span className="logo__accent">
          {"VERSE"}
        </span>
      </a>
      {"\n"}
      <span className="topbar__crumb">
        {"/ CHANGELOG"}
      </span>
      {"\n"}
      <div className="topbar__spacer">
      </div>
      {"\n"}
      <a className="btn btn--ghost" href="guides.html">
        {"Guides"}
      </a>
      {"\n"}
      <a className="btn btn--sun" href="blank.html">
        {"Open canvas"}
      </a>
      {"\n"}
    </header>
    {"\n"}
    <main className="gallery-main changelog-main">
      {"\n"}
      <div className="gallery-hero">
        {"\n"}
        <p className="gallery-kicker">
          {"BUILD HISTORY"}
        </p>
        {"\n"}
        <h1>
          {"What’s new in PixelVerse"}
        </h1>
        {"\n"}
        <p>
          {"A record of the features added to the project so far."}
        </p>
        {"\n"}
      </div>
      {"\n"}
      <div className="changelog-layout">
        {"\n"}
        <div className="changelog-timeline" aria-label="PixelVerse development updates">
          {"\n"}
          <section className="gallery-panel changelog-entry changelog-entry--latest" aria-labelledby="update-room-clear-order">
            <div className="changelog-meta">
              <time dateTime="2026-12-09">9 DEC 2026</time>
              <span>ROOMS / LIVE DRAWING</span>
              <span className="changelog-badge">LATEST</span>
            </div>
            <h2 id="update-room-clear-order">Drawing stays live across screens</h2>
            <ul>
              <li>Other artists see pixels while a stroke is being drawn, even when the pointer pauses.</li>
              <li>Live previews stay visible while the Room saves and reconnects.</li>
              <li>A Room clear stops an unfinished stroke on another screen and refreshes that frame immediately.</li>
              <li>Strokes started before the clear cannot save pixels back afterward.</li>
            </ul>
          </section>
          {"\n"}
          <section className="gallery-panel changelog-entry" aria-labelledby="update-room-sync">
            <div className="changelog-meta">
              <time dateTime="2026-12-08">8 DEC 2026</time>
              <span>ROOMS / DRAWING</span>
              <span className="changelog-badge">LATEST</span>
            </div>
            <h2 id="update-room-sync">Keep shared canvases in sync</h2>
            <ul>
              <li>Clearing a Room now sends one small request and refreshes the canvas for everyone.</li>
              <li>Normal strokes appear without reloading the entire Room after each save.</li>
              <li>Slow Room requests time out and retry, so drawing can recover when a connection stalls.</li>
              <li>Keep drawing while earlier strokes save; queued changes are sent in order and the shared canvas catches up afterward.</li>
              <li>Live Room connections stay open longer, reducing interruptions during collaborative drawing.</li>
            </ul>
          </section>
          {"\n"}
          <section className="gallery-panel changelog-entry" aria-labelledby="update-image-export">
            <div className="changelog-meta">
              <time dateTime="2026-11-24">24 NOV 2026</time>
              <span>CREATE FROM IMAGE / MOTION LAB</span>
              <span className="changelog-badge">LATEST</span>
            </div>
            <h2 id="update-image-export">Keep your pixel art</h2>
            <ul>
              <li>Download converted images as PNG, WebP, JPEG, BMP, SVG, or PDF before opening the editor.</li>
              <li>Choose the output size for image and SVG downloads; transparent cells remain transparent in PNG, WebP, and SVG.</li>
              <li>Pose editing in Motion Lab now keeps bends from a free drag as editable poses.</li>
              <li>The video tour now shows the image download step with updated narration and captions.</li>
            </ul>
          </section>
          {"\n"}
          <section className="gallery-panel changelog-entry" aria-labelledby="update-room-response">
            <div className="changelog-meta">
              <time dateTime="2026-11-23">23 NOV 2026</time>
              <span>ROOMS / DRAWING</span>
            </div>
            <h2 id="update-room-response">Faster drawing together</h2>
            <ul>
              <li>The first pixel preview now sends immediately, with later pixels batched briefly while the artist draws.</li>
              <li>The deployed API now runs near the Mumbai database to reduce Room sync delay.</li>
              <li>Contributor colours are distinct within a Room. Small bordered corner marks identify artists without recolouring their artwork.</li>
              <li>Opening Account or Community no longer shows a stale Room-ended notice while the Room is still active.</li>
            </ul>
          </section>
          {"\n"}
          <section className="gallery-panel changelog-entry" aria-labelledby="update-motion-lab">
            <div className="changelog-meta">
              <time dateTime="2026-11-23">23 NOV 2026</time>
              <span>MOTION LAB</span>
            </div>
            <h2 id="update-motion-lab">Make your drawing move</h2>
            <ul>
              <li>Record a movement path by dragging artwork, then preview the generated animation.</li>
              <li>Adjust individual poses with pins or a pixel selection and send editable frames back to PixelVerse Studio.</li>
            </ul>
          </section>
          {"\n"}
          <section className="gallery-panel changelog-entry" aria-labelledby="update-room-invites">
            <div className="changelog-meta">
              <time dateTime="2026-11-23">23 NOV 2026</time>
              <span>ROOM INVITATIONS</span>
            </div>
            <h2 id="update-room-invites">Bring more artists into a Room</h2>
            <ul>
              <li>Share both an invitation link and code, and choose editor or viewer access.</li>
              <li>Set how many people can use an invitation, up to 20, and revoke an active invitation when needed.</li>
              <li>Choose the Room grid size before creating it; everyone draws on that fixed size.</li>
            </ul>
          </section>
          {"\n"}
          <section className="gallery-panel changelog-entry" aria-labelledby="update-react-pages">
            <div className="changelog-meta">
              <time dateTime="2026-11-23">23 NOV 2026</time>
              <span>APP INTERFACE</span>
            </div>
            <h2 id="update-react-pages">PixelVerse pages now use React</h2>
            <ul>
              <li>The editor, Gallery, image tools, community pages, Guides, and Changelog now render as React pages.</li>
              <li>The existing pixel drawing engine continues to power the canvas and Studio.</li>
            </ul>
          </section>
          {"\n"}
          <section className="gallery-panel changelog-entry" aria-labelledby="update-live-rooms">
            {"\n"}
            <div className="changelog-meta">
              <time dateTime="2026-10-25">
                {"25 OCT 2026"}
              </time>
              <span>
                {"LIVE ROOMS"}
              </span>
            </div>
            {"\n"}
            <h2 id="update-live-rooms">
              {"Draw together as pixels appear"}
            </h2>
            {"\n"}
            <ul>
              {"\n"}
              <li>
                {"Room members now see temporary pixel previews while another artist draws."}
              </li>
              {"\n"}
              <li>
                {"Saved strokes still join the ordered history, with automatic reconnect and recovery polling."}
              </li>
              {"\n"}
              <li>
                {"The public PixelVerse site is live on Vercel."}
              </li>
              {"\n"}
            </ul>
            {"\n"}
          </section>
          {"\n"}
          <section className="gallery-panel changelog-entry" aria-labelledby="update-discovery">
            {"\n"}
            <div className="changelog-meta">
              <time dateTime="2026-10-15">
                {"15 OCT 2026"}
              </time>
              <span>
                {"DISCOVERY / ROOMS"}
              </span>
            </div>
            {"\n"}
            <h2 id="update-discovery">
              {"Find art and see your team"}
            </h2>
            {"\n"}
            <ul>
              {"\n"}
              <li>
                {"Search Gallery artwork by title, description, or tag, and keep a private Saved art list."}
              </li>
              {"\n"}
              <li>
                {"Room members can see who is online or drawing while saved pixel history stays intact."}
              </li>
              {"\n"}
              <li>
                {"Added a Postman collection, evaluation guide, and a no-cost deployment plan for the final demonstrations."}
              </li>
              {"\n"}
            </ul>
            {"\n"}
          </section>
          {"\n"}
          <section className="gallery-panel changelog-entry" aria-labelledby="update-town-square">
            {"\n"}
            <div className="changelog-meta">
              <time dateTime="2026-10-15">
                {"15 OCT 2026"}
              </time>
              <span>
                {"TOWN SQUARE"}
              </span>
            </div>
            {"\n"}
            <h2 id="update-town-square">
              {"A place to find your people"}
            </h2>
            {"\n"}
            <ul>
              {"\n"}
              <li>
                {"Added "}
                <a href="town-square.html">
                  {"Town Square"}
                </a>
                {" for artist discussions, progress updates, and collaboration requests."}
              </li>
              {"\n"}
              <li>
                {"Artists can reply to posts, privately request to join a collaboration, and enter a Room after host approval."}
              </li>
              {"\n"}
              <li>
                {"The home page now links directly to Gallery, Town Square, and Challenges."}
              </li>
              {"\n"}
            </ul>
            {"\n"}
          </section>
          {"\n"}
          <section className="gallery-panel changelog-entry" aria-labelledby="update-reference-accuracy">
            {"\n"}
            <div className="changelog-meta">
              <time dateTime="2026-10-14">
                {"14 OCT 2026"}
              </time>
              <span>
                {"REFERENCE ACCURACY"}
              </span>
            </div>
            {"\n"}
            <h2 id="update-reference-accuracy">
              {"Fairer fitted-image scores"}
            </h2>
            {"\n"}
            <ul>
              {"\n"}
              <li>
                {"Empty space around a fitted image no longer gives a drawing free accuracy points."}
              </li>
              {"\n"}
              <li>
                {"Extra paint outside the reference counts against accuracy."}
              </li>
              {"\n"}
              <li>
                {"New reference challenges use scoring version 2; existing challenges keep their original results."}
              </li>
              {"\n"}
            </ul>
            {"\n"}
          </section>
          {"\n"}
          <section className="gallery-panel changelog-entry" aria-labelledby="update-profiles">
            {"\n"}
            <div className="changelog-meta">
              <time dateTime="2026-10-14">
                {"14 OCT 2026"}
              </time>
              <span>
                {"ARTIST PROFILES"}
              </span>
            </div>
            {"\n"}
            <h2 id="update-profiles">
              {"More ways to connect"}
            </h2>
            {"\n"}
            <ul>
              {"\n"}
              <li>
                {"Artists can choose public artwork for their pixel avatar and featured profile piece."}
              </li>
              {"\n"}
              <li>
                {"Follower and following lists now include follow controls."}
              </li>
              {"\n"}
              <li>
                {"Added Activity for new followers, likes, comments, and finished challenge results."}
              </li>
              {"\n"}
            </ul>
            {"\n"}
          </section>
          {"\n"}
          <section className="gallery-panel changelog-entry" aria-labelledby="update-support">
            {"\n"}
            <div className="changelog-meta">
              <time dateTime="2026-10-13">
                {"13 OCT 2026"}
              </time>
              <span>
                {"SUPPORT / QUALITY"}
              </span>
            </div>
            {"\n"}
            <h2 id="update-support">
              {"Help and account improvements"}
            </h2>
            {"\n"}
            <ul>
              {"\n"}
              <li>
                {"Added "}
                <a href="guides.html">
                  {"Guides"}
                </a>
                {" for drawing, saving, image references, rooms, publishing, and challenges."}
              </li>
              {"\n"}
              <li>
                {"Added a "}
                <a href="contact.html">
                  {"Contact"}
                </a>
                {" form for bug reports, account questions, and feedback."}
              </li>
              {"\n"}
              <li>
                {"Improved account restoration when moving between the editor and Gallery or reloading multiple tabs."}
              </li>
              {"\n"}
              <li>
                {"Cloud project lists now scroll, and saved cloud projects can be removed with confirmation."}
              </li>
              {"\n"}
            </ul>
            {"\n"}
          </section>
          {"\n"}
          <section className="gallery-panel changelog-entry" aria-labelledby="update-m7">
            {"\n"}
            <div className="changelog-meta">
              <time dateTime="2026-10-13">
                {"13 OCT 2026"}
              </time>
              <span>
                {"M7 / LAUNCH PREPARATION"}
              </span>
            </div>
            {"\n"}
            <h2 id="update-m7">
              {"Safer saves and launch checks"}
            </h2>
            {"\n"}
            <ul>
              {"\n"}
              <li>
                {"Opening a cloud project keeps a separate local recovery copy of the current canvas."}
              </li>
              {"\n"}
              <li>
                {"Added keyboard canvas controls and checked phone and tablet layouts."}
              </li>
              {"\n"}
              <li>
                {"Added database backup and restore checks, production configuration checks, and a launch runbook."}
              </li>
              {"\n"}
            </ul>
            {"\n"}
            <p className="changelog-note">
              {"These checks were completed before the public Vercel deployment."}
            </p>
            {"\n"}
          </section>
          {"\n"}
          <section className="gallery-panel changelog-entry" aria-labelledby="update-m6">
            {"\n"}
            <div className="changelog-meta">
              <time dateTime="2026-10-12">
                {"12 OCT 2026"}
              </time>
              <span>
                {"M6 / CHALLENGES"}
              </span>
            </div>
            {"\n"}
            <h2 id="update-m6">
              {"Timed pixel quests"}
            </h2>
            {"\n"}
            <ul>
              {"\n"}
              <li>
                {"Added "}
                <a href="challenges.html">
                  {"Challenges"}
                </a>
                {" with drawing deadlines, grid and palette rules, and final submissions."}
              </li>
              {"\n"}
              <li>
                {"Creative prompts use community voting; reference prompts use a pixel-accuracy score."}
              </li>
              {"\n"}
              <li>
                {"Added challenge standings and a separate local save slot for each entry."}
              </li>
              {"\n"}
            </ul>
            {"\n"}
          </section>
          {"\n"}
          <section className="gallery-panel changelog-entry" aria-labelledby="update-m5">
            {"\n"}
            <div className="changelog-meta">
              <time dateTime="2026-10-12">
                {"12 OCT 2026"}
              </time>
              <span>
                {"M5 / SHOWCASE"}
              </span>
            </div>
            {"\n"}
            <h2 id="update-m5">
              {"Publish and discover art"}
            </h2>
            {"\n"}
            <ul>
              {"\n"}
              <li>
                {"Added publishing of fixed artwork copies and the public "}
                <a href="gallery.html">
                  {"Gallery"}
                </a>
                {"."}
              </li>
              {"\n"}
              <li>
                {"Added recent and trending feeds, artist profiles, likes, dislikes, and comments."}
              </li>
              {"\n"}
              <li>
                {"Added visibility controls, reports, and a moderator review queue."}
              </li>
              {"\n"}
            </ul>
            {"\n"}
          </section>
          {"\n"}
          <section className="gallery-panel changelog-entry" aria-labelledby="update-m4">
            {"\n"}
            <div className="changelog-meta">
              <time dateTime="2026-10-12">
                {"12 OCT 2026"}
              </time>
              <span>
                {"M4 / HISTORY"}
              </span>
            </div>
            {"\n"}
            <h2 id="update-m4">
              {"See how a team artwork grew"}
            </h2>
            {"\n"}
            <ul>
              {"\n"}
              <li>
                {"Added contributor totals, visible-pixel counts, and a coloured ownership overlay."}
              </li>
              {"\n"}
              <li>
                {"Added shared replay, activity filters, and named room versions."}
              </li>
              {"\n"}
              <li>
                {"Room owners can restore an earlier version while keeping the full change history."}
              </li>
              {"\n"}
            </ul>
            {"\n"}
          </section>
          {"\n"}
          <section className="gallery-panel changelog-entry" aria-labelledby="update-m3">
            {"\n"}
            <div className="changelog-meta">
              <time dateTime="2026-10-12">
                {"12 OCT 2026"}
              </time>
              <span>
                {"M3 / COLLABORATION"}
              </span>
            </div>
            {"\n"}
            <h2 id="update-m3">
              {"Draw together in rooms"}
            </h2>
            {"\n"}
            <ul>
              {"\n"}
              <li>
                {"Added shared canvases with single-use editor and viewer invitation codes."}
              </li>
              {"\n"}
              <li>
                {"Added live polling, reconnect after reload, owner-managed roles, and shared undo."}
              </li>
              {"\n"}
              <li>
                {"Each accepted pixel change is kept in order for room history."}
              </li>
              {"\n"}
            </ul>
            {"\n"}
          </section>
          {"\n"}
          <section className="gallery-panel changelog-entry" aria-labelledby="update-m2">
            {"\n"}
            <div className="changelog-meta">
              <time dateTime="2026-10-12">
                {"12 OCT 2026"}
              </time>
              <span>
                {"M2 / ACCOUNTS"}
              </span>
            </div>
            {"\n"}
            <h2 id="update-m2">
              {"Accounts and private cloud projects"}
            </h2>
            {"\n"}
            <ul>
              {"\n"}
              <li>
                {"Added verified email accounts and Google sign-in to the original editor."}
              </li>
              {"\n"}
              <li>
                {"Added private cloud saves, account sessions, password recovery, and Google account linking."}
              </li>
              {"\n"}
              <li>
                {"Kept browser-local artwork available when signed out."}
              </li>
              {"\n"}
            </ul>
            {"\n"}
          </section>
          {"\n"}
          <section className="gallery-panel changelog-entry" aria-labelledby="update-foundation">
            {"\n"}
            <div className="changelog-meta">
              <time dateTime="2026-10-12">
                {"12 OCT 2026"}
              </time>
              <span>
                {"M0–M1 / FOUNDATION"}
              </span>
            </div>
            {"\n"}
            <h2 id="update-foundation">
              {"The original canvas, strengthened"}
            </h2>
            {"\n"}
            <ul>
              {"\n"}
              <li>
                {"Preserved the Phase 1 pixel editor, retro interface, tools, frames, onion skin, replay, and image references."}
              </li>
              {"\n"}
              <li>
                {"Improved project restore and multi-frame replay, then added the Express and MongoDB foundation."}
              </li>
              {"\n"}
              <li>
                {"Kept local saves and artwork exports available from the editor."}
              </li>
              {"\n"}
            </ul>
            {"\n"}
          </section>
          {"\n"}
        </div>
        {"\n"}
        <aside className="changelog-side" aria-label="Project status and help">
          {"\n"}
          <div className="gallery-panel">
            {"\n"}
            <span className="gallery-badge">
              {"CURRENT STATUS"}
            </span>
            {"\n"}
            <h2>
              {"Live on Vercel"}
            </h2>
            {"\n"}
            <p>
              {"The editor, accounts, rooms, gallery, and challenges are available on the public PixelVerse site."}
            </p>
            {"\n"}
            <a href="guides.html">
              {"Learn how to use PixelVerse →"}
            </a>
            {"\n"}
          </div>
          {"\n"}
          <div className="gallery-panel">
            {"\n"}
            <span className="gallery-badge">
              {"HAVE FEEDBACK?"}
            </span>
            {"\n"}
            <h2>
              {"Help shape the next update"}
            </h2>
            {"\n"}
            <p>
              {"Tell us about a bug or suggest an improvement."}
            </p>
            {"\n"}
            <a className="btn btn--cyan" href="contact.html">
              {"Contact us"}
            </a>
            {"\n"}
          </div>
          {"\n"}
        </aside>
        {"\n"}
      </div>
      {"\n"}
    </main>
    {"\n"}
  </>;
}
