import React, { useRef, useEffect, useState } from 'react';
import { reduced, revealFor } from './galleryModel.js';
const panelCounts = {
  blinds: [7, 1],
  split: [1, 3],
  blocks: [3, 3],
  pixels: [9, 7]
};
function PrintMask({ name, id }) {
  const [cols, rows] = panelCounts[name];
  return (
    <svg width="0" height="0" className="print-mask" aria-hidden="true" focusable="false">
      <defs>
        <clipPath id={'print-cut-' + id} clipPathUnits="objectBoundingBox">
          {Array.from({ length: cols * rows }, (_, i) => {
            const col = i % cols,
              row = Math.floor(i / cols);
            const delay =
              name === 'split'
                ? row * 48
                : name === 'blinds'
                  ? col * 31
                  : name === 'blocks'
                    ? (col + 2 - row) * 55
                    : ((i * 43 + col * 17 + row * 11 + id * 13) % 67) * 4;
            const side =
              name === 'split'
                ? row % 2
                  ? '100% 50%'
                  : '0% 50%'
                : name === 'blinds'
                  ? col % 2
                    ? '50% 100%'
                    : '50% 0%'
                  : name === 'blocks'
                    ? '0% 100%'
                    : '50% 50%';
            return (
              <rect
                key={i}
                x={col / cols - 0.0015}
                y={row / rows - 0.0015}
                width={1 / cols + 0.003}
                height={1 / rows + 0.003}
                style={{ transformOrigin: side, '--lag': delay + 'ms' }}
              />
            );
          })}
        </clipPath>
      </defs>
    </svg>
  );
}
export default function RevealTile({ id, enabled, children }) {
  const cut = revealFor(id);
  const panels = Boolean(panelCounts[cut]);
  const tile = useRef(null);
  const arm = useRef(0),
    release = useRef(0),
    over = useRef(false);
  const [frame, setFrame] = useState(''),
    [open, setOpen] = useState(false);
  function stop() {
    clearTimeout(arm.current);
    arm.current = 0;
    clearTimeout(release.current);
    release.current = 0;
  }
  function retract() {
    stop();
    setOpen(false);
    release.current = window.setTimeout(() => {
      setFrame('');
      release.current = 0;
    }, 390);
  }
  function requestReveal() {
    const host = tile.current;
    if (!enabled || !host || arm.current || open || host.closest('.returning')) return;
    const target = host.querySelector('.art > img');
    if (!target?.complete || !target.naturalWidth) return;
    stop();
    arm.current = window.setTimeout(
      () => {
        arm.current = 0;
        if (!host.isConnected || host.closest('.returning') || document.querySelector('.cg dialog[open]'))
          return;
        if (!over.current && !host.matches(':focus-within')) return;
        setFrame(target.currentSrc || target.src);
        if (host.querySelector('.uncut img')?.complete) setOpen(true);
      },
      reduced() ? 0 : 90
    );
  }
  useEffect(() => {
    if (!enabled) {
      over.current = false;
      stop();
      setFrame('');
      setOpen(false);
    }
    return stop;
  }, [enabled]);
  function track(e) {
    if (e.pointerType === 'touch' || !enabled) return;
    over.current = true;
    requestReveal();
  }
  return (
    <article
      ref={tile}
      data-work={id}
      data-cut={cut}
      data-panels={panels ? 'true' : undefined}
      data-unveil={open ? 'open' : undefined}
      onPointerEnter={track}
      onPointerMove={track}
      onPointerLeave={() => {
        over.current = false;
        if (!tile.current?.matches(':has(:focus-visible)')) retract();
      }}
      onFocus={(e) => {
        if (e.target.matches(':focus-visible')) requestReveal();
      }}
      onBlur={(e) => {
        if (!over.current && !e.currentTarget.contains(e.relatedTarget)) retract();
      }}
      onLoadCapture={(e) => {
        const img = e.target;
        if (img.closest('.uncut')) {
          if (enabled && !release.current && (over.current || tile.current?.matches(':focus-within'))) {
            if (panels) tile.current?.querySelector('.print-mask rect')?.getBoundingClientRect();
            setOpen(true);
          }
        } else if (over.current || tile.current?.matches(':has(:focus-visible)')) requestReveal();
      }}
    >
      {children}
      {panels && frame && <PrintMask name={cut} id={id} />}
      <div
        className="uncut"
        aria-hidden="true"
        style={panels && frame ? { clipPath: 'url(#print-cut-' + id + ')' } : undefined}
      >
        {frame && <img alt="" src={frame} draggable={false} />}
      </div>
    </article>
  );
}
