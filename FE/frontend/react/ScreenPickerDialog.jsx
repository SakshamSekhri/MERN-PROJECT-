import React, { useEffect, useLayoutEffect, useRef } from 'react';

export default function ScreenPickerDialog({ image, source, onCancel, onPick }) {
  const canvasRef = useRef(null);
  const cancelRef = useRef(null);

  useLayoutEffect(() => {
    canvasRef.current?.getContext('2d', { willReadFrequently: true })?.drawImage(image, 0, 0);
    cancelRef.current?.focus();
  }, [image]);

  useEffect(() => {
    const onKey = event => {
      if (event.key === 'Escape') { event.preventDefault(); onCancel(); }
      else if (event.key === 'Tab') { event.preventDefault(); cancelRef.current?.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onCancel]);

  const pick = event => {
    try {
      const canvas = canvasRef.current;
      const rect = canvas.getBoundingClientRect();
      const x = Math.max(0, Math.min(canvas.width - 1, Math.floor((event.clientX - rect.left) * canvas.width / rect.width)));
      const y = Math.max(0, Math.min(canvas.height - 1, Math.floor((event.clientY - rect.top) * canvas.height / rect.height)));
      const rgb = canvas.getContext('2d').getImageData(x, y, 1, 1).data;
      onPick(`#${[rgb[0], rgb[1], rgb[2]].map(value => value.toString(16).padStart(2, '0')).join('')}`);
    } catch { onPick(null); }
  };

  return <div className="screen-pick-overlay" role="dialog" aria-modal="true" aria-label="Choose a screen colour">
    <div className="screen-pick-dialog">
      <div className="screen-pick-dialog__head"><strong>PIXELVERSE / PICK COLOUR</strong>
        <button ref={cancelRef} className="btn btn--ghost btn--sm" type="button" onClick={onCancel}>Cancel</button></div>
      <p>Click a colour in this {source}. This image stays on your device and is discarded when you close this window.</p>
      <div className="screen-pick-dialog__image">
        <canvas ref={canvasRef} className="screen-pick-preview" width={image.width} height={image.height}
          aria-label={`Click a colour in the ${source}`} onClick={pick} />
      </div>
    </div>
  </div>;
}
