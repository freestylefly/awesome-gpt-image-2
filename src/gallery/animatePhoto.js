import { reduced } from './galleryModel.js';

// Map the clipped wall tile to the uncropped photograph, reversing the path on return.
// The caller cancels the temporary layer when the reader changes photos mid-animation.
export function animatePhoto({ reverse, complete, pop, card, hero, grid, lane, zoom }) {
  const ease = 'cubic-bezier(.66,0,.14,1)';
  const source = card?.querySelector('img');
  if (
    !pop ||
    !card ||
    !hero ||
    !source ||
    !pop.animate ||
    reduced() ||
    lane !== 'gallery' ||
    !source.naturalWidth ||
    zoom
  ) {
    complete();
    return null;
  }
  const uncut = reverse ? null : card.closest('article[data-unveil="open"]')?.querySelector('.uncut img');
  const frame = (uncut || card).getBoundingClientRect(),
    box = hero.getBoundingClientRect();
  if (!box.width || frame.bottom < 108 || frame.top > innerHeight) {
    complete();
    return null;
  }
  const w = source.naturalWidth,
    h = source.naturalHeight;
  const k = Math.min(box.width / w, box.height / h),
    W = w * k,
    H = h * k;
  const x = box.left + (box.width - W) / 2,
    y = box.top + (box.height - H) / 2;
  const contain = !!uncut || !!card.closest('.few');
  const current =
    uncut || reverse || !window.DOMMatrix
      ? 1
      : new DOMMatrix(getComputedStyle(source).transform === 'none' ? '' : getComputedStyle(source).transform)
          .a;
  const scale = (contain ? Math.min : Math.max)(frame.width / W, frame.height / H) * current;
  const offsetX = frame.left + (frame.width - W * scale) / 2,
    offsetY = frame.top + (frame.height - H * scale) * (contain ? 0.5 : 0.4);
  const cropX = Math.max(0, (W - frame.width / scale) / 2),
    cropY = Math.max(0, H - frame.height / scale);
  const clone = source.cloneNode(false);
  clone.loading = 'eager';
  clone.alt = '';
  clone.style.cssText =
    'position:fixed;z-index:20;left:0;top:0;pointer-events:none;max-width:none;transform-origin:0 0;width:' +
    W +
    'px;height:' +
    H +
    'px;';
  pop.appendChild(clone);
  const list = [];
  const run = (el, from, to, duration, delay = 0, curve = ease) => {
    const a = el.animate(reverse ? [to, from] : [from, to], {
      duration,
      delay,
      easing: curve,
      fill: 'both'
    });
    list.push(a);
    return a;
  };
  const len = reverse ? 445 : 645;
  const main = run(
    clone,
    {
      transform: 'translate3d(' + offsetX + 'px,' + offsetY + 'px,0) scale(' + scale + ')',
      clipPath: 'inset(' + cropY * 0.4 + 'px ' + cropX + 'px ' + cropY * 0.6 + 'px)'
    },
    { transform: 'translate3d(' + x + 'px,' + y + 'px,0) scale(1)', clipPath: 'inset(0px 0px 0px 0px)' },
    len
  );
  hero.style.visibility = 'hidden';
  card.style.visibility = 'hidden';
  if (uncut) uncut.style.visibility = 'hidden';
  const col = frame.left + frame.width / 2;
  grid?.querySelectorAll('article').forEach((tile) => {
    if (tile.contains(card) || !tile.animate) return;
    const r = tile.getBoundingClientRect();
    if (r.bottom < 100 || r.top > innerHeight) return;
    const d = Math.round((r.left + r.width / 2 - col) / frame.width);
    run(
      tile,
      { transform: 'none', opacity: 1 },
      {
        transform:
          'translate3d(' +
          Math.sign(d) * 66 +
          '%,' +
          (d ? (d % 2 ? 18 : -18) : r.top < frame.top ? -80 : 80) +
          '%,0)',
        opacity: 0
      },
      len * 0.73,
      Math.min(4, Math.abs(d)) * 22
    );
  });
  run(
    pop.querySelector('.reader'),
    { opacity: 0 },
    { opacity: 1 },
    len * 0.69,
    reverse ? 90 : 60,
    'ease-in-out'
  );
  run(
    pop.querySelector('.readText'),
    { transform: 'translateX(38%)', opacity: 0 },
    { transform: 'translateX(0%)', opacity: 1 },
    reverse ? 255 : 365,
    reverse ? 0 : 275,
    'cubic-bezier(.2,.7,.16,1)'
  );
  const track = pop.querySelector('.contact');
  if (track)
    run(
      track,
      { transform: 'translateY(85%)', opacity: 0 },
      { transform: 'translateY(0%)', opacity: 1 },
      reverse ? 200 : 315,
      reverse ? 0 : 320,
      'ease-out'
    );
  const clean = () => {
    main.onfinish = null;
    list.forEach((a) => a.cancel?.());
    hero.style.visibility = '';
    card.style.visibility = '';
    if (uncut) uncut.style.visibility = '';
    clone.remove();
  };

  main.onfinish = () => {
    if (!reverse) clean();
    complete();
  };
  return clean;
}
