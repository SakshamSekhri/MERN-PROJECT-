// Converted from the original PixelVerse page. Keep element IDs used by the drawing modules.
import React from 'react';
import { useReferenceController } from '../useReferenceController.js';
import { LiveColorChip, LiveControl, LivePanel, LiveText } from '../LiveUi.jsx';

export default function ReferencePage() {
  const ref = useReferenceController();
  return <>
    {"\n"}
    {"\n"}
    <section className="view view--reference is-active" id="view-reference">
      {"\n"}
      <header className="topbar">
        {"\n"}
        <a href="index.html" className="topbar__back" id="btn-ref-back" title="Back to landing page">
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
          {"/ REFERENCE"}
        </span>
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
      <main className="reference">
        {"\n"}
        {"\n"}
        <div id="ref-upload" hidden={ref.step !== 'upload'}>
          {"\n"}
          <div className={`drop${ref.over ? ' is-over' : ''}`} id="ref-drop" onClick={() => ref.inputRef.current?.click()} onDragEnter={event => { event.preventDefault(); ref.setOver(true); }} onDragOver={event => { event.preventDefault(); ref.setOver(true); }} onDragLeave={event => { event.preventDefault(); ref.setOver(false); }} onDrop={event => { event.preventDefault(); ref.setOver(false); void ref.loadFile(event.dataTransfer.files[0]); }}>
            {"\n"}
            <div className="drop__icon">
              {"\n"}
              <svg viewBox="0 0 24 24" width="40" height="40">
                <g fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="4" width="18" height="16">
                  </rect>
                  <path d="M3 16l5-5 4 4 3-3 6 6">
                  </path>
                  <circle cx="8.5" cy="8.5" r="1.5">
                  </circle>
                </g>
              </svg>
              {"\n"}
            </div>
            {"\n"}
            <p className="drop__title">
              {"Drop an image, or click to browse"}
            </p>
            {"\n"}
            <p className="drop__body">
              {"Convert it to pixel art to download or use as a drawing reference."}
            </p>
            {"\n"}
            <p className="drop__types">
              {"JPG · PNG · WEBP · GIF"}
            </p>
            {"\n"}
          </div>
          {"\n"}
          <input ref={ref.inputRef} type="file" id="ref-file" accept="image/*" hidden onChange={event => void ref.loadFile(event.target.files[0])} />
          {"\n"}
          <p className="ref-error" id="ref-error">{ref.error}</p>
          {"\n"}
        </div>
        {"\n"}
        {"\n"}
        <div id="ref-workspace" hidden={ref.step === 'upload'} style={{"display": "contents"}}>
          {"\n"}
          <div className="ref-grid">
            {"\n"}
            <div className={`ref-panel${ref.hiddenOriginal ? ' is-hidden' : ''}`} id="ref-source-panel">
              {"\n"}
              <div className="ref-panel__head">
                {"\n"}
                <p className="rail__heading">
                  {"Original"}
                </p>
                {"\n"}
                <button className="btn btn--ghost btn--sm" id="btn-ref-hide" onClick={() => ref.setHiddenOriginal(value => !value)}>
                  {ref.hiddenOriginal ? 'Show original' : 'Hide original'}
                </button>
                {"\n"}
              </div>
              {"\n"}
              <div className="ref-panel__body">
                {"\n"}
                <img id="ref-source" src={ref.source?.src || undefined} alt="Uploaded reference" onContextMenu={event => { event.preventDefault(); ref.setMenu({ left: event.clientX, top: event.clientY }); }} />
                {"\n"}
              </div>
              {"\n"}
              <p className="filmstrip__hint">
                <span id="ref-filename">{ref.filename}</span>
                {" · "}
                <span id="ref-dims">{ref.source ? `${ref.source.naturalWidth} × ${ref.source.naturalHeight}` : '—'}</span>
              </p>
              {"\n"}
            </div>
            {"\n"}
            <div className="ref-panel">
              {"\n"}
              <div className="ref-panel__head">
                {"\n"}
                <p className="rail__heading">
                  {"Pixel reference"}
                </p>
                {"\n"}
              </div>
              {"\n"}
              <div className="ref-panel__body">
                {"\n"}
                <canvas ref={ref.previewRef} id="ref-preview" width="256" height="256" hidden={!ref.result} className={`${ref.stale ? 'is-stale ' : ''}${ref.flash ? 'is-flash' : ''}`}>
                </canvas>
                {"\n"}
                <div className="ref-placeholder" id="ref-placeholder" hidden={Boolean(ref.result)}>
                  {"\n"}
                  <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true">
                    <g fill="none" stroke="currentColor" strokeWidth="2">
                      <rect x="3" y="3" width="18" height="18">
                      </rect>
                      <path d="M3 9h18M3 15h18M9 3v18M15 3v18" opacity=".4">
                      </path>
                    </g>
                  </svg>
                  {"\n"}
                  <p>
                    {"Not converted yet"}
                  </p>
                  {"\n"}
                </div>
                {"\n"}
              </div>
              {"\n"}
              <div className="ref-swatches" id="ref-palette">{ref.result?.palette.map((hex, index) => <span key={`${hex}-${index}`} className="ref-chip" style={{ background: hex }} title={hex} />)}</div>
              {ref.result && <div className="ref-export">
                <p className="rail__heading">Save pixel art</p>
                <div className="ref-export__controls">
                  <label className="field field--block"><span className="field__label">Format</span>
                    <select className="select" aria-label="Pixel art download format" value={ref.exportFormat} onChange={event => ref.setExportFormat(event.target.value)}>
                      <option value="png">PNG · transparent</option>
                      <option value="webp">WebP · transparent</option>
                      <option value="jpeg">JPEG · white background</option>
                      <option value="bmp">BMP · white background</option>
                      <option value="svg">SVG · vector</option>
                      <option value="pdf">PDF · print ready</option>
                    </select>
                  </label>
                  {ref.exportFormat !== 'pdf' && <label className="field field--block"><span className="field__label">Size</span>
                    <select className="select" aria-label="Pixel art download size" value={ref.exportScale} onChange={event => ref.setExportScale(Number(event.target.value))}>
                      {[1, 4, 8, 16].map(scale => <option key={scale} value={scale}>{scale}× · {ref.result.grid.length * scale}px</option>)}
                    </select>
                  </label>}
                </div>
                <button className="btn btn--lime" type="button" disabled={ref.stale} onClick={() => void ref.download()}>Download pixel art ↓</button>
                {ref.stale && <p className="ref-export__hint">Convert again to export the new settings.</p>}
                {ref.error && <p className="ref-export__error" role="alert">{ref.error}</p>}
              </div>}
              {"\n"}
            </div>
            {"\n"}
          </div>
          {"\n"}
          <div className="ref-options">
            {"\n"}
            <label className="field field--block">
              {"\n"}
              <span className="field__label">
                {"Resolution"}
              </span>
              {"\n"}
              <select id="ref-size" className="select" value={ref.options.gridSize} onChange={event => ref.changeOption('gridSize', Number(event.target.value))}>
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
            <label className="field field--block">
              {"\n"}
              <span className="field__label">
                {"Framing"}
              </span>
              {"\n"}
              <select id="ref-fit" className="select" value={ref.options.fit} onChange={event => ref.changeOption('fit', event.target.value)}>
                {"\n"}
                <option value="cover">
                  {"Crop to square"}
                </option>
                {"\n"}
                <option value="contain">
                  {"Fit whole image"}
                </option>
                {"\n"}
              </select>
              {"\n"}
            </label>
            {"\n"}
            <label className="field field--block">
              {"\n"}
              <span className="field__label">
                {"Colours"}
              </span>
              {"\n"}
              <select id="ref-colors" className="select" value={ref.options.paletteSize} onChange={event => ref.changeOption('paletteSize', Number(event.target.value))}>
                {"\n"}
                <option value="8">
                  {"8"}
                </option>
                {"\n"}
                <option value="16">
                  {"16"}
                </option>
                {"\n"}
                <option value="32">
                  {"32"}
                </option>
                {"\n"}
                <option value="0">
                  {"No limit"}
                </option>
                {"\n"}
              </select>
              {"\n"}
            </label>
            {"\n"}
            <label className="field field--block">
              {"\n"}
              <span className="field__label">
                {"Method"}
              </span>
              {"\n"}
              <select id="ref-method" className="select" value={ref.options.method} onChange={event => ref.changeOption('method', event.target.value)}>
                {"\n"}
                <option value="median-cut">
                  {"Median cut"}
                </option>
                {"\n"}
                <option value="quantize">
                  {"Channel quantise"}
                </option>
                {"\n"}
              </select>
              {"\n"}
            </label>
            {"\n"}
          </div>
          {"\n"}
          <div className="info">
            {"\n"}
            <div className="info__cell">
              <span className="info__label">
                {"Grid"}
              </span>
              <span className="info__value" id="ref-stat-cells">{ref.result ? `${ref.result.grid.length} × ${ref.result.grid.length}` : '—'}</span>
            </div>
            {"\n"}
            <div className="info__cell">
              <span className="info__label">
                {"Colours before"}
              </span>
              <span className="info__value" id="ref-stat-before">{ref.result?.colorsBefore ?? '—'}</span>
            </div>
            {"\n"}
            <div className="info__cell">
              <span className="info__label">
                {"Colours after"}
              </span>
              <span className="info__value" id="ref-stat-after">{ref.result?.palette.length ?? '—'}</span>
            </div>
            {"\n"}
          </div>
          {"\n"}
          <p className={`ref-status${ref.stale ? ' is-warn' : ''}`} id="ref-status" role="status" aria-live="polite">{!ref.result ? 'Pick your settings, then convert' : ref.stale ? 'Settings changed — convert again to update' : 'Ready to download or use as a reference'}</p>
          {"\n"}
          <div className="ref-actions">
            {"\n"}
            <button className="btn btn--ghost" id="btn-ref-reset" onClick={ref.reset}>
              {"Choose another image"}
            </button>
            {"\n"}
            <button className={`btn ${!ref.result || ref.stale ? 'btn--cyan' : 'btn--ghost'}`} id="btn-ref-convert" onClick={ref.convert}>
              {ref.result ? 'Convert again' : 'Convert to pixel art'}
            </button>
            {"\n"}
            <button className="btn btn--cyan" id="btn-ref-use" disabled={!ref.result || ref.stale} onClick={ref.use}>
              {"Use as reference →"}
            </button>
            {"\n"}
          </div>
          {"\n"}
        </div>
        {"\n"}
      </main>
      {"\n"}
      <div className="ctx-menu" id="ref-menu" hidden={!ref.menu} style={ref.menu || undefined} onClick={event => { event.stopPropagation(); ref.menuAction(event.target.dataset.menu); }}>
        {"\n"}
        <button data-menu="convert">
          {"Convert to pixel art"}
        </button>
        {"\n"}
        <button data-menu="resolution">
          {"Change pixel resolution"}
        </button>
        {"\n"}
        <button data-menu="hide">
          {"Hide / show reference"}
        </button>
        {"\n"}
        <button data-menu="remove">
          {"Remove image"}
        </button>
        {"\n"}
      </div>
      {"\n"}
    </section>
    {"\n"}
    {"\n"}
    <section className="view view--editor" id="view-editor">
      {"\n"}
      <header className="topbar">
        {"\n"}
        <a href="index.html" className="topbar__back" data-action="home" title="Back to start">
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
          {"editor"}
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
            <a href="blank.html" className="btn btn--gold" id="btn-start-creating">
              {"Start creating"}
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
  </>;
}
