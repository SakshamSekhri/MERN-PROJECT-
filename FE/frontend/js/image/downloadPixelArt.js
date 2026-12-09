import { canvasToBmpBlob, gridToCanvas } from '../animation/export.js';

const FORMATS = new Set(['png', 'jpeg', 'webp', 'bmp', 'svg', 'pdf']);

function safeName(filename) {
  const name = String(filename || 'image').replace(/\.[^.]+$/, '').replace(/[^a-z0-9_-]+/gi, '-').replace(/^-+|-+$/g, '');
  return (name || 'image').slice(0, 80);
}

function validColor(value) {
  return typeof value === 'string' && /^#[\da-f]{6}$/i.test(value);
}

export function pixelArtSvg(grid, scale = 8) {
  const size = grid.length;
  const outputSize = size * scale;
  const cells = [];
  grid.forEach((row, y) => row.forEach((color, x) => {
    if (validColor(color)) cells.push(`<rect x="${x}" y="${y}" width="1" height="1" fill="${color}"/>`);
  }));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${outputSize}" height="${outputSize}" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges">${cells.join('')}</svg>`;
}

/** Make a single-page vector PDF. White fills cells that were transparent. */
export function pixelArtPdf(grid) {
  const size = grid.length;
  const pageSize = 512;
  const cellSize = pageSize / size;
  const commands = [`1 1 1 rg`, `0 0 ${pageSize} ${pageSize} re f`];
  let previous = '';
  grid.forEach((row, y) => row.forEach((color, x) => {
    if (!validColor(color)) return;
    if (color !== previous) {
      commands.push(`${[1, 3, 5].map(i => (parseInt(color.slice(i, i + 2), 16) / 255).toFixed(4)).join(' ')} rg`);
      previous = color;
    }
    commands.push(`${x * cellSize} ${(size - y - 1) * cellSize} ${cellSize} ${cellSize} re f`);
  }));
  const stream = `${commands.join('\n')}\n`;
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageSize} ${pageSize}] /Contents 4 0 R /Resources << >> >>`,
    `<< /Length ${stream.length} >>\nstream\n${stream}endstream`,
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  objects.forEach((object, index) => {
    offsets.push(pdf.length);
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${offsets.length}\n0000000000 65535 f \n`;
  offsets.slice(1).forEach(offset => { pdf += `${String(offset).padStart(10, '0')} 00000 n \n`; });
  pdf += `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return new Blob([pdf], { type: 'application/pdf' });
}

function canvasBlob(canvas, mime, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error(`This browser cannot export ${mime}.`)), mime, quality);
  });
}

export async function downloadPixelArt(grid, format, filename, scale = 8) {
  if (!Array.isArray(grid) || !grid.length) throw new Error('Convert an image before downloading it.');
  if (!FORMATS.has(format)) throw new Error('Choose a supported export format.');
  if (![1, 4, 8, 16].includes(scale)) throw new Error('Choose a supported image size.');

  let blob;
  if (format === 'svg') blob = new Blob([pixelArtSvg(grid, scale)], { type: 'image/svg+xml' });
  else if (format === 'pdf') blob = pixelArtPdf(grid);
  else {
    const canvas = gridToCanvas(grid, scale, { background: ['jpeg', 'bmp'].includes(format) ? '#ffffff' : 'transparent' });
    if (format === 'bmp') blob = canvasToBmpBlob(canvas);
    else {
      const mime = `image/${format}`;
      if (format === 'webp' && !canvas.toDataURL(mime).startsWith(`data:${mime}`)) {
        throw new Error('WebP export is unavailable in this browser. Choose PNG instead.');
      }
      blob = await canvasBlob(canvas, mime, format === 'jpeg' ? 0.95 : undefined);
    }
  }

  const extension = format === 'jpeg' ? 'jpg' : format;
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${safeName(filename)}-pixel-art.${extension}`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
