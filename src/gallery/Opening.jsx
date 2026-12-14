import React, { useState, useRef, useEffect } from 'react';
import { Search, Pause, Play, ArrowRight } from 'lucide-react';
import video from '../assets/chase-the-wind.mp4';
import poster from '../assets/chase-the-wind.jpg';
import { reduced } from './galleryModel.js';
export const filmKey = 'canghe.opening.1080p';
export function shouldStart() {
  if (reduced() || location.search || location.hash) return false;
  try {
    return !sessionStorage.getItem(filmKey);
  } catch {
    return true;
  }
}
export default function Opening({ finish, find, posters, total, en, images }) {
  const vid = useRef(null),
    progress = useRef(null),
    lock = useRef(false);
  const [paused, pause] = useState(false),
    [landing, land] = useState(false);
  const t = (a, b) => (en ? b : a);
  function exit() {
    if (lock.current) return;
    lock.current = true;
    const v = vid.current;
    v?.pause();
    const anchors = [523, 278].map((id) =>
      document.querySelector(`.cg .collection [data-work="${id}"] .art`)?.getBoundingClientRect()
    );
    const rect = document.querySelector('.cg .collection [data-work="518"] .art')?.getBoundingClientRect();
    if (
      anchors.some((anchor) => !anchor?.width) ||
      window.innerWidth < 900 ||
      !rect ||
      !v ||
      !v.animate ||
      !rect.width ||
      rect.top < 0 ||
      reduced()
    ) {
      finish();
      return;
    }
    land(true);
    const dx = rect.left + rect.width / 2 - innerWidth / 2,
      dy = rect.top + rect.height / 2 - innerHeight / 2;
    const scale = Math.max(rect.width / innerWidth, rect.height / innerHeight);
    const x = Math.max(0, 50 - (50 * rect.width) / (scale * innerWidth)),
      y = Math.max(0, 50 - (50 * rect.height) / (scale * innerHeight));
    const ease = 'cubic-bezier(.55,0,.22,1)';
    const zoom = 'translate3d(' + dx + 'px,' + dy + 'px,0) scale(' + scale + ')';
    v.animate(
      [
        { transform: 'translate3d(0,0,0) scale(1)', clipPath: 'inset(0% 0%)', easing: ease },
        { offset: 0.38, transform: 'translate3d(0,0,0) scale(1)', clipPath: 'inset(0% 30%)' },
        { offset: 0.48, transform: 'translate3d(0,0,0) scale(1)', clipPath: 'inset(0% 30%)', easing: ease },
        { transform: zoom, clipPath: 'inset(' + y + '% ' + x + '%)' }
      ],
      { duration: 1160, fill: 'forwards' }
    );
    const slides = document.querySelectorAll('.filmSlide');
    slides.forEach((el, k) => {
      const anchor = anchors[k];
      const start = k ? innerWidth : -innerWidth * 0.3;
      const mid = k ? innerWidth * 0.7 : 0;
      el.animate(
        [
          { left: start + 'px', easing: ease },
          { offset: 0.38, left: mid + 'px' },
          { offset: 0.48, left: mid + 'px', top: '0px', width: '30vw', height: '100%', easing: ease },
          {
            left: anchor.left + 'px',
            top: anchor.top + 'px',
            width: anchor.width + 'px',
            height: anchor.height + 'px'
          }
        ],
        { duration: 1160, fill: 'forwards' }
      );
    });
    document.querySelectorAll('.cg .collection article').forEach((el, i) => {
      if (i > 19 || i === 7) return;
      const col = i % 5,
        s = col % 2 ? 1 : -1;
      el.animate(
        [
          { transform: 'translateY(' + s * 65 + '%) scale(1.065)', filter: 'brightness(.33)' },
          { transform: 'translateY(0) scale(1)', filter: 'brightness(1)' }
        ],
        {
          duration: 580,
          delay: 500 + Math.abs(col - 2) * 48,
          fill: 'backwards',
          easing: 'cubic-bezier(.31,.04,.12,1)'
        }
      );
    });
    const fade = v.animate([{ opacity: 1 }, { opacity: 0 }], { delay: 960, duration: 300, fill: 'forwards' });
    fade.onfinish = finish;
  }
  useEffect(() => {
    let raf = 0,
      active = true;
    function tick() {
      const v = vid.current;
      if (v && progress.current && v.duration) {
        progress.current.style.transform = 'scaleX(' + v.currentTime / v.duration + ')';
      }
      if (active) raf = requestAnimationFrame(tick);
    }
    tick();
    vid.current?.play()?.catch(() => {
      if (active) pause(true);
    });
    const keys = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        exit();
      }
      if (e.key === '/' || (e.key === 'k' && (e.ctrlKey || e.metaKey))) {
        e.preventDefault();
        find();
      }
    };
    const resize = () => {
      if (lock.current) finish();
    };
    addEventListener('keydown', keys);
    addEventListener('resize', resize);
    return () => {
      active = false;
      cancelAnimationFrame(raf);
      removeEventListener('keydown', keys);
      removeEventListener('resize', resize);
    };
  }, []);
  return (
    <section
      className={'opening' + (landing ? ' landing' : '')}
      aria-label={t('花信 · 追风开屏', 'Opening film')}
    >
      <video
        ref={vid}
        muted
        autoPlay
        playsInline
        preload="auto"
        src={video}
        poster={poster}
        onPlay={() => pause(false)}
        onPause={() => pause(true)}
        onEnded={exit}
        onError={finish}
      />
      {[523, 278].map((id, i) => (
        <img className={'filmSlide slide' + i} key={id} alt="" src={images.get(id)?.image} />
      ))}
      <div className="filmUI">
        <div className="filmTop">
          <strong>
            <i />
            {t('苍何', 'Canghe')}
          </strong>
          <button onClick={find}>
            <Search size={17} />
            {t('搜索', 'Search')}
          </button>
          <button onClick={posters}>{t('海报与排版', 'Posters')}</button>
        </div>
        <div className="filmTitle">
          <small>01　/　{t('花信 · 追风', 'CHASE THE WIND')}</small>
          <h1>GPT-Image 2</h1>
          <p>
            {t('提示词图库', 'Prompt Archive')}　·　{total} {t('件作品', 'works')}
          </p>
        </div>
        <div className="filmActions">
          <button
            className="pauseFilm"
            aria-label={paused ? t('播放', 'Play') : t('暂停', 'Pause')}
            onClick={() => {
              const v = vid.current;
              if (v) {
                if (v.paused) v.play()?.catch(finish);
                else v.pause();
              }
            }}
          >
            {paused ? <Play size={18} /> : <Pause size={18} />}
          </button>
          <button className="enterFilm" onClick={exit}>
            {t('进入图墙', 'Enter gallery')} <ArrowRight size={20} />
          </button>
        </div>
        <div className="track">
          <div ref={progress} />
        </div>
      </div>
    </section>
  );
}
