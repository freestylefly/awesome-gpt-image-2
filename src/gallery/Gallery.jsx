import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Search,
  ChevronDown,
  Check,
  Copy,
  X,
  Play,
  ArrowLeft,
  ArrowRight,
  Heart,
  Maximize2,
  ZoomIn,
  ZoomOut,
  SlidersHorizontal,
  Grid2X2,
  Scan,
  Sparkles
} from 'lucide-react';
import Opening from './Opening';
import RevealTile from './RevealTile';
import { wallOrder, matches, reduced, pageSize, shouldPlayOpening } from './galleryModel.js';
import { animatePhoto } from './animatePhoto.js';
import './gallery.css';
const PRIMARY_CATS = ['Posters & Typography', 'Photography & Realism', 'Illustration & Art'];
export default function Gallery({
  siteData,
  casesById,
  en,
  navigation,
  controls,
  children,
  localize,
  favoriteIds,
  busyId,
  onFavorite,
  onGenerate,
  overlayOpen
}) {
  const [intro, showIntro] = useState(() => {
    const navigationType = performance.getEntriesByType('navigation')[0]?.type;
    return !overlayOpen && shouldPlayOpening(location, navigationType, reduced());
  });
  function finish() {
    showIntro(false);
  }
  const grid = useRef(null);
  const restore = useRef(false);
  const params = useMemo(() => new URLSearchParams(location.search), []);
  const [query, setQuery] = useState(params.get('q') || ''),
    [category, setCategory] = useState(
      siteData.categories.includes(params.get('cat')) ? params.get('cat') : 'All'
    ),
    [styleFilter, setStyle] = useState('All'),
    [scene, setScene] = useState('All');
  const [page, setPage] = useState(pageSize),
    [more, setMore] = useState(false);
  const [view, setView] = useState(null);
  const [copied, setCopied] = useState(''),
    [manual, setManual] = useState(''),
    [zoom, setZoom] = useState(false);
  const [dir, setDirection] = useState(1);
  const timer = useRef(0),
    token = useRef(0),
    search = useRef(null),
    last = useRef(null),
    body = useRef(null);
  const modal = useRef(null),
    scroll = useRef(0);
  const t = (zh, eng) => (en ? eng : zh);
  const label = (c) => (c === 'All' ? t('全部', 'All') : localize(c));
  const cases = useMemo(() => wallOrder(siteData.cases), [siteData]);
  const filtered = useMemo(
    () => cases.filter((c) => matches(c, category, styleFilter, scene, query)),
    [cases, category, styleFilter, scene, query]
  );
  const hot = useMemo(() => cases.filter((c) => c.featured).slice(0, 8), [cases]);
  const pool = view?.lane === 'hot' ? hot : filtered;
  const at = pool.findIndex((c) => c.id === view?.id),
    item = pool[at];
  useEffect(() => () => clearTimeout(timer.current), []);
  const filteredMode = category !== 'All' || styleFilter !== 'All' || scene !== 'All' || query.trim() !== '';
  React.useLayoutEffect(() => {
    if (reduced()) return;
    const tiles = grid.current?.querySelectorAll('article');
    if (!tiles || intro) return;
    tiles.forEach((el, i) => {
      if (i >= 25 || !el.animate) return;
      el.getAnimations?.().forEach((a) => a.cancel());
      el.animate(
        [
          { opacity: 0.12, transform: 'translateY(' + ((i % 5) % 2 ? -1 : 1) * 34 + 'px)' },
          { opacity: 1, transform: 'translateY(0)' }
        ],
        {
          duration: 310,
          delay: Math.abs((i % 5) - 2) * 31,
          fill: 'backwards',
          easing: 'cubic-bezier(.18,.75,.2,1)'
        }
      );
    });
  }, [category, query, scene, styleFilter]);
  const reset = () => {
    setQuery('');
    setCategory('All');
    setStyle('All');
    setScene('All');
    setMore(false);
    setPage(pageSize);
  };
  const rewind = () => window.scrollTo({ top: 0, behavior: 'instant' });
  function playOpening() {
    if (location.hash || location.search) {
      window.history.replaceState(window.history.state, '', location.pathname);
    }
    reset();
    rewind();
    showIntro(true);
  }
  useEffect(() => {
    setPage(pageSize);
  }, [query, category, styleFilter, scene]);
  function clearCopy() {
    token.current++;
    clearTimeout(timer.current);
    setCopied('');
    setManual('');
  }
  async function copy(text, key) {
    clearCopy();
    const seq = token.current;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      if (token.current !== seq) return;
      const box = document.createElement('textarea');
      box.value = text;
      box.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
      (modal.current || document.body).appendChild(box);
      box.select();
      let ok = false;
      try {
        ok = document.execCommand('copy');
      } catch {}
      box.remove();
      if (!ok) {
        setManual(text);
        return;
      }
    }
    if (token.current === seq) {
      setCopied(key);
      timer.current = window.setTimeout(() => setCopied(''), 2000);
    }
  }
  const currentCard = useRef(null),
    entry = useRef(false),
    flight = useRef(null);
  const picture = useRef(null),
    progressLine = useRef(null);
  const swipe = useRef(null),
    blockClick = useRef(false);
  const strip = useRef(null);
  React.useLayoutEffect(() => {
    if (history.state?.cg)
      try {
        history.replaceState(null, '');
      } catch {}
  }, []);
  function browse() {
    const cards = Array.from(grid.current?.querySelectorAll('.art') || []);
    if (!cards.length) return;
    let distance = Infinity,
      index = 0;
    cards.forEach((btn, i) => {
      const r = btn.getBoundingClientRect();
      if (r.top < 108 || r.bottom > innerHeight + 1) return;
      const score =
        filtered[i].id === currentCard.current
          ? -1
          : Math.hypot(r.left + r.width / 2 - innerWidth / 2, r.top + r.height / 2 - 54 - innerHeight / 2);
      if (score < distance) {
        distance = score;
        index = i;
      }
    });
    enter(filtered[index], 'gallery', cards[index]);
  }
  function enter(c, lane, el) {
    unpin.current?.();
    last.current = el.closest('article')?.querySelector('.art') || el;
    scroll.current = window.scrollY;
    clearCopy();
    setZoom(false);
    setDirection(1);
    const target = { id: c.id, lane };
    setView(target);
    try {
      history.pushState({ cg: target }, '');
    } catch {}
  }
  function destination() {
    if (view?.lane === 'gallery') {
      currentCard.current = item?.id || null;
      const tiles = grid.current?.querySelectorAll('.art');
      const card = tiles?.[at] || tiles?.[0];
      if (!card) return;
      last.current = card;
      const r = card.getBoundingClientRect();
      if (r.top < 107 || r.bottom > innerHeight + 1) {
        window.scrollTo({
          top: Math.max(0, window.scrollY + r.top - 108 - Math.max(0, (innerHeight - 108 - r.height) / 2)),
          behavior: 'instant'
        });
        scroll.current = window.scrollY;
      }
    } else if (view?.lane === 'hot') {
      last.current = document.querySelectorAll('.cg .popular button')[at] || last.current;
    }
    return last.current;
  }
  const unpin = useRef(null);
  useEffect(() => () => unpin.current?.(), [query, category, styleFilter, scene, intro]);
  function markReturn() {
    const parent = grid.current,
      selected = last.current?.closest('article');
    if (!parent || !selected || !parent.contains(selected) || !selected.isConnected) return;
    unpin.current?.();
    parent.classList.add('returning');
    selected.classList.add('recent');
    const clearHighlight = () => {
      parent.classList.remove('returning');
      selected.classList.remove('recent');
      window.removeEventListener('pointermove', clearHighlight);
      window.removeEventListener('keydown', clearHighlight);
      window.removeEventListener('pointerdown', clearHighlight);
      window.removeEventListener('scroll', clearHighlight);
      unpin.current = null;
    };
    unpin.current = clearHighlight;
    window.addEventListener('pointermove', clearHighlight);
    window.addEventListener('keydown', clearHighlight);
    window.addEventListener('pointerdown', clearHighlight);
    window.addEventListener('scroll', clearHighlight);
  }
  function leave() {
    destination();
    setView(null);
    clearCopy();
    setZoom(false);
    requestAnimationFrame(() => {
      window.scrollTo({ top: scroll.current, behavior: 'instant' });
      last.current?.focus({ preventScroll: true });
      markReturn();
    });
  }
  function travel(reverse, complete) {
    flight.current?.();
    flight.current = animatePhoto({
      reverse,
      complete,
      pop: modal.current,
      card: reverse ? destination() : last.current,
      hero: picture.current,
      grid: grid.current,
      lane: view?.lane,
      zoom
    });
  }
  function close() {
    if (restore.current) return;
    restore.current = true;
    travel(true, () => {
      if (history.state?.cg) history.back();
      else leave();
    });
  }
  function step(d) {
    if (!view || pool.length < 2 || restore.current) return;
    const i = (at + d + pool.length) % pool.length;
    const next = { lane: view.lane, id: pool[i].id };
    setDirection(Math.sign(d));
    setZoom(false);
    clearCopy();
    setView(next);
    if (view.lane === 'gallery' && i >= page) setPage(pageSize * Math.ceil((i + 1) / pageSize));
    if (history.state?.cg)
      try {
        history.replaceState({ cg: next }, '');
      } catch {}
  }
  useEffect(() => {
    const back = (e) => {
      if (view && restore.current) {
        leave();
        return;
      }
      if (e.state?.cg) {
        setView(e.state.cg);
        setZoom(false);
      } else if (view) leave();
    };
    addEventListener('popstate', back);
    return () => removeEventListener('popstate', back);
  }, [view]);
  React.useLayoutEffect(() => {
    if (!item) return;
    const pop = modal.current;
    // Keep the existing auth and generation overlays above the reader.
    pop.show();
    entry.current = true;
    return () => {
      flight.current?.();
      restore.current = false;
      pop.close();
    };
  }, [!!item]);
  function meter() {
    const e = body.current;
    if (!e || !progressLine.current) return;
    const range = e.scrollHeight - e.clientHeight;
    progressLine.current.style.transform =
      'scaleX(' + (range > 0 ? Math.min(1, e.scrollTop / range) : 1) + ')';
  }
  React.useLayoutEffect(() => {
    if (!item) return;
    if (body.current) body.current.scrollTop = 0;
    meter();
    const first = entry.current;
    entry.current = false;
    if (first) travel(false, () => {});
    else if (!reduced() && picture.current?.animate) {
      const run = (el, dist, delay) =>
        el?.animate(
          [
            { opacity: 0.18, transform: 'translate3d(' + dir * dist + 'px,0,0)' },
            { opacity: 1, transform: 'none' }
          ],
          { duration: 280, delay, fill: 'backwards', easing: 'cubic-bezier(.14,.76,.16,1)' }
        );
      run(picture.current, 105, 0);
      run(modal.current?.querySelector('.captionBlock') || null, 30, 35);
      run(body.current, 24, 50);
      if (strip.current && pool.length > 9) run(strip.current, 50, 0);
    }
    window.addEventListener('resize', meter);
    return () => {
      flight.current?.();
      window.removeEventListener('resize', meter);
    };
  }, [item?.id]);
  const sequence =
    pool.length <= 9
      ? pool
      : Array.from({ length: 9 }, (_, i) => pool[(at + i - 4 + pool.length) % pool.length]);
  function pan(e) {
    const el = e.currentTarget;
    if (zoom || swipe.current === null) {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--ox', Math.max(0, Math.min(100, (100 * (e.clientX - r.left)) / r.width)) + '%');
      el.style.setProperty('--oy', Math.max(0, Math.min(100, (100 * (e.clientY - r.top)) / r.height)) + '%');
    } else if (swipe.current !== null && picture.current && !reduced() && pool.length > 1) {
      picture.current.style.transform =
        'translateX(' + Math.max(-110, Math.min(110, (e.clientX - swipe.current) * 0.56)) + 'px)';
    }
  }
  function release(e) {
    const dx = swipe.current === null ? 0 : e.clientX - swipe.current;
    swipe.current = null;
    if (picture.current) picture.current.style.transform = '';
    blockClick.current = Math.abs(dx) > 6;
    if (Math.abs(dx) > 48 && e.type !== 'pointercancel') step(dx < 0 ? 1 : -1);
  }
  useEffect(() => {
    function keys(e) {
      if (overlayOpen || intro || e.defaultPrevented) return;
      if (manual) {
        if (e.key === 'Escape') {
          e.preventDefault();
          setManual('');
        }
        return;
      }
      if (item) {
        if (e.key === 'Escape') {
          e.preventDefault();
          if (zoom) setZoom(false);
          else close();
        } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          step(e.key === 'ArrowRight' ? 1 : -1);
        }
        return;
      }
      if (
        (e.key === 'k' && (e.metaKey || e.ctrlKey)) ||
        (e.key === '/' && !(e.target instanceof HTMLInputElement))
      ) {
        e.preventDefault();
        search.current?.focus();
        search.current?.select();
      }
      if (e.key === 'Escape') {
        if (more) setMore(false);
        else if (query) {
          setQuery('');
          rewind();
        } else search.current?.blur();
      }
    }
    window.addEventListener('keydown', keys);
    return () => window.removeEventListener('keydown', keys);
  });
  const copyButton = (c, id, full = false) => (
    <button
      className={'cp ' + (copied === id ? 'ok' : '')}
      onClick={() => copy(c.prompt, id)}
      aria-label={t('复制完整提示词', 'Copy prompt') + ' #' + c.id}
    >
      {copied === id ? <Check size={16} /> : <Copy size={16} />}
      {copied === id
        ? full
          ? t('已复制 ' + c.prompt.length + ' 字符', 'Copied ' + c.prompt.length + ' chars')
          : t('已复制', 'Copied')
        : full
          ? t('复制完整提示词', 'Copy full prompt')
          : t('复制', 'Copy')}
    </button>
  );
  const favorite = (c) => (
    <button
      className="fav"
      aria-label={t('收藏', 'Save') + ' #' + c.id}
      disabled={busyId === c.id}
      aria-pressed={favoriteIds.has(c.id)}
      onClick={() => onFavorite(c)}
    >
      <Heart size={17} fill={favoriteIds.has(c.id) ? 'currentColor' : 'none'} />
    </button>
  );
  const manualUI = manual && (
    <div className="manual">
      <b>{t('自动复制受限，请按 ⌘C 或 Ctrl+C', 'Copy manually with ⌘C or Ctrl+C')}</b>
      <button onClick={() => setManual('')}>
        <X />
      </button>
      <textarea
        ref={(e) => {
          if (e) {
            e.focus();
            e.select();
          }
        }}
        readOnly
        value={manual}
      />
    </div>
  );
  const filters = [
    ...new Set([
      'All',
      ...PRIMARY_CATS,
      'Products & E-commerce',
      'Brand & Logos',
      'UI & Interfaces',
      ...siteData.categories
    ])
  ];
  return (
    <>
      {intro && !overlayOpen && (
        <div className="cg">
          <Opening
            images={casesById}
            total={cases.length}
            en={en}
            finish={finish}
            find={() => {
              finish();
              rewind();
              requestAnimationFrame(() => search.current?.focus());
            }}
            posters={() => {
              finish();
              reset();
              setCategory('Posters & Typography');
              rewind();
            }}
          />
        </div>
      )}
      <div className="wallBody" inert={intro || !!item || overlayOpen} id="gallery">
        <div className="cg galleryMast">
          <header>
            <div className="wrap toolbar">
              <button
                className="mark"
                aria-label={t('苍何图库首页', 'Canghe gallery home')}
                onClick={playOpening}
              >
                <i />
                <strong>{t('苍何', 'Canghe')}</strong>
                <span>GPT-Image 2</span>
              </button>
              <label className="finder">
                <Search size={18} />
                <input
                  ref={search}
                  aria-label={t('搜索图库', 'Search gallery')}
                  placeholder={t('搜索作品、作者或提示词', 'Search images or prompts')}
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    rewind();
                  }}
                />
                {query ? (
                  <button
                    aria-label={t('清空', 'Clear')}
                    onClick={() => {
                      setQuery('');
                      search.current?.focus();
                      rewind();
                    }}
                  >
                    <X size={17} />
                  </button>
                ) : (
                  <kbd>⌘ K</kbd>
                )}
              </label>

              <nav aria-label={t('网站导航', 'Site navigation')}>
                <a
                  className="galleryHome"
                  href="#gallery"
                  onClick={() => {
                    reset();
                    rewind();
                  }}
                >
                  {t('图库', 'Gallery')}
                </a>
                {navigation}
              </nav>
              <div className="galleryControls">
                <button
                  className="replay"
                  aria-label={t('重播花信', 'Replay opening')}
                  title={t('重播花信', 'Replay opening')}
                  onClick={playOpening}
                >
                  <Play size={15} />
                </button>
                {controls}
              </div>
            </div>
          </header>
        </div>
        <div className="cg">
          <div className="wrap">
            <div className="rail" id="works">
              <span className="wallCount">
                <i />
                {filtered.length}
              </span>
              {filters.slice(0, 7).map((c) => (
                <button
                  key={c}
                  aria-pressed={category === c}
                  onClick={() => {
                    if (c === 'All') {
                      setCategory('All');
                      setStyle('All');
                      setScene('All');
                    } else setCategory(c);
                    setMore(false);
                    rewind();
                  }}
                >
                  {label(c)}
                </button>
              ))}
              <button className="more" aria-expanded={more} onClick={() => setMore(!more)}>
                <SlidersHorizontal size={15} />
                {t('更多', 'More')}
              </button>
              <div className="layoutSwitch">
                <button aria-pressed="true" onClick={rewind} title={t('图墙顶部', 'Top')}>
                  <Grid2X2 size={14} />
                  {t('图墙', 'Grid')}
                </button>
                <button
                  disabled={!filtered.length}
                  onClick={browse}
                  title={t('从当前视野进入单图', 'Open in focus view')}
                >
                  <Scan size={15} />
                  {t('单图', 'Focus')}
                </button>
              </div>
            </div>
            {more && (
              <div className="facets">
                {[
                  [t('分类', 'Category'), filters.slice(7), category, setCategory],
                  [t('风格', 'Style'), siteData.styles, styleFilter, setStyle],
                  [t('场景', 'Scene'), siteData.scenes, scene, setScene]
                ].map(([name, opts, value, set]) => (
                  <div key={name}>
                    <b>{name}</b>
                    <div>
                      {['All', ...opts].map((x) => (
                        <button
                          key={x}
                          aria-pressed={value === x}
                          onClick={() => {
                            set(x);
                            rewind();
                          }}
                        >
                          {label(x)}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
            {filteredMode && (
              <div className="count">
                <b>
                  {filtered.length} {t('件作品', 'works')}
                </b>{' '}
                {category !== 'All' && label(category)} {styleFilter !== 'All' && label(styleFilter)}{' '}
                {scene !== 'All' && label(scene)}{' '}
                <button
                  onClick={() => {
                    reset();
                    rewind();
                  }}
                >
                  {t('清空筛选', 'Reset')} <X size={15} />
                </button>
              </div>
            )}
            {!filtered.length && (
              <div className="empty">
                <h2>{t('没有找到匹配作品', 'Nothing found')}</h2>
                <button onClick={reset}>{t('浏览全部', 'Explore all')}</button>
              </div>
            )}
            <div ref={grid} className={'collection ' + (filtered.length < 4 ? 'few' : '')}>
              {filtered.slice(0, page).map((c, i) => (
                <RevealTile
                  key={c.id}
                  id={c.id}
                  enabled={!intro && !item && !overlayOpen && filtered.length >= 4}
                >
                  <button
                    className="art"
                    aria-label={t('查看作品', 'View work') + ' #' + c.id + ' ' + c.title}
                    onClick={(e) => enter(c, 'gallery', e.currentTarget)}
                  >
                    <img loading={i < 15 ? 'eager' : 'lazy'} alt={c.imageAlt || c.title} src={c.image} />
                    <span>#{c.id}</span>
                    <Maximize2 size={19} />
                  </button>
                  <div className="cardrow">
                    <button onClick={(e) => enter(c, 'gallery', e.currentTarget)}>{c.title}</button>
                    {favorite(c)}
                  </div>
                  <div className="cue">
                    <span>{c.prompt.replace(/\s+/g, ' ').trim().slice(0, 90)}</span>
                    <button
                      className="quickGenerate"
                      onClick={() => onGenerate(c)}
                      aria-label={t('生图测试', 'Generate') + ' #' + c.id}
                    >
                      <Sparkles size={15} />
                      {t('生图', 'Try')}
                    </button>
                    {copyButton(c, 'c' + c.id)}
                  </div>
                </RevealTile>
              ))}
            </div>
            {page < filtered.length && (
              <button className="load" onClick={() => setPage(page + pageSize)}>
                {t('加载更多', 'Load more')}　{page} / {filtered.length}
                <ChevronDown size={18} />
              </button>
            )}
            {!filteredMode && hot.length > 0 && (
              <section className="popular">
                <h2>{t('热门作品', 'Popular')}</h2>
                <div>
                  {hot.map((c) => (
                    <button key={c.id} onClick={(e) => enter(c, 'hot', e.currentTarget)}>
                      <img loading="lazy" src={c.image} alt={c.imageAlt || c.title} />
                      <small>#{c.id}</small>
                    </button>
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>
        <div className="galleryExtras">{children}</div>
        <div className="cg">
          <footer>
            <a
              href="https://github.com/freestylefly/awesome-gpt-image-2/issues"
              target="_blank"
              rel="noreferrer"
            >
              {t('提交作品', 'Contribute')} ↗
            </a>
            <button onClick={rewind}>↑ {t('回到顶部', 'Top')}</button>
          </footer>
        </div>
      </div>
      <div className="cg" inert={overlayOpen}>
        {item && view ? (
          <dialog
            aria-modal="true"
            ref={modal}
            aria-label={item.title}
            onCancel={(e) => {
              e.preventDefault();
              close();
            }}
            onClick={(e) => {
              if (e.target === modal.current) close();
            }}
          >
            <div className="reader">
              <div className="darkroom">
                <img className="halo" key={'light' + item.id} src={item.image} alt="" />
                <button
                  className={'poster ' + (zoom ? 'zoom' : '')}
                  onClick={(e) => {
                    if (blockClick.current && e.detail) return;
                    flight.current?.();
                    setZoom(!zoom);
                  }}
                  onPointerDown={(e) => {
                    blockClick.current = false;
                    if (!zoom && e.button === 0) {
                      swipe.current = e.clientX;
                      e.currentTarget.setPointerCapture?.(e.pointerId);
                    }
                  }}
                  onPointerMove={pan}
                  onPointerUp={release}
                  onPointerCancel={release}
                  aria-label={t('切换缩放', 'Toggle zoom')}
                  aria-pressed={zoom}
                >
                  <img key={item.id} ref={picture} draggable={false} src={item.image} alt={item.title} />
                  {zoom ? <ZoomOut /> : <ZoomIn />}
                </button>
                <button className="backGrid" onClick={close}>
                  <Grid2X2 size={15} />
                  {t('返回图墙', 'Grid')}
                </button>
                {pool.length > 1 && !zoom && (
                  <div className="contact" aria-label={t('当前作品集', 'Current works')}>
                    <button className="turn" aria-label={t('上一张', 'Previous')} onClick={() => step(-1)}>
                      <ArrowLeft size={18} />
                    </button>
                    <div className="filmroll" ref={strip}>
                      {sequence.map((c) => (
                        <button
                          key={c.id}
                          title={c.title}
                          aria-label={c.title}
                          aria-pressed={c.id === item.id}
                          onClick={() => {
                            let d = pool.indexOf(c) - at;
                            if (pool.length > 9 && Math.abs(d) > pool.length / 2)
                              d -= Math.sign(d) * pool.length;
                            if (d) step(d);
                          }}
                        >
                          <img src={c.image} alt="" />
                        </button>
                      ))}
                    </div>
                    <button className="turn" aria-label={t('下一张', 'Next')} onClick={() => step(1)}>
                      <ArrowRight size={18} />
                    </button>
                  </div>
                )}
              </div>
              <div className="readText">
                <div className="move">
                  <small>
                    <i />
                    {view.lane === 'hot'
                      ? t('热门', 'Popular')
                      : filteredMode
                        ? t('筛选结果', 'Results')
                        : t('作品', 'Works')}
                    　<b>{String(Math.max(1, at + 1)).padStart(3, '0')}</b> /{' '}
                    {String(Math.max(pool.length, 1)).padStart(3, '0')}
                  </small>
                  {favorite(item)}
                  <button aria-label={t('关闭', 'Close')} onClick={close}>
                    <X />
                  </button>
                </div>
                <div key={'caption' + item.id} className="captionBlock" aria-live="polite">
                  <h2>
                    <small>
                      #{item.id} <em>/</em> {label(item.category)}
                    </small>
                    {item.title}
                  </h2>
                  <div className="metadata">
                    <a href={item.sourceUrl || item.githubUrl} target="_blank" rel="noreferrer">
                      {item.sourceLabel} ↗
                    </a>
                    <a target="_blank" rel="noreferrer" href={item.image}>
                      {t('查看原图', 'Original')} ↗
                    </a>
                  </div>
                </div>
                <div className="promptLabel">
                  <b>{t('提示词', 'Prompt')}</b>
                  {!en && <small>PROMPT</small>}
                  <small>
                    {item.prompt.length} {t('字符', 'chars')}
                  </small>
                  <div ref={progressLine} />
                </div>
                <pre key={item.id} ref={body} tabIndex={0} onScroll={meter}>
                  {item.prompt}
                </pre>
                <div className="bar">
                  <button className="generate" onClick={() => onGenerate(item)}>
                    <Sparkles size={17} />
                    {t('生图测试', 'Generate')}
                  </button>
                  {copyButton(item, 'modal' + item.id, true)}
                </div>
              </div>
            </div>
            {manualUI}
          </dialog>
        ) : (
          manualUI
        )}
        <span role="status" className="sr-only">
          {copied ? t('已复制', 'Copied') : ''}
        </span>
      </div>
    </>
  );
}
