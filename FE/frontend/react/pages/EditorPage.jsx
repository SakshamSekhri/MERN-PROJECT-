// Converted from the original PixelVerse page. Keep element IDs used by the drawing modules.
import React from 'react';
import { LiveColorChip, LiveControl, LivePanel, LiveText } from '../LiveUi.jsx';

export default function EditorPage() {
  return <>
    {"\n"}
    {"\n"}
    <section className="view view--editor is-active" id="view-editor">
      {"\n"}
      <header className="topbar">
        {"\n"}
        <a href="index.html" className="topbar__back" data-action="home" title="Back to landing page">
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
          {"/ CANVAS"}
        </span>
        {"\n"}
        <div className="topbar__spacer">
        </div>
        {"\n"}
        <label className="field">
          {"\n"}
          <span className="field__label">
            {"Grid"}
          </span>
          {"\n"}
          <LiveControl as="select" name="editor-grid-disabled" id="grid-size" className="select" defaultValue="32">
            {"\n"}
            <option value="16">
              {"16 × 16"}
            </option>
            {"\n"}
            <option value="32">
              {"32 × 32"}
            </option>
            {"\n"}
            <option value="64">
              {"64 × 64"}
            </option>
            {"\n"}
            <option value="128">
              {"128 × 128"}
            </option>
            {"\n"}
          </LiveControl>
          {"\n"}
        </label>
        {"\n"}
        <button className="btn btn--ghost" id="btn-save" title="Open local, cloud, and export save options">
          {"Save"}
        </button>
        {"\n"}
        <button className="btn btn--sun" id="btn-publish" title="Publish a fixed copy to the gallery">
          {"Publish"}
        </button>
        {"\n"}
        <LiveControl name="editor-studio-disabled" className="btn btn--violet" id="btn-studio" title="Open PixelVerse Studio">
          {"PixelVerse Studio"}
        </LiveControl>
        {"\n"}
        <details className="editor-menu">
          {"\n"}
          <summary className="btn btn--ghost" data-tour="view-menu">
            {"View"}
          </summary>
          {"\n"}
          <div className="editor-menu__panel">
            {"\n"}
            <LiveControl name="editor-grid-lines-disabled" activeName="editor-grid-active" className="btn btn--ghost" id="btn-grid-lines">
              {"Grid lines"}
            </LiveControl>
            {"\n"}
            <LiveControl name="editor-replay-disabled" initialDisabled className="btn btn--lime" id="btn-replay">
              {"Replay "}
              <LiveText id="replay-count" name="editor-replay-count" initial={0} />
            </LiveControl>
            {"\n"}
          </div>
          {"\n"}
        </details>
        {"\n"}
        <details className="editor-menu">
          {"\n"}
          <summary className="btn btn--ghost" data-tour="community-menu">
            {"Community"}
          </summary>
          {"\n"}
          <div className="editor-menu__panel">
            {"\n"}
            <a className="btn btn--ghost" href="gallery.html">
              {"Gallery"}
            </a>
            {"\n"}
            <a className="btn btn--ghost" href="gallery.html?activity=1">
              {"Activity"}
            </a>
            {"\n"}
            <a className="btn btn--ghost" href="town-square.html">
              {"Town Square"}
            </a>
            {"\n"}
            <a className="btn btn--ghost" href="challenges.html">
              {"Challenges"}
            </a>
            {"\n"}
            <button className="btn btn--cyan" type="button" data-room-open="" title="Create or join a collaborative room">
              {"Rooms"}
            </button>
            {"\n"}
          </div>
          {"\n"}
        </details>
        {"\n"}
        <details className="editor-menu editor-menu--create">
          {"\n"}
          <summary className="btn btn--ghost" data-tour="create-menu">
            {"Create"}
          </summary>
          {"\n"}
          <div className="editor-menu__panel">
            {"\n"}
            <a href="image.html" className="btn btn--cyan" id="btn-create-image">
              {"Create from image"}
            </a>
            {"\n"}
            <LiveControl name="editor-add-disabled" className="btn btn--danger" id="btn-new" title="Delete the save and start over">
              {"New canvas"}
            </LiveControl>
            {"\n"}
          </div>
          {"\n"}
        </details>
        {"\n"}
        <button className="btn btn--ghost" type="button" data-account-open="" title="Sign in or create an account">
          {"Account"}
        </button>
        {"\n"}
      </header>
      {"\n"}
      <div className="restore-bar" id="restore-bar" hidden>
        {"\n"}
        <span className="restore-bar__label">
          {"Unsaved session found"}
        </span>
        {"\n"}
        <span className="restore-bar__detail" id="restore-detail">
        </span>
        {"\n"}
        <button className="btn btn--lime btn--sm" id="btn-restore">
          {"Restore"}
        </button>
        {"\n"}
        <button className="btn btn--ghost btn--sm" id="btn-restore-dismiss">
          {"Dismiss"}
        </button>
        {"\n"}
      </div>
      {"\n"}
      <main className="editor">
        {"\n"}
        {"\n"}
        <aside className="rail rail--left">
          {"\n"}
          <div className="rail__head">
            {"\n"}
            <p className="rail__heading">
              {"Tools"}
            </p>
            {"\n"}
            <button className="rail-toggle" id="btn-toggle-tools" title="Collapse tools (Key: [)">
              {"◀"}
            </button>
            {"\n"}
          </div>
          {"\n"}
          <div className="toolset" id="toolset">
            {"\n"}
            <button className="tool is-active" data-tool="pencil" data-accent="hot" title="Pencil — B">
              {"\n"}
              <svg viewBox="0 0 24 24" width="20" height="20">
                <path fill="none" stroke="currentColor" strokeWidth="2" d="M4 20l4-1L20 7l-3-3L5 16z">
                </path>
              </svg>
              {"\n"}
              <span>
                {"Pencil"}
              </span>
              <kbd>
                {"B"}
              </kbd>
              {"\n"}
            </button>
            {"\n"}
            <button className="tool" data-tool="eraser" data-accent="cyan" title="Eraser — E">
              {"\n"}
              <svg viewBox="0 0 24 24" width="20" height="20">
                <g fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M4 16l7-7 6 6-4 4H7z">
                  </path>
                  <path d="M9 21h11">
                  </path>
                </g>
              </svg>
              {"\n"}
              <span>
                {"Eraser"}
              </span>
              <kbd>
                {"E"}
              </kbd>
              {"\n"}
            </button>
            {"\n"}
            <button className="tool" data-tool="fill" data-accent="lime" title="Fill — G">
              {"\n"}
              <svg viewBox="0 0 24 24" width="20" height="20">
                <g fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M5 12l7-7 7 7-7 7z">
                  </path>
                  <path d="M19 15c1.5 2 2 3 2 4a2 2 0 11-4 0c0-1 .5-2 2-4z">
                  </path>
                </g>
              </svg>
              {"\n"}
              <span>
                {"Fill"}
              </span>
              <kbd>
                {"G"}
              </kbd>
              {"\n"}
            </button>
            {"\n"}
            <button className="tool" data-tool="picker" data-accent="gold" title="Pick colour — I">
              {"\n"}
              <svg viewBox="0 0 24 24" width="20" height="20">
                <g fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M17 3l4 4-9 9-4 1 1-4z">
                  </path>
                  <path d="M4 20h6">
                  </path>
                </g>
              </svg>
              {"\n"}
              <span>
                {"Picker"}
              </span>
              <kbd>
                {"I"}
              </kbd>
              {"\n"}
            </button>
            {"\n"}
          </div>
          {"\n"}
          <LivePanel name="ref-controls-hidden" initialHidden id="ref-controls">
            {"\n"}
            <p className="rail__heading">
              {"Reference"}
            </p>
            {"\n"}
            <div className="onion">
              {"\n"}
              <LiveControl name="ref-panel-disabled" activeName="ref-panel-active" className="btn btn--ghost btn--wide" id="btn-ref-panel">
                <LiveText name="ref-panel-text" initial="Show reference" />
              </LiveControl>
              {"\n"}
              <LiveControl name="ref-underlay-disabled" activeName="ref-underlay-active" className="btn btn--ghost btn--wide" id="btn-ref-underlay">
                {"Trace underneath"}
              </LiveControl>
              {"\n"}
              <div className="onion__slider">
                {"\n"}
                <input type="range" id="ref-underlay-opacity" className="range" min="0" max="100" defaultValue="35" />
                {"\n"}
                <LiveText className="onion__readout" id="ref-underlay-readout" name="ref-underlay-readout" initial="35%" />
                {"\n"}
              </div>
              {"\n"}
              <button className="btn btn--ghost btn--wide btn--sm" id="btn-ref-new">
                {"Replace image"}
              </button>
              {"\n"}
            </div>
            {"\n"}
            <p className="rail__heading">
              {"Accuracy"}
            </p>
            {"\n"}
            <div className="onion">
              {"\n"}
              <LiveControl name="compare-disabled" initialDisabled activeName="compare-active" className="btn btn--lime btn--wide" id="btn-compare">
                <LiveText name="compare-text" initial="Compare with reference" />
              </LiveControl>
              {"\n"}
              <div className="onion__slider">
                {"\n"}
                <input type="range" id="tolerance" className="range" min="0" max="40" defaultValue="12" />
                {"\n"}
                <LiveText className="onion__readout" id="tolerance-readout" name="compare-tolerance" initial="12%" />
                {"\n"}
              </div>
              {"\n"}
              <p className="onion__hint">
                {"Colour tolerance"}
              </p>
              {"\n"}
            </div>
            {"\n"}
            <LivePanel name="compare-hidden" initialHidden className="score" id="score-panel">
              {"\n"}
              <div className="score__headline">
                {"\n"}
                <LiveText className="score__big" id="score-overall" name="compare-overall" initial="—" />
                {"\n"}
                <span className="score__label">
                  {"overall"}
                </span>
                {"\n"}
              </div>
              {"\n"}
              <div className="score__split">
                {"\n"}
                <div className="score__cell">
                  {"\n"}
                  <LiveText className="score__num" id="score-placement" name="compare-placement" initial="—" />
                  {"\n"}
                  <span className="score__cap">
                    {"placement"}
                  </span>
                  {"\n"}
                </div>
                {"\n"}
                <div className="score__cell">
                  {"\n"}
                  <LiveText className="score__num" id="score-color" name="compare-color" initial="—" />
                  {"\n"}
                  <span className="score__cap">
                    {"colour"}
                  </span>
                  {"\n"}
                </div>
                {"\n"}
              </div>
              {"\n"}
              <LiveText as="p" className="score__verdict" id="score-verdict" name="compare-verdict" initial="" />
              {"\n"}
              <ul className="score__errors">
                {"\n"}
                <li>
                  <i className="dot dot--missing">
                  </i>
                  {" missing "}
                  <LiveText as="b" id="score-missing" name="compare-missing" initial={0} />
                </li>
                {"\n"}
                <li>
                  <i className="dot dot--extra">
                  </i>
                  {" extra "}
                  <LiveText as="b" id="score-extra" name="compare-extra" initial={0} />
                </li>
                {"\n"}
                <li>
                  <i className="dot dot--wrong">
                  </i>
                  {" wrong colour "}
                  <LiveText as="b" id="score-wrong" name="compare-wrong" initial={0} />
                </li>
                {"\n"}
              </ul>
              {"\n"}
              <LiveControl name="compare-errors-disabled" activeName="compare-errors-active" className="btn btn--ghost btn--wide btn--sm" id="btn-show-errors">
                <LiveText name="compare-errors-text" initial="Hide mistakes" />
              </LiveControl>
              {"\n"}
              <button className="btn btn--danger btn--wide btn--sm" id="btn-close-compare" style={{"marginTop": "4px"}}>
                {"Cancel comparison"}
              </button>
              {"\n"}
            </LivePanel>
            {"\n"}
          </LivePanel>
          {"\n"}
          <p className="rail__heading">
            {"Onion skin"}
          </p>
          {"\n"}
          <div className="onion">
            {"\n"}
            <LiveControl name="onion-disabled" activeName="onion-active" className="btn btn--ghost btn--wide" id="btn-onion">
              {"Show previous "}
              <kbd>
                {"O"}
              </kbd>
            </LiveControl>
            {"\n"}
            <div className="onion__slider">
              {"\n"}
              <input type="range" id="onion-opacity" className="range" min="0" max="100" defaultValue="30" />
              {"\n"}
              <LiveText className="onion__readout" id="onion-readout" name="onion-readout" initial="30%" />
              {"\n"}
            </div>
            {"\n"}
            <div className="onion__depth">
              {"\n"}
              <span className="field__label">
                {"Frames back"}
              </span>
              {"\n"}
              <div className="depth-options">
                {"\n"}
                <LiveControl name="onion-depth-disabled" activeName="onion-depth-1" activeClass="is-active" className="depth" data-depth="1">
                  {"1"}
                </LiveControl>
                {"\n"}
                <LiveControl name="onion-depth-disabled" activeName="onion-depth-2" activeClass="is-active" className="depth" data-depth="2">
                  {"2"}
                </LiveControl>
                {"\n"}
                <LiveControl name="onion-depth-disabled" activeName="onion-depth-3" activeClass="is-active" className="depth" data-depth="3">
                  {"3"}
                </LiveControl>
                {"\n"}
              </div>
              {"\n"}
            </div>
            {"\n"}
            <LiveText as="p" className="onion__hint" id="onion-hint" name="onion-hint" initial="Off" />
            {"\n"}
          </div>
          {"\n"}
          <p className="rail__heading">
            {"History"}
          </p>
          {"\n"}
          <div className="rail__row">
            {"\n"}
            <LiveControl name="editor-undo-disabled" initialDisabled className="btn btn--ghost btn--wide" id="btn-undo">
              {"Undo "}
              <kbd>
                {"⌘Z"}
              </kbd>
            </LiveControl>
            {"\n"}
            <LiveControl name="editor-redo-disabled" initialDisabled className="btn btn--ghost btn--wide" id="btn-redo">
              {"Redo "}
              <kbd>
                {"⌘Y"}
              </kbd>
            </LiveControl>
            {"\n"}
          </div>
          {"\n"}
          <LiveControl name="editor-clear-disabled" className="btn btn--danger btn--wide" id="btn-clear">
            {"Clear canvas"}
          </LiveControl>
          {"\n"}
        </aside>
        {"\n"}
        {"\n"}
        <div className="stage">
          {"\n"}
          <button className="rail-expand-tab" id="btn-expand-tools" title="Expand tools (Key: [)" hidden>
            {"▶"}
          </button>
          {"\n"}
          <button className="rail-expand-tab" id="btn-expand-color" title="Expand colour rail" hidden style={{"left": "auto", "right": "8px"}}>
            {"◀ Colour"}
          </button>
          {"\n"}
          <div className="stage__chrome">
            {"\n"}
            <div className="stage__status">
              {"\n"}
              <span className="stat">
                <em>
                  {"frame"}
                </em>
                <LiveText as="b" id="stat-frame" name="editor-frame" initial="1 / 1" />
              </span>
              {"\n"}
              <span className="stat">
                <em>
                  {"cell"}
                </em>
                <b id="stat-cell">
                  {"—"}
                </b>
              </span>
              {"\n"}
              <span className="stat">
                <em>
                  {"painted"}
                </em>
                <LiveText as="b" id="stat-filled" name="editor-filled" initial={0} />
              </span>
              {"\n"}
              <span className="stat">
                <em>
                  {"steps"}
                </em>
                <LiveText as="b" id="stat-steps" name="editor-steps" initial={0} />
              </span>
              {"\n"}
            </div>
            {"\n"}
            <span className="save-status" id="save-status" role="status" aria-live="polite">
            </span>
            {"\n"}
            <div className="stage__zoom" id="paint-zoom-bar">
              {"\n"}
              <button className="zoom-btn" id="btn-zoom-out" title="Zoom out (-)">
                {"-"}
              </button>
              {"\n"}
              <LiveText className="zoom-readout" id="zoom-readout" name="editor-zoom" initial="Fit" />
              {"\n"}
              <button className="zoom-btn" id="btn-zoom-in" title="Zoom in (+)">
                {"+"}
              </button>
              {"\n"}
              <button className="zoom-btn zoom-btn--reset" id="btn-zoom-reset" title="Reset zoom (0)">
                {"Fit"}
              </button>
              {"\n"}
            </div>
            {"\n"}
          </div>
          {"\n"}
          <div className="stage__row">
            {"\n"}
            {"\n"}
            <aside className="refpanel" id="refpanel" hidden>
              {"\n"}
              <div className="refpanel__head">
                {"\n"}
                <p className="rail__heading">
                  {"Reference"}
                </p>
                {"\n"}
                <div className="refpanel__zoom">
                  {"\n"}
                  <button className="btn btn--sm" id="ref-zoom-out" title="Zoom out">
                    {"-"}
                  </button>
                  {"\n"}
                  <LiveText className="refpanel__readout" id="ref-zoom-readout" name="ref-zoom" initial="1x" />
                  {"\n"}
                  <button className="btn btn--sm" id="ref-zoom-in" title="Zoom in">
                    {"+"}
                  </button>
                  {"\n"}
                </div>
                {"\n"}
              </div>
              {"\n"}
              <div className="refpanel__scroll">
                {"\n"}
                <canvas id="ref-canvas" width="480" height="480">
                </canvas>
                {"\n"}
              </div>
              {"\n"}
              <LiveControl name="ref-grid-disabled" activeName="ref-grid-active" className="btn btn--ghost btn--wide btn--sm" id="btn-ref-gridlines">
                {"Grid lines"}
              </LiveControl>
              {"\n"}
              <LiveText as="p" className="refpanel__hint" id="ref-panel-hint" name="ref-hint" initial="No reference loaded" activeName="ref-hint-warn" activeClass="is-warn" />
              {"\n"}
            </aside>
            {"\n"}
            <div className="stage__frame">
              {"\n"}
              <canvas id="paint-canvas" width="640" height="640" tabIndex="0" role="application" aria-label="Pixel art canvas. Use arrow keys to move, Enter or Space to use the selected tool.">
              </canvas>
              {"\n"}
              <span id="canvas-keyboard-status" className="sr-only" role="status" aria-live="polite">
              </span>
              {"\n"}
            </div>
            {"\n"}
          </div>
          {"\n"}
          {"\n"}
          <div className="filmstrip" id="editor-filmstrip">
            {"\n"}
            <div className="filmstrip__head">
              {"\n"}
              <p className="rail__heading">
                {"Frames"}
              </p>
              {"\n"}
              <div className="filmstrip__actions">
                {"\n"}
                <LiveControl name="editor-add-disabled" className="btn btn--ghost btn--sm" id="btn-frame-empty" title="Add an empty frame after this one">
                  {"+ Empty"}
                </LiveControl>
                {"\n"}
                <LiveControl name="editor-add-disabled" className="btn btn--violet btn--sm" id="btn-frame-dupe" title="Copy this frame — the usual way to animate">
                  {"+ Duplicate"}
                </LiveControl>
                {"\n"}
                <LiveControl name="editor-delete-disabled" initialDisabled className="btn btn--danger btn--sm" id="btn-frame-delete">
                  {"Delete"}
                </LiveControl>
                {"\n"}
                <button className="filmstrip-toggle" id="btn-toggle-filmstrip" title="Collapse timeline (Key: ])">
                  {"▼"}
                </button>
                {"\n"}
              </div>
              {"\n"}
            </div>
            {"\n"}
            <div className="filmstrip__track" id="timeline">
            </div>
            {"\n"}
            <p className="filmstrip__hint">
              {"Drag a frame to reorder · "}
              <kbd>
                {"←"}
              </kbd>
              {" "}
              <kbd>
                {"→"}
              </kbd>
              {" to move between frames"}
            </p>
            {"\n"}
          </div>
          {"\n"}
        </div>
        {"\n"}
        {"\n"}
        <aside className="rail rail--right">
          {"\n"}
          <div className="rail__head">
            {"\n"}
            <p className="rail__heading">
              {"Colour"}
            </p>
            {"\n"}
            <button className="rail-toggle" id="btn-toggle-color" title="Collapse colour rail">
              {"▶"}
            </button>
            {"\n"}
          </div>
          {"\n"}
          <div className="swatch-active">
            {"\n"}
            <LiveColorChip className="swatch-active__chip" id="active-chip" name="active-color" />
            {"\n"}
            <LiveText className="swatch-active__hex" id="active-hex" name="active-hex" initial="#FF2E88" />
            {"\n"}
          </div>
          {"\n"}
          <div className="palette" id="palette">
          </div>
          {"\n"}
          <label className="field field--block">
            {"\n"}
            <span className="field__label">
              {"Custom"}
            </span>
            {"\n"}
            <input type="color" id="custom-color" defaultValue="#ff2e88" className="color-input" />
            {"\n"}
          </label>
          {"\n"}
          <button className="btn btn--ghost btn--sm screen-pick-button" id="btn-screen-pick" type="button" title="Pick a colour from anywhere on the screen">
            {"Pick from screen"}
          </button>
          <input data-screen-pick-file="" type="file" accept="image/*" hidden />
          <button data-screen-pick-fallback="" className="btn btn--ghost btn--sm screen-pick-button screen-pick-file" type="button" title="Choose a screenshot instead of sharing your screen" hidden>Use screenshot</button>
          {"\n"}
          <p className="screen-pick-status" id="screen-pick-status" role="status" aria-live="polite">
          </p>
          {"\n"}
          <p className="rail__heading">
            {"Recent"}
          </p>
          {"\n"}
          <div className="palette palette--recent" id="recent">
          </div>
          {"\n"}
        </aside>
        {"\n"}
      </main>
      {"\n"}
    </section>
    {"\n"}
    {"\n"}
    <section className="view view--studio" id="view-studio">
      {"\n"}
      <header className="topbar">
        {"\n"}
        <button className="topbar__back" id="btn-studio-back" title="Back to editor">
          {"←"}
        </button>
        {"\n"}
        <a href="index.html" className="topbar__brand">
          {"PIXEL"}
          <span className="logo__accent">
            {"VERSE"}
          </span>
        </a>
        {"\n"}
        <span className="topbar__crumb">
          {"/ STUDIO"}
        </span>
        {"\n"}
        <div className="topbar__spacer">
        </div>
        {"\n"}
        <label className="field">
          {"\n"}
          <span className="field__label">
            {"Grid"}
          </span>
          {"\n"}
          <select id="studio-grid-size" className="select" defaultValue="32">
            {"\n"}
            <option value="16">
              {"16 × 16"}
            </option>
            {"\n"}
            <option value="32">
              {"32 × 32"}
            </option>
            {"\n"}
            <option value="64">
              {"64 × 64"}
            </option>
            {"\n"}
            <option value="128">
              {"128 × 128"}
            </option>
            {"\n"}
          </select>
          {"\n"}
        </label>
        {"\n"}
        <button className="btn btn--violet" id="btn-motion-lab" type="button" title="Generate animation frames from your artwork">
          Motion Lab
        </button>
        <button className="btn btn--gold" id="btn-studio-save" title="Save options & export animation">
          {"Save"}
        </button>
        {"\n"}
        <button className="btn btn--ghost" type="button" data-account-open="" title="Sign in or create an account">
          {"Account"}
        </button>
        {"\n"}
      </header>
      {"\n"}
      <main className="studio">
        {"\n"}
        {"\n"}
        <div className="studio-toolbar">
          {"\n"}
          <div className="toolset" id="studio-toolset">
            {"\n"}
            <button className="tool is-active" data-tool="pencil" data-accent="hot" title="Pencil — B">
              {"\n"}
              <svg viewBox="0 0 24 24" width="18" height="18">
                <path fill="none" stroke="currentColor" strokeWidth="2" d="M4 20l4-1L20 7l-3-3L5 16z">
                </path>
              </svg>
              {"\n"}
              <span>
                {"Pencil"}
              </span>
              {"\n"}
            </button>
            {"\n"}
            <button className="tool" data-tool="eraser" data-accent="cyan" title="Eraser — E">
              {"\n"}
              <svg viewBox="0 0 24 24" width="18" height="18">
                <g fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M4 16l7-7 6 6-4 4H7z">
                  </path>
                  <path d="M9 21h11">
                  </path>
                </g>
              </svg>
              {"\n"}
              <span>
                {"Eraser"}
              </span>
              {"\n"}
            </button>
            {"\n"}
            <button className="tool" data-tool="fill" data-accent="lime" title="Fill — G">
              {"\n"}
              <svg viewBox="0 0 24 24" width="18" height="18">
                <g fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M5 12l7-7 7 7-7 7z">
                  </path>
                  <path d="M19 15c1.5 2 2 3 2 4a2 2 0 11-4 0c0-1 .5-2 2-4z">
                  </path>
                </g>
              </svg>
              {"\n"}
              <span>
                {"Fill"}
              </span>
              {"\n"}
            </button>
            {"\n"}
            <button className="tool" data-tool="picker" data-accent="gold" title="Pick colour — I">
              {"\n"}
              <svg viewBox="0 0 24 24" width="18" height="18">
                <g fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M17 3l4 4-9 9-4 1 1-4z">
                  </path>
                  <path d="M4 20h6">
                  </path>
                </g>
              </svg>
              {"\n"}
              <span>
                {"Picker"}
              </span>
              {"\n"}
            </button>
            {"\n"}
          </div>
          {"\n"}
          <div className="studio-colors">
            {"\n"}
            <div className="swatch-active" style={{"margin": "0", "padding": "2px 6px"}}>
              {"\n"}
              <LiveColorChip className="swatch-active__chip" id="studio-active-chip" name="studio-active-color" style={{"width": "24px", "height": "24px"}} />
              {"\n"}
              <LiveText className="swatch-active__hex" id="studio-active-hex" name="studio-active-hex" initial="#FF2E88" style={{"fontSize": "11px"}} />
              {"\n"}
            </div>
            {"\n"}
            <div className="palette" id="studio-palette">
            </div>
            {"\n"}
            <input type="color" id="studio-custom-color" defaultValue="#ff2e88" className="color-input" style={{"width": "32px", "height": "28px", "padding": "0"}} title="Custom color" />
            {"\n"}
            <button className="btn btn--ghost btn--sm screen-pick-button" id="btn-studio-screen-pick" type="button" title="Pick a colour from anywhere on the screen">
              {"Pick from screen"}
            </button>
            <input data-screen-pick-file="" type="file" accept="image/*" hidden />
            <button data-screen-pick-fallback="" className="btn btn--ghost btn--sm screen-pick-button screen-pick-file" type="button" title="Choose a screenshot instead of sharing your screen" hidden>Use screenshot</button>
            {"\n"}
            <span className="screen-pick-status" id="studio-screen-pick-status" role="status" aria-live="polite">
            </span>
            {"\n"}
          </div>
          {"\n"}
          <div className="studio-history-actions">
            {"\n"}
            <LiveControl name="studio-undo-disabled" initialDisabled className="btn btn--ghost btn--sm" id="btn-studio-undo">
              {"Undo"}
            </LiveControl>
            {"\n"}
            <LiveControl name="studio-redo-disabled" initialDisabled className="btn btn--ghost btn--sm" id="btn-studio-redo">
              {"Redo"}
            </LiveControl>
            {"\n"}
            <button className="btn btn--danger btn--sm" id="btn-studio-clear">
              {"Clear"}
            </button>
            {"\n"}
            <button className="filmstrip-toggle" id="btn-toggle-studio-toolbar" title="Collapse / Expand studio tools">
              {"▲"}
            </button>
            {"\n"}
          </div>
          {"\n"}
        </div>
        {"\n"}
        <button className="rail-expand-tab" id="btn-expand-studio-toolbar" title="Expand studio tools" hidden style={{"position": "static", "marginBottom": "8px"}}>
          {"▼ Studio Tools"}
        </button>
        {"\n"}
        {"\n"}
        <div className="preview">
          {"\n"}
          <div className="preview__header" style={{"display": "flex", "alignItems": "center", "justifyContent": "space-between", "width": "100%", "maxWidth": "960px", "padding": "0 4px"}}>
            {"\n"}
            <LiveText as="p" className="preview__no" id="studio-frame-no" name="studio-frame-no" initial="1 / 1" style={{"margin": "0"}} />
            {"\n"}
            <div className="stage__zoom" id="studio-zoom-bar" style={{"position": "static"}}>
              {"\n"}
              <button className="zoom-btn" id="btn-studio-zoom-out" title="Zoom out (-)">
                {"-"}
              </button>
              {"\n"}
              <LiveText className="zoom-readout" id="studio-zoom-readout" name="studio-zoom" initial="Fit" />
              {"\n"}
              <button className="zoom-btn" id="btn-studio-zoom-in" title="Zoom in (+)">
                {"+"}
              </button>
              {"\n"}
              <button className="zoom-btn zoom-btn--reset" id="btn-studio-zoom-reset" title="Reset zoom (0)">
                {"Fit"}
              </button>
              {"\n"}
            </div>
            {"\n"}
          </div>
          {"\n"}
          <div className="preview__frame">
            {"\n"}
            <canvas id="studio-canvas" width="640" height="640">
            </canvas>
            {"\n"}
          </div>
          {"\n"}
          <p className="filmstrip__hint" style={{"marginTop": "4px"}}>
            {"Click or drag to draw directly on this frame"}
          </p>
          {"\n"}
        </div>
        {"\n"}
        {"\n"}
        <div className="transport">
          {"\n"}
          <button className="btn btn--step" id="btn-prev" title="Previous frame">
            {"⏮"}
          </button>
          {"\n"}
          <LiveControl name="studio-play-disabled" initialDisabled activeName="studio-play-active" activeClass="is-playing" titleName="studio-play-title" className="btn btn--play" id="btn-play">
            <LiveText name="studio-play-text" initial="▶  Play" />
          </LiveControl>
          {"\n"}
          <button className="btn btn--step" id="btn-next" title="Next frame">
            {"⏭"}
          </button>
          {"\n"}
          <LiveControl name="studio-loop-disabled" activeName="studio-loop-active" className="btn btn--ghost" id="btn-loop">
            <LiveText name="studio-loop-text" initial="🔁  Loop on" />
          </LiveControl>
          {"\n"}
          <LiveControl name="studio-onion-disabled" activeName="studio-onion-active" className="btn btn--ghost" id="btn-studio-onion" title="Toggle onion skin ghosting of previous frames">
            {"🧅 Onion skin"}
          </LiveControl>
          {"\n"}
          <LiveControl name="studio-grid-disabled" activeName="studio-grid-active" className="btn btn--ghost" id="btn-studio-grid-lines" title="Toggle canvas grid lines">
            {"Grid lines"}
          </LiveControl>
          {"\n"}
        </div>
        {"\n"}
        <div className="fps-bar">
          {"\n"}
          <span className="field__label">
            {"FPS"}
          </span>
          {"\n"}
          <div className="fps-options" id="fps-options">
          </div>
          {"\n"}
        </div>
        {"\n"}
        {"\n"}
        <div className="studio-strip">
          {"\n"}
          <div className="studio-strip__head">
            {"\n"}
            <p className="rail__heading">
              {"Sequence"}
            </p>
            {"\n"}
            <div className="studio-strip__actions">
              {"\n"}
              <button className="btn btn--ghost btn--sm" id="btn-studio-empty" title="Add an empty frame after this one">
                {"+ Empty"}
              </button>
              {"\n"}
              <button className="btn btn--violet btn--sm" id="btn-studio-dupe">
                {"Duplicate"}
              </button>
              {"\n"}
              <LiveControl name="studio-delete-disabled" initialDisabled className="btn btn--danger btn--sm" id="btn-studio-delete">
                {"Delete"}
              </LiveControl>
              {"\n"}
            </div>
            {"\n"}
          </div>
          {"\n"}
          <div className="filmstrip__track" id="studio-timeline">
          </div>
          {"\n"}
          <p className="filmstrip__hint">
            {"Drag to reorder · click to jump · "}
            <kbd>
              {"Space"}
            </kbd>
            {" plays"}
          </p>
          {"\n"}
        </div>
        {"\n"}
        {"\n"}
        <div className="info">
          {"\n"}
          <div className="info__cell">
            <span className="info__label">
              {"Frames"}
            </span>
            <LiveText as="span" className="info__value" id="stat-count" name="studio-count" initial={1} />
          </div>
          {"\n"}
          <div className="info__cell">
            <span className="info__label">
              {"Canvas"}
            </span>
            <LiveText as="span" className="info__value" id="stat-size" name="studio-size" initial="32 × 32" />
          </div>
          {"\n"}
          <div className="info__cell">
            <span className="info__label">
              {"FPS"}
            </span>
            <LiveText as="span" className="info__value" id="stat-fps" name="studio-fps" initial={12} />
          </div>
          {"\n"}
          <div className="info__cell">
            <span className="info__label">
              {"Duration"}
            </span>
            <LiveText as="span" className="info__value" id="stat-duration" name="studio-duration" initial="0.08s" />
          </div>
          {"\n"}
          <div className="info__cell">
            <span className="info__label">
              {"Blank"}
            </span>
            <LiveText as="span" className="info__value" id="stat-blank" name="studio-blank" initial={0} />
          </div>
          {"\n"}
        </div>
        {"\n"}
      </main>
      {"\n"}
    </section>
    {"\n"}
    {"\n"}
  </>;
}
