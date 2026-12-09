// Converted from the original PixelVerse page. Keep element IDs used by the drawing modules.
import React, { useEffect, useRef, useState } from 'react';
import { finalFeaturesEnabled } from '../../js/core/evaluationGate.js';

export default function GuidesPage() {
  const video = useRef(null);
  const [chapters, setChapters] = useState({});
  useEffect(() => {
    const controller = new AbortController();
    const url = finalFeaturesEnabled
      ? '/tutorial/pixelverse-tour-chapters.json?v=20261124-image-export'
      : '/tutorial/pixelverse-tour-evaluation-2-chapters.json?v=20261124-image-export';
    fetch(url, { signal: controller.signal }).then(response => response.ok ? response.json() : {})
      .then(data => setChapters(data)).catch(() => {});
    return () => controller.abort();
  }, []);
  const chapterButton = scene => ({
    disabled: !Number.isFinite(chapters[scene]),
    onClick: () => { if (video.current && Number.isFinite(chapters[scene])) {
      video.current.currentTime = chapters[scene]; void video.current.play();
    } },
  });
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
        {"/ GUIDES"}
      </span>
      {"\n"}
      <div className="topbar__spacer">
      </div>
      {"\n"}
      <a className="btn btn--ghost" href="contact.html">
        {"Contact"}
      </a>
      {"\n"}
      <a className="btn btn--sun" href="blank.html">
        {"Open canvas"}
      </a>
      {"\n"}
    </header>
    {"\n"}
    <main className="gallery-main guides-main">
      {"\n"}
      <div className="gallery-hero">
        {"\n"}
        <p className="gallery-kicker">
          {"PLAYER HANDBOOK"}
        </p>
        {"\n"}
        <h1>
          {"PixelVerse Guides"}
        </h1>
        {"\n"}
        <p>
          {"Pick a task, follow a few steps, and get back to drawing."}
        </p>
        {"\n"}
      </div>
      {"\n"}
      <section className="gallery-panel guides-video" aria-labelledby="guides-video-title">
        {"\n"}
        <p className="gallery-kicker">
          {"WATCH THE APP IN ACTION"}
        </p>
        {"\n"}
        <h2 id="guides-video-title">
          {"PixelVerse video tour"}
        </h2>
        {"\n"}
        <p data-eval2-text="Watch real PixelVerse interactions: drawing, Studio, image conversion, account sign-in, cloud saving, publishing, Gallery, and artist profiles.">
          {"Watch real PixelVerse interactions: drawing, Studio, Motion Lab, image conversion and downloads, account sign-in, cloud saving, publishing, Gallery, Town Square, Rooms, and Challenges."}
        </p>
        {"\n"}
        <video ref={video} data-pixelverse-tour="" controls preload="metadata" playsInline="" poster="/tutorial/pixelverse-tour-poster.png" aria-label="PixelVerse guided walkthrough video">
          {"\n"}
          <source src="/tutorial/pixelverse-tour-ava-motion.mp4?v=20261124-image-export" type="video/mp4" />
          {"\n"}
          <track kind="captions" src="/tutorial/pixelverse-tour.vtt?v=20261124-image-export" srcLang="en" label="English" />
          {"\n        Your browser does not support video.\n      "}
        </video>
        {"\n"}
        <div className="guides-video__chapters" aria-label="Jump to a video chapter">
          {"\n"}
          <button className="btn btn--ghost btn--sm" type="button" data-tour-scene="canvas" {...chapterButton('canvas')}>
            {"Canvas"}
          </button>
          {"\n"}
          <button className="btn btn--violet btn--sm" type="button" data-tour-scene="studio" {...chapterButton('studio')}>
            {"Studio"}
          </button>
          {finalFeaturesEnabled && <button className="btn btn--violet btn--sm" type="button" data-tour-scene="motion" {...chapterButton('motion')}>
            {"Motion Lab"}
          </button>}
          {"\n"}
          <button className="btn btn--cyan btn--sm" type="button" data-tour-scene="image" {...chapterButton('image')}>
            {"Images & exports"}
          </button>
          {"\n"}
          <button className="btn btn--ghost btn--sm" type="button" data-tour-scene="save" {...chapterButton('save')}>
            {"Save & account"}
          </button>
          {"\n"}
          <button className="btn btn--ghost btn--sm" type="button" data-tour-scene="gallery" data-eval2-text="Gallery & profiles" {...chapterButton('gallery')}>
            {"Gallery & Rooms"}
          </button>
          {"\n"}
          <button className="btn btn--ghost btn--sm" type="button" data-tour-scene="town" {...chapterButton('town')}>
            {"Town Square"}
          </button>
          {"\n"}
          <button className="btn btn--sun btn--sm" type="button" data-tour-scene="challenges" {...chapterButton('challenges')}>
            {"Challenges"}
          </button>
          {"\n"}
        </div>
        {"\n"}
        <p className="guides-video__note">
          {"The footage records real actions in a separate demo workspace, including the image download step. For hands-on help, start one of the guided tours."}
        </p>
        {"\n"}
      </section>
      {"\n"}
      <section className="gallery-panel guides-tours" aria-labelledby="guided-tours-title">
        {"\n"}
        <p className="gallery-kicker">
          {"INTERACTIVE HELP"}
        </p>
        {"\n"}
        <h2 id="guided-tours-title">
          {"Replay a guided tour"}
        </h2>
        {"\n"}
        <p>
          {"Open a page with a short guide pointing to its controls. You can also use the floating Guide button on that page."}
        </p>
        {"\n"}
        <div className="guides-tours__links">
          {"\n"}
          <a className="btn btn--sun" href="blank.html?tour=canvas-basics">
            {"Canvas basics"}
          </a>
          {"\n"}
          <a className="btn btn--ghost" href="blank.html?tour=canvas-explore">
            {"More editor tools"}
          </a>
          {"\n"}
          <a className="btn btn--violet" href="blank.html?view=studio&tour=studio">
            {"PixelVerse Studio"}
          </a>
          {"\n"}
          <a className="btn btn--cyan" href="image.html?tour=reference-upload">
            {"Create from image"}
          </a>
          {"\n"}
          <a className="btn btn--ghost" href="gallery.html?tour=gallery">
            {"Gallery"}
          </a>
          {"\n"}
          <a className="btn btn--ghost" href="town-square.html?tour=town-square">
            {"Town Square"}
          </a>
          {"\n"}
          <a className="btn btn--ghost" href="challenges.html?tour=challenges">
            {"Challenges"}
          </a>
          {"\n"}
        </div>
        {"\n"}
      </section>
      {"\n"}
      <nav className="guides-jump" aria-label="Guide topics">
        {"\n"}
        <a href="#drawing">
          <span>
            {"01"}
          </span>
          {" Draw & animate"}
        </a>
        <a href="#motion-lab"><span>✦</span> Motion Lab</a>
        {"\n"}
        <a href="#saving">
          <span>
            {"02"}
          </span>
          {" Save your work"}
        </a>
        {"\n"}
        <a href="#reference">
          <span>
            {"03"}
          </span>
          {" Draw from an image"}
        </a>
        {"\n"}
        <a href="#rooms">
          <span>
            {"04"}
          </span>
          {" Draw together"}
        </a>
        {"\n"}
        <a href="#publishing">
          <span>
            {"05"}
          </span>
          {" Share your art"}
        </a>
        {"\n"}
        <a href="#challenges">
          <span>
            {"06"}
          </span>
          {" Join a challenge"}
        </a>
        {"\n"}
        <a href="#town-square">
          <span>
            {"07"}
          </span>
          {" Join Town Square"}
        </a>
        {"\n"}
      </nav>
      {"\n"}
      <div className="guides-layout">
        {"\n"}
        <div className="guides-content">
          {"\n"}
          <section className="gallery-panel guide-section" id="drawing" aria-labelledby="drawing-title">
            {"\n"}
            <p className="gallery-kicker">
              {"GUIDE 01 / THE CANVAS"}
            </p>
            {"\n"}
            <h2 id="drawing-title">
              {"Draw & animate"}
            </h2>
            {"\n"}
            <ol>
              {"\n"}
              <li>
                {"Open the "}
                <a href="blank.html">
                  {"blank canvas"}
                </a>
                {" and choose a grid size from the top bar."}
              </li>
              {"\n"}
              <li>
                {"Choose a colour on the right. Use Pencil to draw, Eraser to remove pixels, Fill to colour an area, or Picker to reuse a colour."}
              </li>
              {"\n"}
              <li>
                {"Add or duplicate frames below the canvas to make an animation. Turn on Onion skin to see earlier frames faintly while drawing."}
              </li>
              {"\n"}
              <li>
                {"Use Undo and Redo for changes, or Replay to watch how your local artwork was built."}
              </li>
              {"\n"}
            </ol>
            {"\n"}
            <p className="guide-note" data-eval2-text="Tip: choose your grid size before you start drawing; add frames when you want to animate.">
              {"Tip: choose the Room grid size when creating it. A smaller size crops pixels outside the new grid; your private canvas stays unchanged."}
            </p>
            {"\n"}
          </section>
          <section className="gallery-panel guide-section" id="motion-lab" aria-labelledby="motion-lab-title">
            <p className="gallery-kicker">GUIDE / MOTION LAB</p>
            <h2 id="motion-lab-title">Make a drawing move</h2>
            <ol>
              <li>Draw something on a frame, open <strong>PixelVerse Studio</strong>, select that frame, and press <strong>Motion Lab</strong>.</li>
              <li>Drag the drawing across the Motion Lab canvas to record its movement. Pose 1 keeps the starting drawing; later poses show where it moves.</li>
              <li>Drag again from the last position to extend the path. To change an earlier part, select its pose and choose <strong>New path from Pose</strong>.</li>
              <li>Choose <strong>Edit a pose</strong> to adjust its position. For a bending arm, leg, or other part, choose <strong>Place / move pins</strong>, place a pin on the drawing, then drag it in the pose you want to change. Use <strong>Select pixels</strong> when only part of the drawing should move.</li>
              <li>Use <strong>Preview loop</strong> and adjust pose time or frames per second. Press <strong>Add frames to Studio</strong> when it looks right; the new frames appear after the source frame and remain editable.</li>
            </ol>
            <p className="guide-note">Motion Lab moves the pixels you drew; it does not identify the object or invent missing limbs. Keep the source drawing simple and use Studio to fix any generated frame.</p>
          </section>
          {"\n"}
          <section className="gallery-panel guide-section" id="saving" aria-labelledby="saving-title">
            {"\n"}
            <p className="gallery-kicker">
              {"GUIDE 02 / KEEP YOUR PIXELS"}
            </p>
            {"\n"}
            <h2 id="saving-title">
              {"Save your work"}
            </h2>
            {"\n"}
            <ol>
              {"\n"}
              <li>
                {"Press "}
                <strong>
                  {"Save"}
                </strong>
                {" in the editor to save a copy in this browser. Local drawing and saving also work without an account."}
              </li>
              {"\n"}
              <li>
                {"To keep a private project in your account, open Save and choose "}
                <strong>
                  {"Save to Cloud"}
                </strong>
                {". Sign in if asked."}
              </li>
              {"\n"}
              <li>
                {"Use "}
                <strong>
                  {"Open Cloud Project"}
                </strong>
                {" to continue a cloud project. PixelVerse creates a separate local recovery copy of your current canvas before opening it."}
              </li>
              {"\n"}
              <li>
                {"Use the export option in Save for a file you can keep or move to another browser."}
              </li>
              {"\n"}
              <li>
                {"To remove a cloud save, press the "}
                <strong>
                  {"×"}
                </strong>
                {" beside its name in Account and confirm. Your open canvas stays as it is."}
              </li>
              {"\n"}
            </ol>
            {"\n"}
            <p className="guide-note">
              {"Local browser saves stay on that browser. Use cloud saving or export when you want a copy elsewhere."}
            </p>
            {"\n"}
          </section>
          {"\n"}
          <section className="gallery-panel guide-section" id="reference" aria-labelledby="reference-title">
            {"\n"}
            <p className="gallery-kicker">
              {"GUIDE 03 / PIXEL REFERENCE"}
            </p>
            {"\n"}
            <h2 id="reference-title">
              {"Draw from an image"}
            </h2>
            {"\n"}
            <ol>
              {"\n"}
              <li>
                {"Choose "}
                <a href="image.html">
                  {"Create from image"}
                </a>
                {" and upload a picture from your device."}
              </li>
              {"\n"}
              <li>
                {"Choose a resolution, framing, and colour limit, then press "}
                <strong>
                  {"Convert to pixel art"}
                </strong>
                {"."}
              </li>
              {"\n"}
              <li>
                {"To keep the converted picture, select PNG, WebP, JPEG, BMP, SVG, or PDF under Save pixel art, then press "}
                <strong>
                  {"Download pixel art"}
                </strong>
                {"."}
              </li>
              {"\n"}
              <li>
                {"To draw from it, press Use as reference. In the editor, show the reference, trace underneath it, or use "}
                <strong>
                  {"Compare with reference"}
                </strong>
                {" to check your work."}
              </li>
              {"\n"}
            </ol>
            {"\n"}
            <p className="guide-note">
              {"You can download the converted picture directly. Using it as a reference does not automatically paint it on your canvas. Compare scores the painted reference and extra pixels; empty bands around a fitted image do not earn points."}
            </p>
            {"\n"}
          </section>
          {"\n"}
          <section className="gallery-panel guide-section" id="rooms" aria-labelledby="rooms-title">
            {"\n"}
            <p className="gallery-kicker">
              {"GUIDE 04 / COLLABORATION"}
            </p>
            {"\n"}
            <h2 id="rooms-title">
              {"Draw together"}
            </h2>
            {"\n"}
            <ol>
              {"\n"}
              <li>
                {"Sign in, then open Community → "}
                <strong>
                  {"Rooms"}
                </strong>
                {" in the editor."}
              </li>
              {"\n"}
              <li>
                {"Create a room from the current canvas and choose its grid size, or join a room using its invitation link or code. The size stays fixed while the Room is active."}
              </li>
              {"\n"}
              <li>
                {"The owner chooses editor or viewer access and how many people can use the invitation, then shares its link and code. Editors can draw; viewers can watch without changing pixels."}
              </li>
              {"\n"}
              <li>
                {"Open Rooms again to see who is online or drawing, inspect contributions, replay shared changes, save named versions, or leave the room."}
              </li>
              {"\n"}
              <li>
                {"Turn on Show contributor marks to see a different bordered corner colour for each artist. The painted colour remains visible, even when it matches the mark."}
              </li>
              {"\n"}
            </ol>
            {"\n"}
            <p className="guide-note">
              {"Other artists see temporary pixel previews as you draw; saved strokes join the shared history. Opening Account does not end the Room. Only the owner’s End room for everyone action closes it. The owner can also restore versions and publish a saved team version."}
            </p>
            {"\n"}
          </section>
          {"\n"}
          <section className="gallery-panel guide-section" id="publishing" aria-labelledby="publishing-title">
            {"\n"}
            <p className="gallery-kicker">
              {"GUIDE 05 / GALLERY"}
            </p>
            {"\n"}
            <h2 id="publishing-title">
              {"Share your art"}
            </h2>
            {"\n"}
            <ol>
              {"\n"}
              <li>
                {"Sign in and press "}
                <strong>
                  {"Publish"}
                </strong>
                {" in either editor. Choose a title, description, up to five tags, and visibility."}
              </li>
              {"\n"}
              <li>
                {"Open the "}
                <a href="gallery.html">
                  {"Gallery"}
                </a>
                {" to see public artwork. A published post is a fixed copy; later canvas edits do not change it."}
              </li>
              {"\n"}
              <li>
                {"Open an artwork to react or comment. You can manage the visibility of your own post later."}
              </li>
              {"\n"}
              <li>
                {"Search artwork by title, description, or tag. Open a post and press "}
                <strong>
                  {"Save art"}
                </strong>
                {"; your private "}
                <strong>
                  {"Saved art"}
                </strong>
                {" tab keeps a list of posts to revisit."}
              </li>
              {"\n"}
              <li data-eval2-text="Use artist search to find people by name or username. Open a profile to see public artwork. Click its follower or following count to browse artists and follow them from the list.">
                {"Use the separate artist search to find people by name or username. Open a profile to see its public artwork and collaborations. Click its follower or following count to browse artists and follow them from the list."}
              </li>
              {"\n"}
              <li>
                {"Open "}
                <strong>
                  {"Following"}
                </strong>
                {" in the Gallery to see public posts from artists you follow. Use "}
                <strong>
                  {"View my profile"}
                </strong>
                {" in Account to choose your username, add a bio, and select public artwork for your pixel avatar and featured piece."}
              </li>
              {"\n"}
              <li data-eval2-text="Open Activity in the Gallery or the canvas Community menu to see new followers, likes, and comments.">
                {"Open "}
                <strong>
                  {"Activity"}
                </strong>
                {" in the Gallery or the canvas Community menu to see new followers, likes, comments, and your finished challenge results."}
              </li>
              {"\n"}
            </ol>
            {"\n"}
            <p className="guide-note" data-eval2-text="Publishing creates a fixed copy, so you can keep editing your canvas after sharing.">
              {"For team art, the room owner saves a named version and uses "}
              <strong>
                {"Publish version"}
              </strong>
              {" in Rooms."}
            </p>
            {"\n"}
          </section>
          {"\n"}
          <section className="gallery-panel guide-section" id="challenges" aria-labelledby="challenges-title">
            {"\n"}
            <p className="gallery-kicker">
              {"GUIDE 06 / CHALLENGES"}
            </p>
            {"\n"}
            <h2 id="challenges-title">
              {"Join a challenge"}
            </h2>
            {"\n"}
            <ol>
              {"\n"}
              <li>
                {"Open "}
                <a href="challenges.html">
                  {"Challenges"}
                </a>
                {" and choose an open quest. Read its deadline, grid size, palette, and judging rules."}
              </li>
              {"\n"}
              <li>
                {"Sign in and press "}
                <strong>
                  {"Open canvas to enter"}
                </strong>
                {". Draw in the challenge canvas, then submit before time runs out."}
              </li>
              {"\n"}
              <li>
                {"One account can submit one final entry per challenge. Creative challenges open voting after drawing closes; reference challenges compare entries with a target drawing."}
              </li>
              {"\n"}
              <li>
                {"Return to the challenge page to see voting or standings when those stages open."}
              </li>
              {"\n"}
            </ol>
            {"\n"}
            <p className="guide-note">
              {"Your ordinary blank canvas is kept in its own save slot while you work on a challenge. New image-reference challenges do not award accuracy for empty space around a fitted image; existing challenges retain their original scoring version."}
            </p>
            {"\n"}
          </section>
          {"\n"}
          <section className="gallery-panel guide-section" id="town-square" aria-labelledby="town-square-title">
            {"\n"}
            <p className="gallery-kicker">
              {"GUIDE 07 / COMMUNITY"}
            </p>
            {"\n"}
            <h2 id="town-square-title">
              {"Join Town Square"}
            </h2>
            {"\n"}
            <ol>
              {"\n"}
              <li>
                {"Open "}
                <a href="town-square.html?tour=town-square">
                  {"Town Square"}
                </a>
                {" to follow its interactive guide or browse progress updates, questions, and collaboration requests."}
              </li>
              {"\n"}
              <li>
                {"Sign in, open "}
                <strong>
                  {"Start a conversation"}
                </strong>
                {", choose Discussion or Looking for collaborators, and add a clear title and description."}
              </li>
              {"\n"}
              <li>
                {"Use "}
                <strong>
                  {"Recent"}
                </strong>
                {", "}
                <strong>
                  {"Following"}
                </strong>
                {", or "}
                <strong>
                  {"Collaborate"}
                </strong>
                {" to filter the notice board. Open a conversation to read and reply; Following shows posts from artists you follow in the Gallery."}
              </li>
              {"\n"}
              <li>
                {"Open a collaboration post and choose Request to join. The host receives your request and can accept or decline it."}
              </li>
              {"\n"}
              <li>
                {"If you host a post, create a Room from the canvas, then accept an artist and choose which Room they can enter. Accepted artists use Open Room from the post or My requests. Close the post when your team is filled."}
              </li>
              {"\n"}
            </ol>
            {"\n"}
            <p className="guide-note">
              {"Town Square posts and replies are public. Join requests and Room choices are visible only to the host and applicant. Keep personal contact details out of public posts."}
            </p>
            {"\n"}
          </section>
          {"\n"}
        </div>
        {"\n"}
        <aside className="guides-side" aria-label="More help">
          {"\n"}
          <div className="gallery-panel">
            {"\n"}
            <span className="gallery-badge">
              {"QUICK HELP"}
            </span>
            {"\n"}
            <h2>
              {"Common questions"}
            </h2>
            {"\n"}
            <details>
              <summary>
                {"Do I need an account to draw?"}
              </summary>
              <p data-eval2-text="No. You can draw and save locally without signing in. Sign in for cloud projects and publishing.">
                {"No. You can draw and save locally without signing in. Sign in for cloud projects, rooms, publishing, and challenge entries."}
              </p>
            </details>
            {"\n"}
            <details>
              <summary>
                {"Why can’t I use cloud features?"}
              </summary>
              <p>
                {"Cloud features need an account and a working connection to the PixelVerse server. Your local canvas can still be used when the server is unavailable."}
              </p>
            </details>
            {"\n"}
            <details>
              <summary>
                {"Can I change a challenge entry?"}
              </summary>
              <p>
                {"No. Submission freezes one copy of the artwork, so check the rules and your drawing before submitting."}
              </p>
            </details>
            {"\n"}
          </div>
          {"\n"}
          <div className="gallery-panel guides-help">
            {"\n"}
            <span className="gallery-badge">
              {"STILL STUCK?"}
            </span>
            {"\n"}
            <h2>
              {"Talk to us"}
            </h2>
            {"\n"}
            <p>
              {"Tell us which page you were on and what happened. A screenshot can help with visual bugs."}
            </p>
            {"\n"}
            <a className="btn btn--cyan" href="contact.html">
              {"Contact support"}
            </a>
            {"\n"}
          </div>
          {"\n"}
        </aside>
        {"\n"}
      </div>
      {"\n"}
      <a className="guides-top" href="#top">
        {"↑ Back to top"}
      </a>
      {"\n"}
    </main>
    {"\n"}
    {"\n"}
  </>;
}
