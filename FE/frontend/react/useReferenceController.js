import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { state } from '../js/core/state.js';
import { imageToGrid, loadImageFromFile, releaseImage } from '../js/image/pixelate.js';
import { drawThumbnail } from '../js/canvas/renderer.js';
import { downloadPixelArt } from '../js/image/downloadPixelArt.js';
import { go, onEnter } from '../js/core/router.js';
import { scheduleAutosave } from '../js/views/editor.js';

export function useReferenceController() {
  const [step, setStep] = useState('upload');
  const [source, setSource] = useState(null);
  const [filename, setFilename] = useState('—');
  const [result, setResult] = useState(null);
  const [stale, setStale] = useState(false);
  const [error, setError] = useState('');
  const [over, setOver] = useState(false);
  const [hiddenOriginal, setHiddenOriginal] = useState(false);
  const [menu, setMenu] = useState(null);
  const [flash, setFlash] = useState(false);
  const [options, setOptions] = useState({ gridSize: 32, fit: 'cover', paletteSize: 16, method: 'median-cut' });
  const [exportFormat, setExportFormat] = useState('png');
  const [exportScale, setExportScale] = useState(8);
  const inputRef = useRef(null), previewRef = useRef(null), flashTimer = useRef(null), sourceRef = useRef(null);

  useLayoutEffect(() => {
    onEnter('reference', () => {
      if (!state.reference?.grid) return;
      const restored = { grid: state.reference.grid, palette: state.reference.palette || [], colorsBefore: state.reference.palette?.length || 0 };
      setResult(restored); setStale(false); setStep('workspace');
      if (state.reference.image) { setSource(state.reference.image); sourceRef.current = state.reference.image; }
    });
  }, []);
  useEffect(() => {
    if (!result || !previewRef.current) return;
    drawThumbnail(previewRef.current, result.grid);
    setFlash(false);
    const frame = requestAnimationFrame(() => setFlash(true));
    clearTimeout(flashTimer.current);
    flashTimer.current = setTimeout(() => setFlash(false), 900);
    return () => { cancelAnimationFrame(frame); clearTimeout(flashTimer.current); };
  }, [result]);
  useEffect(() => {
    const close = () => setMenu(null);
    document.addEventListener('click', close);
    document.addEventListener('scroll', close, true);
    return () => { document.removeEventListener('click', close); document.removeEventListener('scroll', close, true); };
  }, []);
  useEffect(() => () => { if (sourceRef.current && sourceRef.current !== state.reference?.image) releaseImage(sourceRef.current); }, []);

  async function loadFile(file) {
    if (!file) return;
    setError('');
    try {
      const image = await loadImageFromFile(file);
      if (sourceRef.current !== state.reference?.image) releaseImage(sourceRef.current);
      sourceRef.current = image; setSource(image); setFilename(file.name || 'Pasted image');
      setResult(null); setStale(false); setStep('workspace'); setHiddenOriginal(false);
    } catch (cause) { setError(cause.message); }
  }
  function changeOption(name, value) { setOptions(current => ({ ...current, [name]: value })); if (result) setStale(true); }
  function convert() {
    if (!source) return;
    try { setResult(imageToGrid(source, options.gridSize, { fit: options.fit, paletteSize: options.paletteSize, method: options.method })); setStale(false); setError(''); }
    catch (cause) { setError(cause.message); }
  }
  function use() {
    if (!result || stale) return;
    state.reference = { grid: result.grid, palette: result.palette, image: source, options };
    state.gridSize = result.grid.length;
    const size = document.getElementById('grid-size');
    if (size) { size.value = String(state.gridSize); size.dispatchEvent(new Event('change')); }
    go('editor'); scheduleAutosave();
  }
  async function download() {
    if (!result || stale) return;
    try { await downloadPixelArt(result.grid, exportFormat, filename, exportScale); setError(''); }
    catch (cause) { setError(cause.message); }
  }
  function reset() {
    if (sourceRef.current !== state.reference?.image) releaseImage(sourceRef.current);
    sourceRef.current = null; setSource(null); setResult(null); setStale(false); setStep('upload'); setMenu(null);
    if (inputRef.current) inputRef.current.value = '';
  }
  function menuAction(action) {
    if (action === 'convert') convert();
    if (action === 'hide') setHiddenOriginal(value => !value);
    if (action === 'remove') reset();
    if (action === 'resolution') document.getElementById('ref-size')?.focus();
    setMenu(null);
  }
  return { step, source, filename, result, stale, error, over, hiddenOriginal, menu, flash, options, exportFormat, exportScale, inputRef, previewRef,
    loadFile, changeOption, convert, use, download, reset, menuAction, setOver, setHiddenOriginal, setMenu, setExportFormat, setExportScale };
}
