import React from 'react';

export default function ForgeOverlay() {
  return <div className="forge-overlay"><div className="forge-stage"><div className="forge-logo-container">
    <div className="forge-line-1" id="forge-line-1">{[...'PIXELVERSE'].map((letter, index) => <span key={index} className="char slot" data-idx={index}>{letter}</span>)}</div>
    <div className="forge-line-2" id="forge-line-2">{[...'STUDIO'].map((letter, index) => <span key={index} className="char slot" data-idx={index}>{letter}</span>)}</div>
  </div><canvas className="forge-canvas" width="440" height="300" /><div className="forge-footer-tag">FORGING PIXELVERSE STUDIO</div></div></div>;
}
