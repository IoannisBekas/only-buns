/* ==========================================================================
   Only Buns — app
   Cart state, build station, checkout (WhatsApp, or phone + e-food / Wolt when no number is set), scroll scenes, cursor, audio.
   ========================================================================== */
(() => {
  'use strict';

  const CFG = window.SHOP_CONFIG;
  const CATS = window.SHOP_CATEGORIES;
  const DATA = window.SHOP_DATA;
  // stopping here leaves the phone and order links on screen (see .boot-failed in style.css)
  if (!CFG || !CATS || !DATA || !Array.isArray(DATA.menu) || !window.Art) throw new Error('Only Buns: menu data missing');
  // products.js is written by a tool: leave out anything whose id or price would break the page
  const okId = (s) => typeof s === 'string' && /^[\w-]{1,60}$/.test(s);
  const OPTS = Object.fromEntries(Object.entries(DATA.options || {}).filter(([k, g]) => okId(k) && k !== 'remove' && g && Array.isArray(g.choices)));
  const MENU = DATA.menu.filter((m) => m && !m.hidden && okId(m.id) && m.name && Number.isFinite(m.price) && m.price >= 0);
  const SHOP = DATA.shop || {};
  const HOURS = { week: {}, special: {}, ...(DATA.hours || {}) };
  const ALLERGENS = window.SHOP_ALLERGENS || {};
  const hasWA = !!CFG.whatsapp;            // no number → pickup by phone, delivery through e-food / Wolt
  const known = (v) => v !== null && v !== undefined && v !== '';
  const Art = window.Art;

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const hasGSAP = !!(window.gsap && window.ScrollTrigger);
  if (reduced) root.classList.add('reduced');
  if (!hasGSAP) root.classList.add('no-gsap');
  if (hasGSAP) gsap.registerPlugin(ScrollTrigger);

  const eur = (n) => (Math.round(n * 100) / 100).toFixed(2).replace('.', ',') + '€';
  const eurShort = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(2).replace('.', ',')) + '€';
  const pad = (n, l = 3) => String(n).padStart(l, '0');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const stripEmoji = (s) => s.replace(/\s*[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]️?/gu, '').trim();
  const upper = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();
  const initials = CFG.name.split(/\s+/).map((w) => w[0]).join('').toUpperCase();
  const icons = () => { if (window.drawIcons) window.drawIcons(); };
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage unavailable */ } },
    del(k) { try { localStorage.removeItem(k); } catch { /* storage unavailable */ } },
  };

  /* ------------------------------------------------------------------ data */
  const CARD_BG = {
    burgers: ['#FFC526', '#45D0C0', '#FF9EC4', '#6CCB4E', '#FF8A1F'],
    starters: ['#45D0C0', '#FFC526', '#FF9EC4', '#6CCB4E'],
    salads: ['#FFC526', '#45D0C0'],
    dips: ['#FF9EC4', '#45D0C0', '#FFC526', '#6CCB4E'],
    drinks: ['#FFC526', '#45D0C0', '#FF9EC4', '#6CCB4E'],
    beers: ['#45D0C0', '#FF9EC4', '#6CCB4E', '#FF8A1F'],
  };
  const RARITY = { legendary: '★ Δημοφιλές', rare: '◆ Signature', common: '● Classic' };
  const catIndex = {};
  const byId = {};
  MENU.forEach((m, i) => {
    const ci = (catIndex[m.cat] = (catIndex[m.cat] ?? -1) + 1);
    const pal = CARD_BG[m.cat] || ['#FFC526'];
    // skip option groups that were deleted or emptied in the admin panel
    const opts = (m.opts || []).filter((gid) => (gid === 'remove' ? m.remove || [] : Object.hasOwn(OPTS, gid) ? OPTS[gid].choices : []).length);
    byId[m.id] = { ...m, desc: m.desc || '', opts, no: i + 1, rarity: RARITY[m.rarity] ? m.rarity : 'common', bg: /^#[0-9a-f]{6}$/i.test(m.bg) ? m.bg : pal[ci % pal.length] };
  });
  const products = MENU.map((m) => byId[m.id]);
  const catOf = (id) => CATS.find((c) => c.id === id) || CATS[0];

  const groupOf = (p, gid) => gid === 'remove'
    ? { type: 'remove', title: 'Χωρίς', label: 'Τι να μη βάλουμε', choices: (p.remove || []).map((r) => ({ id: r, label: r })) }
    : OPTS[gid];
  const isVisible = (g, sel) => !g.showIf || g.showIf(sel);

  function defaults(p) {
    const sel = {};
    (p.opts || []).forEach((gid) => {
      const g = groupOf(p, gid);
      if (!g) return;
      sel[gid] = (g.type === 'multi' || g.type === 'remove') ? [] : (g.default ?? g.choices[0].id);
    });
    return sel;
  }
  function cleanSel(p, sel) {
    const out = {};
    (p.opts || []).forEach((gid) => {
      const g = groupOf(p, gid);
      if (g && isVisible(g, sel) && sel[gid] !== undefined) out[gid] = Array.isArray(sel[gid]) ? [...sel[gid]].sort() : sel[gid];
    });
    return out;
  }
  function unitPrice(id, sel) {
    const p = byId[id];
    let total = p.price;
    (p.opts || []).forEach((gid) => {
      const g = groupOf(p, gid);
      if (!g || g.type === 'remove' || !isVisible(g, sel)) return;
      const v = sel[gid];
      const ids = Array.isArray(v) ? v : [v];
      ids.forEach((cid) => { const c = g.choices.find((x) => x.id === cid); if (c && c.price) total += c.price; });
    });
    return Math.round(total * 100) / 100;
  }
  const choiceLabel = (g, cid) => stripEmoji((g.choices.find((c) => c.id === cid) || { label: cid }).label);
  // Human-readable summary of a configured item, used in the cart and in the WhatsApp message.
  function describe(id, sel) {
    const p = byId[id];
    const out = [];
    (p.opts || []).forEach((gid) => {
      const g = groupOf(p, gid);
      if (!g || !isVisible(g, sel)) return;
      const v = sel[gid];
      if (Array.isArray(v)) {
        if (!v.length) return;
        const labels = v.map((cid) => choiceLabel(g, cid));
        if (g.type === 'remove') out.push('Χωρίς ' + labels.join(', '));
        else if (g.fmt === 'list') out.push(`${g.label}: ${labels.join(', ')}`);
        else out.push(labels.map((l) => '+ ' + l).join(', '));
      } else {
        const c = g.choices.find((x) => x.id === v);
        if (!c || c.silent) return;
        const label = stripEmoji(c.long || c.label);
        if (g.fmt === 'labeled') out.push(`${g.label}: ${label}`);
        else if (g.fmt === 'prefix') out.push(`${g.label} ${label.toLowerCase()}`);
        else out.push(label);
      }
    });
    return out;
  }
  const lineKey = (id, sel, notes) => `${id}|${JSON.stringify(sel)}|${notes || ''}`;
  // A saved tray may hold products, extras or prices that have since changed: keep what still exists and say what didn't survive.
  const TRAY_DAYS = 7;
  function loadTray() {
    const saved = store.get('ob-cart', []);
    const old = Array.isArray(saved) ? saved : Date.now() - saved?.t < TRAY_DAYS * 864e5 ? saved.lines : [];
    const lines = [], news = [];
    (Array.isArray(old) ? old : []).forEach((l) => {
      if (!l || !(l.qty > 0)) return;
      const p = byId[l.id];
      if (!p || p.soldOut) { news.push(`${l.name || p?.name || 'Ένα προϊόν'}: ${p ? 'εξαντλήθηκε' : 'δεν υπάρχει πια στο μενού'}, οπότε βγήκε από τη λίστα.`); return; }
      const sel = defaults(p);
      let lost = false;
      p.opts.forEach((gid) => {
        const ids = groupOf(p, gid).choices.map((c) => c.id), v = l.sel?.[gid];
        if (Array.isArray(sel[gid])) { sel[gid] = Array.isArray(v) ? v.filter((x) => ids.includes(x)) : []; lost = lost || (Array.isArray(v) && v.length > sel[gid].length); }
        else if (ids.includes(v)) sel[gid] = v;
      });
      Object.keys(l.sel || {}).forEach((gid) => { if (!p.opts.includes(gid) && l.sel[gid]?.length) lost = true; });
      const clean = cleanSel(p, sel), notes = typeof l.notes === 'string' ? l.notes.slice(0, 200) : '';
      const key = lineKey(l.id, clean, notes), twin = lines.find((x) => x.key === key), qty = Math.min(99, Math.floor(l.qty) || 1);
      if (lost) news.push(`${p.name}: κάποια από τις επιλογές σου δεν υπάρχει πια. Έλεγξέ το.`);
      else if (Number.isFinite(l.unit) && l.unit !== unitPrice(l.id, clean)) news.push(`${p.name}: η τιμή άλλαξε από ${eur(l.unit)} σε ${eur(unitPrice(l.id, clean))}.`);
      if (twin) twin.qty = Math.min(99, twin.qty + qty);
      else lines.push({ key, id: l.id, sel: clean, notes, qty });
    });
    return { lines, news };
  }

  /* ------------------------------------------------------------------ sound */
  const Sound = (() => {
    let ctx = null, master = null, on = false, ambient = null;
    function ensure() {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!ctx) {
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = 0.55;
        master.connect(ctx.destination);
      }
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    }
    function tone(freq, dur = 0.08, type = 'square', vol = 0.1, when = 0, slideTo = 0) {
      const c = ensure(); if (!c) return;
      const t = c.currentTime + when;
      const o = c.createOscillator(), g = c.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(master);
      o.start(t); o.stop(t + dur + 0.03);
    }
    function whoosh(dur, from, to, vol) {
      const c = ensure(); if (!c) return;
      const len = Math.floor(c.sampleRate * dur);
      const buf = c.createBuffer(1, len, c.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / len);
      const src = c.createBufferSource(); src.buffer = buf;
      const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.4;
      const t = c.currentTime;
      f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + dur);
      const g = c.createGain(); g.gain.value = vol;
      src.connect(f).connect(g).connect(master); src.start();
    }
    // "Order up!" counter bell: a bright partial over a soft fundamental
    const bell = (f, when = 0, vol = 0.09) => { tone(f, 0.9, 'sine', vol, when); tone(f * 2.76, 0.35, 'sine', vol * 0.35, when); };
    const fx = {
      click: () => tone(760, 0.07, 'square', 0.05, 0, 1400),
      tick: () => tone(2400, 0.025, 'square', 0.04),
      orbit: () => { tone(420, 0.25, 'sine', 0.08, 0, 880); tone(1320, 0.12, 'triangle', 0.04, 0.12); },
      add: () => { bell(1568); bell(2093, 0.12, 0.06); },
      open: () => whoosh(0.4, 280, 2800, 0.16),
      close: () => whoosh(0.3, 2400, 260, 0.12),
      error: () => tone(200, 0.2, 'sawtooth', 0.05, 0, 120),
      success: () => [1046.5, 1318.5, 1568, 2093].forEach((f, i) => bell(f, i * 0.09, 0.07)),
    };
    function play(name) { if (on && fx[name]) { try { fx[name](); } catch { /* audio blocked */ } } }
    function startAmbient() {
      const c = ensure(); if (!c || ambient) return;
      const t0 = c.currentTime;
      const out = c.createGain();
      out.gain.setValueAtTime(0.0001, t0);
      out.gain.exponentialRampToValueAtTime(0.24, t0 + 2.5);
      // flat-top sizzle: looping white noise, high-passed, slowly breathing
      const len = c.sampleRate * 2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      const nz = c.createBufferSource(); nz.buffer = buf; nz.loop = true;
      const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2600;
      const pk = c.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = 6200; pk.gain.value = 6;
      const ng = c.createGain(); ng.gain.value = 0.14;
      const lfo = c.createOscillator(), lfoG = c.createGain();
      lfo.frequency.value = 0.3; lfoG.gain.value = 0.05; lfo.connect(lfoG).connect(ng.gain); lfo.start();
      nz.connect(hp).connect(pk).connect(ng).connect(out); nz.start();
      // warm jukebox hum underneath
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520; lp.Q.value = 3;
      const oscs = [98, 146.83, 196, 246.94].map((f, i) => {
        const o = c.createOscillator(); o.type = i % 2 ? 'sawtooth' : 'triangle';
        o.frequency.value = f; o.detune.value = (i - 1.5) * 7;
        const g = c.createGain(); g.gain.value = i % 2 ? 0.025 : 0.06;
        o.connect(g).connect(lp); o.start(); return o;
      });
      lp.connect(out); out.connect(master);
      // grease pops
      const pop = () => {
        const t = c.currentTime + Math.random() * 0.3;
        const n = Math.floor(c.sampleRate * 0.02), b = c.createBuffer(1, n, c.sampleRate), bd = b.getChannelData(0);
        for (let i = 0; i < n; i++) bd[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
        const s = c.createBufferSource(); s.buffer = b;
        const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1500 + Math.random() * 3500; f.Q.value = 2;
        const g = c.createGain(); g.gain.value = 0.05 + Math.random() * 0.12;
        s.connect(f).connect(g).connect(out); s.start(t);
      };
      const popT = setInterval(() => { if (Math.random() < 0.7) pop(); }, 380);
      ambient = {
        stop() {
          const t = c.currentTime;
          out.gain.cancelScheduledValues(t);
          out.gain.setValueAtTime(Math.max(out.gain.value, 0.0001), t);
          out.gain.exponentialRampToValueAtTime(0.0001, t + 0.8);
          clearInterval(popT);
          setTimeout(() => { [...oscs, lfo, nz].forEach((o) => { try { o.stop(); } catch { /* already stopped */ } }); out.disconnect(); }, 900);
        },
      };
    }
    function set(v) {
      on = v;
      if (on) { startAmbient(); play('success'); }
      else if (ambient) { ambient.stop(); ambient = null; }
    }
    return { play, set, get on() { return on; } };
  })();

  /* ------------------------------------------------------------------ cart */
  const Cart = {
    ...loadTray(),
    mode: store.get('ob-mode', 'delivery') === 'takeaway' ? 'takeaway' : 'delivery',
    save() {
      store.set('ob-cart', { t: Date.now(), lines: this.lines.map((l) => ({ ...l, name: byId[l.id].name, unit: unitPrice(l.id, l.sel) })) });
      store.set('ob-mode', this.mode);
      renderBadges();
      if (Drawer.isOpen()) Drawer.render();
    },
    // another tab of the site changed the tray
    reload() {
      Object.assign(this, loadTray());
      this.mode = store.get('ob-mode', 'delivery') === 'takeaway' ? 'takeaway' : 'delivery';
      renderBadges();
      if (Drawer.isOpen()) Drawer.render();
    },
    count() { return this.lines.reduce((s, l) => s + l.qty, 0); },
    subtotal() { return Math.round(this.lines.reduce((s, l) => s + unitPrice(l.id, l.sel) * l.qty, 0) * 100) / 100; },
    fee() {
      if (this.mode !== 'delivery' || !this.lines.length) return 0;
      if (!known(CFG.deliveryFee)) return 0;
      return known(CFG.freeDeliveryOver) && this.subtotal() >= CFG.freeDeliveryOver ? 0 : CFG.deliveryFee;
    },
    total() { return this.subtotal() + this.fee(); },
    add(id, sel, notes, qty) {
      const key = lineKey(id, sel, notes);
      const ex = this.lines.find((l) => l.key === key);
      if (ex) ex.qty = Math.min(99, ex.qty + qty);
      else this.lines.push({ key, id, sel, notes, qty });
      this.save();
    },
    replace(oldKey, id, sel, notes, qty) {
      const key = lineKey(id, sel, notes);
      const idx = this.lines.findIndex((l) => l.key === oldKey);
      const twin = this.lines.find((l) => l.key === key && l.key !== oldKey);
      if (twin) { twin.qty = Math.min(99, twin.qty + qty); if (idx > -1) this.lines.splice(idx, 1); }
      else if (idx > -1) this.lines[idx] = { key, id, sel, notes, qty };
      else this.lines.push({ key, id, sel, notes, qty });
      this.save();
    },
    setQty(key, q) {
      const l = this.lines.find((x) => x.key === key);
      if (!l) return;
      l.qty = clamp(q, 0, 99);
      if (!l.qty) this.lines = this.lines.filter((x) => x !== l);
      this.save();
    },
    clear() { this.lines = []; this.news = []; this.save(); },
  };
  window.addEventListener('storage', (e) => { if (e.key === 'ob-cart' || e.key === 'ob-mode' || e.key === null) Cart.reload(); });

  function renderBadges(bump = false) {
    const n = Cart.count();
    $$('[data-cart-count]').forEach((el) => {
      el.textContent = n;
      el.dataset.n = n;
      if (bump) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
    });
    $$('[data-cart-total]').forEach((el) => { el.textContent = eur(Cart.subtotal()); });
    $$('[data-cart-label]').forEach((el) => { el.setAttribute('aria-label', `${el.dataset.cartLabel}: ${n ? `${plural(n, 'προϊόν', 'προϊόντα')}, ${eur(Cart.subtotal())}` : `άδεια, ${eur(0)}`}`); });
  }

  /* ------------------------------------------------------------------ overlays */
  const overlayStack = [];
  let lenis = null;
  const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

  function lockScroll(lock) {
    if (lock) {
      const sw = window.innerWidth - root.clientWidth;
      document.body.style.paddingRight = sw > 0 ? sw + 'px' : '';
      document.body.classList.add('is-locked');
      lenis && lenis.stop();
    } else {
      document.body.classList.remove('is-locked');
      document.body.style.paddingRight = '';
      lenis && lenis.start();
    }
  }
  // While something is open there is one extra history entry, so the phone's Back button closes it instead of leaving the site.
  let guard = false, skipPop = false;
  function syncHistory() {
    try {
      if (overlayStack.length && !guard) {
        history.scrollRestoration = 'manual';
        history.pushState({ ob: 1 }, '');
        guard = true;
      } else if (!overlayStack.length && guard) {
        guard = false; skipPop = true;
        history.back();
      }
    } catch { /* history unavailable */ }
  }
  window.addEventListener('popstate', () => {
    if (skipPop) skipPop = false;
    else if (guard) { guard = false; closeOverlay(overlayStack[overlayStack.length - 1].el); }
    if (overlayStack.length) syncHistory();
    else history.scrollRestoration = 'auto';
  });

  function openOverlay(el) {
    if (overlayStack.some((o) => o.el === el)) return;
    overlayStack.push({ el, back: document.activeElement });
    el.classList.add('is-open');
    el.setAttribute('aria-hidden', 'false');
    if (overlayStack.length === 1) lockScroll(true);
    syncHistory();
    $('#nav').classList.remove('is-hidden');
    Sound.play('open');
    const dlg = el.querySelector('[role="dialog"]');
    setTimeout(() => dlg && dlg.focus({ preventScroll: true }), 60);
  }
  function closeOverlay(el) {
    const i = overlayStack.findIndex((o) => o.el === el);
    if (i < 0) return;
    const [{ back }] = overlayStack.splice(i, 1);
    el.classList.remove('is-open');
    el.setAttribute('aria-hidden', 'true');
    if (!overlayStack.length) { lockScroll(false); syncHistory(); }
    Sound.play('close');
    if (back && document.contains(back)) back.focus({ preventScroll: true });
    else if (overlayStack.length) { const d = overlayStack[overlayStack.length - 1].el.querySelector('[role="dialog"]'); if (d) d.focus({ preventScroll: true }); }
  }
  document.addEventListener('keydown', (e) => {
    const top = overlayStack[overlayStack.length - 1];
    if (!top) return;
    if (e.key === 'Escape') { e.preventDefault(); closeOverlay(top.el); return; }
    if (e.key === 'Tab') {
      const f = $$(FOCUSABLE, top.el).filter((x) => x.getClientRects().length && !x.closest('[hidden]'));
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || !top.el.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* ------------------------------------------------------------------ toasts & fly */
  function toast(msg, icon = 'flame') {
    const box = $('#toasts');
    const t = document.createElement('div');
    t.className = 'toast';
    t.innerHTML = `<i><i data-lucide="${icon}"></i></i><span>${msg}</span>`;
    box.appendChild(t);
    icons();
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 400); }, 2600);
    while (box.children.length > 3) box.firstElementChild.remove();
  }
  function cartTarget() {
    const cands = [$('.dock .fab'), $('.nav .cart-btn')];
    return cands.find((el) => el && el.getClientRects().length && getComputedStyle(el).display !== 'none') || $('.nav');
  }
  function flyToCart(fromEl, art) {
    $('#nav').classList.remove('is-hidden');
    document.body.classList.remove('nav-hidden');
    const target = cartTarget();
    if (reduced || !fromEl || !target || !fromEl.animate) { renderBadges(true); return; }
    const r1 = fromEl.getBoundingClientRect(), r2 = target.getBoundingClientRect();
    const fly = document.createElement('div');
    fly.className = 'fly';
    fly.innerHTML = Art.render(art);
    const x0 = r1.left + r1.width / 2 - 45, y0 = r1.top + r1.height / 2 - 45;
    fly.style.left = x0 + 'px'; fly.style.top = y0 + 'px';
    document.body.appendChild(fly);
    const dx = r2.left + r2.width / 2 - 45 - x0, dy = r2.top + r2.height / 2 - 45 - y0;
    const lift = Math.min(220, Math.abs(dy) * 0.5 + 80);
    const anim = fly.animate([
      { transform: 'translate(0,0) scale(1) rotate(0deg)', opacity: 1 },
      { transform: `translate(${dx * 0.45}px, ${Math.min(0, dy) * 0.45 - lift}px) scale(1.1) rotate(-18deg)`, opacity: 1, offset: 0.5 },
      { transform: `translate(${dx}px, ${dy}px) scale(.18) rotate(24deg)`, opacity: 0.4 },
    ], { duration: 900, easing: 'cubic-bezier(.45,0,.25,1)' });
    anim.onfinish = () => { fly.remove(); renderBadges(true); };
  }

  /* ------------------------------------------------------------------ menu / catalog */
  const Catalog = { cat: 'all', q: '' };

  function cardHTML(p) {
    const cat = catOf(p.cat);
    const rarity = p.rarity;
    const hasOpts = p.opts.length > 0;
    const say = `${esc(p.name)}, ${eur(p.price)}`, note = p.soldOut ? 'Εξαντλήθηκε' : p.badge;
    return `<article class="card card--${rarity} ${p.soldOut ? 'is-soldout' : ''}" data-id="${p.id}" data-cat="${esc(p.cat)}" style="--c:${p.bg};--bd:-${(p.no * 1.37) % 5}s">
      <div class="card-top"><span>No.${pad(p.no)}</span><span class="cat">${cat.emoji} ${esc(cat.label)}</span><span class="rarity rarity--${rarity}">${RARITY[rarity]}</span></div>
      <button class="card-art" type="button" data-customize="${p.id}" aria-label="${hasOpts && !p.soldOut ? 'Προσαρμογή' : 'Λεπτομέρειες'}: ${esc(p.name)}, ${note ? `${esc(note)}, ` : ''}${eur(p.price)}" data-cursor="TUNE">
        ${Art.render(p.art)}
        ${p.soldOut ? '<span class="card-badge card-badge--out">Εξαντλήθηκε</span>' : p.badge ? `<span class="card-badge">${esc(p.badge)}</span>` : ''}
        <span class="price-tag ${p.price >= 100 ? 'is-long' : ''}"><span>${eur(p.price)}</span></span>
      </button>
      <div class="card-body">
        <h3 class="card-name">${esc(p.name)}</h3>
        <p class="card-desc">${esc(p.desc)}</p>
        <ul class="tags">${(p.tags || []).map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
        <div class="card-actions">
          ${p.soldOut ? '<p class="soldout-note">Προσωρινά δεν υπάρχει</p>'
          : hasOpts ? `<button class="btn btn--ketchup" type="button" data-customize="${p.id}" aria-label="Προσαρμογή: ${say}" data-cursor="TUNE"><i data-lucide="sliders-horizontal"></i><span>Προσαρμογή</span></button>
          <button class="btn-icon" type="button" data-quick="${p.id}" aria-label="Προσθήκη στη λίστα: ${say}" title="Προσθήκη στη λίστα" data-cursor="+1"><i data-lucide="plus"></i></button>`
          : `<button class="btn btn--ketchup" type="button" data-quick="${p.id}" aria-label="Προσθήκη στη λίστα: ${say}" data-cursor="+1"><i data-lucide="plus"></i><span>Προσθήκη</span></button>`}
        </div>
      </div>
      <span class="card-glare" aria-hidden="true"></span>
    </article>`;
  }

  function renderFilters() {
    const counts = products.reduce((m, p) => ((m[p.cat] = (m[p.cat] || 0) + 1), m), {});
    const pills = [{ id: 'all', emoji: '✦', label: 'Όλα', color: '#FFC526', n: products.length }]
      .concat([{ id: 'legendary', emoji: '★', label: 'Δημοφιλή', color: '#FF9EC4', n: products.filter((p) => p.rarity === 'legendary').length }])
      .concat(CATS.map((c) => ({ ...c, n: counts[c.id] || 0 })))
      .filter((c) => c.n);
    $('#filters').innerHTML = pills.map((c) =>
      `<button type="button" class="filter" style="--c:${c.color}" data-filter="${c.id}" aria-pressed="${c.id === Catalog.cat}"><span class="emoji" aria-hidden="true">${c.emoji}</span>${esc(c.label)}<span class="count">${c.n}</span></button>`
    ).join('');
  }

  function renderGrid() {
    $('#grid').innerHTML = products.map(cardHTML).join('') + `<div class="empty-state" hidden><b>Δεν βρέθηκε τίποτα</b><p>Δοκίμασε «μπέικον», «πατάτες» ή «κοτόπουλο».</p><button type="button" class="btn btn--sm" data-reset-search>Δείξε όλο το μενού</button></div>`;
    $$('[data-menu-count]').forEach((el) => { el.textContent = plural(products.length, 'επιλογή', 'επιλογές'); });
    icons();
  }

  // Search key: Greek, English and Greeklish spellings of a word come out the same ("πατάτες" = "patates", "κόλα" = "cola").
  const LATIN = { α: 'a', β: 'v', γ: 'g', δ: 'd', ε: 'e', ζ: 'z', η: 'i', θ: 'th', ι: 'i', κ: 'k', λ: 'l', μ: 'm', ν: 'n', ξ: 'ks', ο: 'o', π: 'p', ρ: 'r', σ: 's', ς: 's', τ: 't', υ: 'i', φ: 'f', χ: 'h', ψ: 'ps', ω: 'o' };
  const searchKey = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/ου/g, 'u').replace(/αι/g, 'e').replace(/[εο]ι/g, 'i').replace(/μπ/g, 'b').replace(/ντ/g, 'd').replace(/γ[κγ]/g, 'g')
    .replace(/[α-ως]/g, (c) => LATIN[c] || c)
    .replace(/ou/g, 'u').replace(/ei/g, 'i').replace(/mp/g, 'b').replace(/nt/g, 'd').replace(/ch/g, 'h').replace(/ph/g, 'f').replace(/x/g, 'ks').replace(/y/g, 'i').replace(/w/g, 'o').replace(/c/g, 'k')
    .replace(/[^a-z0-9]+/g, ' ').replace(/([b-df-hj-np-tv-z])\1+/g, '$1').trim();
  // words people type → words our menu uses
  const SYNONYMS = [
    ['μπέικον bacon', 'μπέικον bacon'], ['κοτόπουλο chicken kotopoulo', 'κοτόπουλο chicken'], ['μοσχάρι μοσχαρίσιο beef βοδινό mosxari', 'μοσχάρι beef μπιφτέκι'],
    ['πατάτες fries τηγανητές chips', 'πατάτες fries'], ['γλυκοπατάτα sweet', 'γλυκοπατάτα'], ['σάλτσα σάλτσες sauce σως σος dip ντιπ', 'σάλτσες sauce'],
    ['cheddar τσένταρ', 'cheddar'], ['τυρί cheese', 'τυρί cheddar παρμεζάνα μοτσαρέλα κατσικίσιο'], ['μοτσαρέλα mozzarella', 'μοτσαρέλα'],
    ['καυτερό πικάντικο spicy hot τσίλι chili', 'spicy τσίλι jalapeno'], ['παιδικό παιδί kids παιδιά', 'παιδικό'], ['burger μπέργκερ χάμπουργκερ hamburger', 'μπέργκερ burger'], ['μπιφτέκι patty', 'μπιφτέκι'],
    ['αναψυκτικό σόδα soda soft drink', 'αναψυκτικά'], ['μπύρα μπίρα beer', 'beer μπύρα'], ['κρεμμύδι onion', 'κρεμμύδι onion'], ['μανιτάρι mushroom', 'μανιτάρια'],
    ['τρούφα truffle', 'τρούφα'], ['ντομάτα tomato tomata', 'ντομάτα'], ['μουστάρδα mustard', 'μουστάρδα mustard'], ['κέτσαπ ketchup', 'κέτσαπ ketchup'], ['μαγιονέζα mayo', 'μαγιονέζα mayo'],
    ['σαλάτα salad', 'σαλάτες'], ['νερό water', 'νερό'], ['χυμός juice', 'χυμό'], ['πορτοκάλι orange', 'πορτοκάλι orange'], ['λεμόνι lemon', 'λεμόνι lemon'],
  ].map(([from, to]) => [searchKey(from).split(' '), searchKey(to).split(' ')]);
  products.forEach((p) => { p.hay = ' ' + searchKey([p.name, p.desc, ...(p.tags || []), catOf(p.cat).label, catOf(p.cat).id, catOf(p.cat).gr].join(' ')) + ' '; });
  // every typed word has to be in the product, as typed, as a synonym, or (loose) without its ending
  function matcher(q, loose) {
    const words = searchKey(q).split(' ').filter(Boolean).map((w) => {
      const also = w.length < 3 ? [] : SYNONYMS.filter(([from]) => from.some((f) => f.startsWith(w) || (f.length > 3 && w.startsWith(f)))).flatMap(([, to]) => to);
      return [w, ...also.map((a) => ' ' + a + (a.length < 4 ? ' ' : '')), ...(loose && w.length > 4 ? [' ' + w.slice(0, w.length > 6 ? -2 : -1)] : [])];
    });
    return (p) => words.every((alts) => alts.some((a) => p.hay.includes(a)));
  }

  function applyFilter(animate = true) {
    const inCat = products.filter((p) => Catalog.cat === 'all' || (Catalog.cat === 'legendary' ? p.rarity === 'legendary' : p.cat === Catalog.cat));
    let found = inCat.filter(matcher(Catalog.q, false));
    if (!found.length) found = inCat.filter(matcher(Catalog.q, true));
    const ids = new Set(found.map((p) => p.id));
    const shown = [];
    $$('#grid .card').forEach((card) => {
      const ok = ids.has(card.dataset.id);
      card.classList.toggle('is-hidden', !ok);
      if (ok) shown.push(card);
    });
    $('#grid .empty-state').hidden = shown.length > 0;
    $('#gridStatus').textContent = plural(shown.length, 'προϊόν', 'προϊόντα');
    $$('#filters .filter').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === Catalog.cat)));
    if (animate && hasGSAP && !reduced) {
      gsap.fromTo(shown.slice(0, 12), { y: 30, opacity: 0, scale: 0.94 }, { y: 0, opacity: 1, scale: 1, duration: 0.6, stagger: 0.04, ease: 'back.out(1.6)', clearProps: 'transform,opacity' });
    }
    if (hasGSAP) ScrollTrigger.refresh();
  }

  $('#filters').addEventListener('click', (e) => {
    const b = e.target.closest('[data-filter]');
    if (!b) return;
    Catalog.cat = b.dataset.filter;
    Sound.play('click');
    applyFilter();
    b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: reduced ? 'auto' : 'smooth' });
    const grid = $('#grid');
    const top = grid.getBoundingClientRect().top;
    if (top < 0) scrollToEl(grid, -170);
  });
  let searchT;
  $('#search').addEventListener('input', (e) => {
    clearTimeout(searchT);
    searchT = setTimeout(() => { Catalog.q = e.target.value; applyFilter(false); }, 120);
  });

  $('#grid').addEventListener('click', (e) => {
    if (!e.target.closest('[data-reset-search]')) return;
    Catalog.q = $('#search').value = '';
    Catalog.cat = 'all';
    applyFilter(false);
    $('#search').focus();
  });

  /* card tilt + glare */
  if (finePointer && !reduced) {
    const grid = $('#grid');
    grid.addEventListener('pointermove', (e) => {
      const card = e.target.closest('.card');
      if (!card) return;
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      card.classList.add('is-tilting');
      card.style.setProperty('--ry', ((px - 0.5) * 12).toFixed(2) + 'deg');
      card.style.setProperty('--rx', (-(py - 0.5) * 10).toFixed(2) + 'deg');
      card.style.setProperty('--gx', (px * 100).toFixed(1) + '%');
      card.style.setProperty('--gy', (py * 100).toFixed(1) + '%');
    });
    grid.addEventListener('pointerout', (e) => {
      const card = e.target.closest('.card');
      if (!card || card.contains(e.relatedTarget)) return;
      card.classList.remove('is-tilting');
      card.style.setProperty('--rx', '0deg');
      card.style.setProperty('--ry', '0deg');
    });
  }

  /* ------------------------------------------------------------------ grill station (modal) */
  const modalRoot = $('#engineModal');
  const mForm = $('#mForm');
  const Engine = { p: null, sel: {}, qty: 1, notes: '', editKey: null };

  function dialFace(angles) {
    const pt = (a, r) => [50 + r * Math.sin(a * Math.PI / 180), 50 - r * Math.cos(a * Math.PI / 180)].map((v) => v.toFixed(2));
    const arc = (a1, a2, color) => {
      const [x1, y1] = pt(a1, 40), [x2, y2] = pt(a2, 40);
      return `<path d="M${x1} ${y1} A40 40 0 0 1 ${x2} ${y2}" fill="none" stroke="#140C08" stroke-width="7.5" stroke-linecap="round"/>
        <path d="M${x1} ${y1} A40 40 0 0 1 ${x2} ${y2}" fill="none" stroke="${color}" stroke-width="4" stroke-linecap="round"/>`;
    };
    let s = `<svg class="dial-face" viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="48" fill="#FFF4E0" stroke="#140C08" stroke-width="2.5"/>
      ${arc(-82, -30, '#6CCB4E')}${arc(-26, 26, '#FFC526')}${arc(30, 82, '#E63326')}`;
    for (let a = -80; a <= 80; a += 10) {
      const [ax, ay] = pt(a, 44.5), [bx, by] = pt(a, 47);
      s += `<line x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}" stroke="#140C08" stroke-width="1.3"/>`;
    }
    angles.forEach((a) => {
      const [cx, cy] = pt(a, 40);
      s += `<circle cx="${cx}" cy="${cy}" r="2.6" fill="#FFF4E0" stroke="#140C08" stroke-width="1.2"/>`;
    });
    return s + '</svg>';
  }

  function groupHTML(p, gid, g, n) {
    const sel = Engine.sel[gid];
    const price = (c) => (c.price ? `<small>+${eur(c.price)}</small>` : '');
    let body = '';
    if (g.type === 'dial') {
      const idx = Math.max(0, g.choices.findIndex((c) => c.id === sel));
      const angles = g.choices.map((_, i) => -70 + i * (140 / (g.choices.length - 1)));
      body = `<div class="dial-wrap">
        <div class="dial" role="slider" tabindex="0" aria-label="${esc(g.label)}" aria-valuemin="0" aria-valuemax="${g.choices.length - 1}" aria-valuenow="${idx}" aria-valuetext="${esc(g.choices[idx].label)}" data-dial="${gid}" data-angles="${angles.join(',')}" data-cursor="TWIST">
          ${dialFace(angles)}<div class="dial-knob" style="--rot:${angles[idx]}deg"><i></i></div>
        </div>
        <div>
          <div class="lcd" aria-hidden="true"><span>${esc(g.lcd || 'LEVEL')}</span><span data-lcd>${pad(idx, 2)}/${pad(g.choices.length - 1, 2)}</span></div>
          <div class="dial-opts" role="radiogroup" aria-label="${esc(g.label)}">
            ${g.choices.map((c, i) => `<button type="button" class="dial-opt" role="radio" aria-checked="${i === idx}" data-dial-opt="${gid}" data-i="${i}"><span class="led"></span>${esc(c.label)}</button>`).join('')}
          </div>
        </div>
      </div>`;
    } else if (g.type === 'orbit') {
      const idx = Math.max(0, g.choices.findIndex((c) => c.id === sel));
      const step = 360 / g.choices.length;
      body = `<div class="orbit-wrap">
        <div class="orbit" data-orbit="${gid}" style="--sel:${idx * step}deg">
          <div class="orbit-ring"></div>
          <div class="orbit-sat"></div>
          <div class="orbit-core"><div><i data-lucide="${esc(g.icon || 'circle')}"></i><span data-orbit-label>${esc(g.choices[idx].label)}</span></div></div>
          ${g.choices.map((c, i) => `<div class="moon" style="--a:${i * step}deg"><label data-cursor="${esc(c.label)}">
            <input type="radio" name="${gid}" value="${esc(c.id)}" ${i === idx ? 'checked' : ''}>
            <span class="moon-body ${c.id === 'none' ? 'is-none' : ''}" style="--mc:${esc(c.color)}"></span>
            <span class="moon-name">${esc(c.label)}${c.price ? `<br>+${eur(c.price)}` : ''}</span>
          </label></div>`).join('')}
        </div>
        <ul class="moon-list">${g.choices.map((c) => `<li><button type="button" data-moon="${gid}" data-v="${esc(c.id)}" aria-pressed="${c.id === sel}">${esc(c.label)}${price(c)}</button></li>`).join('')}</ul>
      </div>`;
    } else if (g.type === 'toggle') {
      const idx = Math.max(0, g.choices.findIndex((c) => c.id === sel));
      body = `<div class="seg" data-seg="${gid}" style="--n:${g.choices.length};--i:${idx}"><span class="seg-thumb"></span>
        ${g.choices.map((c) => `<label><input type="radio" name="${gid}" value="${esc(c.id)}" ${c.id === sel ? 'checked' : ''}>${esc(c.label)}${price(c)}</label>`).join('')}
      </div>`;
    } else {
      const multi = g.type === 'multi' || g.type === 'remove';
      const arr = Array.isArray(sel) ? sel : [];
      body = `<div class="chips">${g.choices.map((c) => {
        const checked = multi ? arr.includes(c.id) : c.id === sel;
        return `<label class="chip ${g.type === 'remove' ? 'chip--remove' : ''}"><input type="${multi ? 'checkbox' : 'radio'}" name="${gid}" value="${esc(c.id)}" ${checked ? 'checked' : ''}><span>${esc(c.label)}${price(c)}</span></label>`;
      }).join('')}</div>`;
    }
    const hint = g.type === 'multi' ? '<span class="opt-hint">πολλαπλή επιλογή</span>' : g.type === 'remove' ? '<span class="opt-hint">πάτα για αφαίρεση</span>' : '';
    return `<fieldset class="opt-group" data-group="${gid}" ${isVisible(g, Engine.sel) ? '' : 'hidden'}>
      <legend class="opt-head"><span class="opt-num">${pad(n, 2)}</span><span class="opt-title">${esc(g.title)}</span><span class="opt-sub">${esc(g.label)}</span>${hint}</legend>
      ${body}
    </fieldset>`;
  }

  // allergens: list = confirmed by the shop (may be empty), missing = not known
  function allergyText(p) {
    const ask = `ρώτησέ μας στο <a href="tel:${CFG.phoneTel}">${CFG.phoneDisplay}</a> πριν παραγγείλεις.`;
    if (!Array.isArray(p.allergens)) return `<b>Αλλεργία ή δυσανεξία;</b> Μην τη γράψεις μόνο εδώ, ${ask}`;
    const list = p.allergens.map((a) => ALLERGENS[a]).filter(Boolean).join(', ');
    return `<b>Αλλεργιογόνα:</b> ${list ? esc(list) + '.' : 'κανένα από τα 14 της λίστας.'} ${p.opts.some((g) => g !== 'remove') ? 'Τα extra μπορεί να προσθέτουν κι άλλα. ' : ''}Για αλλεργία, ${ask}`;
  }

  function renderEngineForm() {
    const p = Engine.p;
    let n = 0;
    let h = '';
    (p.opts || []).forEach((gid) => {
      const g = groupOf(p, gid);
      if (!g || !g.choices.length) return;
      h += groupHTML(p, gid, g, ++n);
    });
    h += `<div class="opt-group notes">
      <div class="opt-head"><span class="opt-num">${pad(n + 1, 2)}</span><span class="opt-title">Σημείωση</span></div>
      <label class="sr-only" for="mNotes">Σημείωση για την παραγγελία</label>
      <textarea id="mNotes" maxlength="200" aria-describedby="mNotesHint" placeholder="π.χ. κόψ' το στα δύο, σάλτσα στο πλάι…">${esc(Engine.notes)}</textarea>
      <p class="notes-hint" id="mNotesHint">${hasWA ? 'Στέλνεται μαζί με την παραγγελία.' : 'Μπαίνει στη λίστα σου. Πες μας την στο τηλέφωνο ή γράψ\' την στο e-food / Wolt.'}</p>
    </div>
    <p class="allergy">${allergyText(p)}</p>`;
    mForm.innerHTML = h;
    mForm.scrollTop = 0;
    icons();
  }

  function syncEngine() {
    const p = Engine.p;
    (p.opts || []).forEach((gid) => {
      const g = groupOf(p, gid);
      const fs = mForm.querySelector(`[data-group="${gid}"]`);
      if (!g || !fs) return;
      fs.hidden = !isVisible(g, Engine.sel);
      const v = Engine.sel[gid];
      if (g.type === 'toggle') {
        const seg = fs.querySelector('.seg');
        seg.style.setProperty('--i', Math.max(0, g.choices.findIndex((c) => c.id === v)));
      } else if (g.type === 'orbit') {
        const idx = Math.max(0, g.choices.findIndex((c) => c.id === v));
        fs.querySelector('.orbit').style.setProperty('--sel', `${idx * (360 / g.choices.length)}deg`);
        fs.querySelector('[data-orbit-label]').textContent = g.choices[idx].label;
        $$('[data-moon]', fs).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
        const r = fs.querySelector(`input[value="${CSS.escape(v)}"]`); if (r) r.checked = true;
      } else if (g.type === 'dial') {
        const idx = Math.max(0, g.choices.findIndex((c) => c.id === v));
        const dial = fs.querySelector('.dial');
        const angles = dial.dataset.angles.split(',').map(Number);
        dial.querySelector('.dial-knob').style.setProperty('--rot', angles[idx] + 'deg');
        dial.setAttribute('aria-valuenow', idx);
        dial.setAttribute('aria-valuetext', g.choices[idx].label);
        fs.querySelector('[data-lcd]').textContent = `${pad(idx, 2)}/${pad(g.choices.length - 1, 2)}`;
        $$('.dial-opt', fs).forEach((b) => b.setAttribute('aria-checked', String(Number(b.dataset.i) === idx)));
      }
    });
    const total = eur(unitPrice(p.id, Engine.sel) * Engine.qty), before = $('#mTotal').textContent;
    $('#mTotal').textContent = total;
    $('#mQty').textContent = Engine.qty;
    if (Engine.ready && total !== before) $('#mStatus').textContent = `Ποσότητα ${Engine.qty}, σύνολο ${total}`;
  }

  function setDial(gid, idx) {
    const g = OPTS[gid];
    idx = clamp(idx, 0, g.choices.length - 1);
    if (Engine.sel[gid] === g.choices[idx].id) return;
    Engine.sel[gid] = g.choices[idx].id;
    Sound.play('tick');
    syncEngine();
  }

  function openEngine(id, line) {
    const p = byId[id];
    if (!p) return;
    Engine.p = p;
    Engine.sel = line ? JSON.parse(JSON.stringify({ ...defaults(p), ...line.sel })) : defaults(p);
    Engine.qty = line ? line.qty : 1;
    Engine.notes = line ? (line.notes || '') : '';
    Engine.editKey = line ? line.key : null;
    const cat = catOf(p.cat);
    const modal = $('.modal', modalRoot);
    modal.style.setProperty('--c', p.bg);
    $('#mNo').textContent = `No.${pad(p.no)} · ${RARITY[p.rarity]}`;
    $('#mCat').textContent = `${cat.emoji} ${cat.label}`;
    $('#mTitle').textContent = p.name;
    $('#mDesc').textContent = p.desc;
    $('#mTags').innerHTML = (p.tags || []).map((t) => `<li>${esc(t)}</li>`).join('');
    const stage = $('#mStage');
    stage.querySelector('.art')?.remove();
    stage.insertAdjacentHTML('beforeend', Art.render(p.art));
    $('#mAddLabel').textContent = p.soldOut ? 'Εξαντλήθηκε' : line ? 'Αποθήκευση' : 'Προσθήκη';
    $('#mAdd').disabled = !!p.soldOut;
    $('#mStatus').textContent = '';
    Engine.ready = false;
    renderEngineForm();
    syncEngine();
    Engine.ready = true;
    openOverlay(modalRoot);
  }

  mForm.addEventListener('change', (e) => {
    const t = e.target;
    if (!t.name || !Engine.p) return;
    if (t.type === 'radio') Engine.sel[t.name] = t.value;
    if (t.type === 'checkbox') {
      const set = new Set(Engine.sel[t.name] || []);
      t.checked ? set.add(t.value) : set.delete(t.value);
      Engine.sel[t.name] = [...set];
    }
    Sound.play(OPTS[t.name] && OPTS[t.name].type === 'orbit' ? 'orbit' : 'tick');
    syncEngine();
  });
  mForm.addEventListener('input', (e) => { if (e.target.id === 'mNotes') Engine.notes = e.target.value; });
  mForm.addEventListener('submit', (e) => e.preventDefault());
  mForm.addEventListener('click', (e) => {
    const opt = e.target.closest('[data-dial-opt]');
    if (opt) { setDial(opt.dataset.dialOpt, Number(opt.dataset.i)); return; }
    const moon = e.target.closest('[data-moon]');
    if (moon) {
      Engine.sel[moon.dataset.moon] = moon.dataset.v;
      Sound.play('orbit');
      syncEngine();
    }
  });
  // dial: drag, click to cycle, keyboard
  let dialDrag = null;
  mForm.addEventListener('pointerdown', (e) => {
    const dial = e.target.closest('.dial');
    if (!dial) return;
    e.preventDefault();
    dial.setPointerCapture(e.pointerId);
    dial.focus({ preventScroll: true });
    dialDrag = { dial, x: e.clientX, y: e.clientY, moved: false };
  });
  mForm.addEventListener('pointermove', (e) => {
    if (!dialDrag) return;
    const { dial } = dialDrag;
    if (Math.hypot(e.clientX - dialDrag.x, e.clientY - dialDrag.y) > 6) dialDrag.moved = true;
    if (!dialDrag.moved) return;
    const r = dial.getBoundingClientRect();
    const a = Math.atan2(e.clientX - (r.left + r.width / 2), -(e.clientY - (r.top + r.height / 2))) * 180 / Math.PI;
    const angles = dial.dataset.angles.split(',').map(Number);
    let best = 0;
    angles.forEach((ang, i) => { if (Math.abs(ang - a) < Math.abs(angles[best] - a)) best = i; });
    setDial(dial.dataset.dial, best);
  });
  const endDial = () => {
    if (!dialDrag) return;
    const { dial, moved } = dialDrag;
    dialDrag = null;
    if (!moved) {
      const g = OPTS[dial.dataset.dial];
      const idx = g.choices.findIndex((c) => c.id === Engine.sel[dial.dataset.dial]);
      setDial(dial.dataset.dial, (idx + 1) % g.choices.length);
    }
  };
  mForm.addEventListener('pointerup', endDial);
  mForm.addEventListener('pointercancel', () => { dialDrag = null; });
  mForm.addEventListener('keydown', (e) => {
    const dial = e.target.closest('.dial');
    if (!dial) return;
    const gid = dial.dataset.dial;
    const g = OPTS[gid];
    const idx = g.choices.findIndex((c) => c.id === Engine.sel[gid]);
    const map = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 };
    if (map[e.key]) { e.preventDefault(); setDial(gid, idx + map[e.key]); }
    if (e.key === 'Home') { e.preventDefault(); setDial(gid, 0); }
    if (e.key === 'End') { e.preventDefault(); setDial(gid, g.choices.length - 1); }
  });

  $('#mMinus').addEventListener('click', () => { Engine.qty = Math.max(1, Engine.qty - 1); Sound.play('tick'); syncEngine(); });
  $('#mPlus').addEventListener('click', () => { Engine.qty = Math.min(99, Engine.qty + 1); Sound.play('tick'); syncEngine(); });
  $('#mAdd').addEventListener('click', () => {
    const p = Engine.p;
    if (!p || p.soldOut) return;
    const sel = cleanSel(p, Engine.sel);
    const notes = Engine.notes.trim();
    const from = $('#mStage .art');
    if (Engine.editKey) {
      Cart.replace(Engine.editKey, p.id, sel, notes, Engine.qty);
      toast(`${esc(p.name)}: ενημερώθηκε`, 'check');
    } else {
      Cart.add(p.id, sel, notes, Engine.qty);
      toast(`${esc(p.name)} ×${Engine.qty} μπήκε στη λίστα σου`);
    }
    Sound.play('add');
    const wasEdit = !!Engine.editKey;
    closeOverlay(modalRoot);
    if (!wasEdit) flyToCart(from, p.art);
    else { renderBadges(true); Drawer.focusLine(lineKey(p.id, sel, notes), '[data-edit]'); }
  });

  function quickAdd(id, btn) {
    const p = byId[id];
    if (!p || p.soldOut) return;
    if (p.mustPick) { openEngine(id); return; }
    Cart.add(p.id, cleanSel(p, defaults(p)), '', 1);
    Sound.play('add');
    toast(`${esc(p.name)} μπήκε στη λίστα σου`);
    const card = btn.closest('.card');
    flyToCart(card ? card.querySelector('.card-art .art') : btn, p.art);
  }

  /* ------------------------------------------------------------------ your tray (drawer) */
  const drawerRoot = $('#cartDrawer');
  const dBody = $('#dBody'), dFoot = $('#dFoot');
  const Checkout = { name: '', phone: '', street: '', floor: '', bell: '', area: '', payment: 'cash', comments: '', remember: false };
  const savedDetails = store.get('ob-details', {});
  Object.keys(Checkout).forEach((k) => { if (typeof savedDetails?.[k] === typeof Checkout[k]) Checkout[k] = savedDetails[k]; });
  const Drawer = {
    step: 'cart',
    isOpen: () => drawerRoot.classList.contains('is-open'),
    open(step = 'cart') { this.step = step; $('#dStatus').textContent = ''; this.render(); openOverlay(drawerRoot); },
    close() { closeOverlay(drawerRoot); Cart.news = []; },
    go(step) {
      this.step = step; this.render(); dBody.scrollTop = 0;
      $('.drawer', drawerRoot).focus({ preventScroll: true });
      this.say({ cart: 'Η λίστα σου', details: 'Πώς παραγγέλνεις', done: 'Έτοιμο' }[this.step]);
    },
    say(msg) { $('#dStatus').textContent = msg; },
    // rendering replaces every button, so put the keyboard back on the one that was in use
    render() {
      const at = document.activeElement, inside = drawerRoot.contains(at);
      const key = inside && at.closest('.cline')?.dataset.key;
      const attr = inside && ['data-inc', 'data-dec', 'data-edit', 'data-go', 'data-copy', 'data-clear'].find((a) => at.hasAttribute(a));
      const radio = inside && at.type === 'radio' && at.name;
      const place = key ? $$('.cline', dBody).findIndex((x) => x.dataset.key === key) : -1;
      this.draw();
      if (!inside || drawerRoot.contains(document.activeElement)) return;
      if (key && this.focusLine(key, `[${attr}]`)) return;
      const lines = $$('.cline', dBody);
      const next = key && lines.length ? lines[Math.min(place, lines.length - 1)].querySelector('[data-dec]')
        : radio ? $(`input[name="${radio}"]:checked`, dBody) : attr && !key ? $(`[${attr}]`, drawerRoot) : null;
      (next || $('.drawer', drawerRoot)).focus({ preventScroll: true });
    },
    focusLine(key, what) {
      const el = $$('.cline', dBody).find((x) => x.dataset.key === key)?.querySelector(what);
      if (el) el.focus({ preventScroll: true });
      return !!el;
    },
    draw() {
      if (this.step === 'details' && !Cart.lines.length) this.step = 'cart';
      const order = ['cart', 'details', 'done'];
      $$('.drawer-steps span', drawerRoot).forEach((s, i) => s.classList.toggle('is-on', i <= order.indexOf(this.step)));
      if (this.step === 'cart') renderCartStep();
      else if (this.step === 'details') renderDetailsStep();
      else renderDoneStep();
      icons();
    },
  };

  // shown above both tray steps, because nothing on the page stops someone from ordering while we're shut
  function closedHTML() {
    const s = shopState();
    if (s.open) return '';
    const text = s.sure ? `<b>Είμαστε κλειστά τώρα.</b> ${s.next} Η λίστα σου μένει αποθηκευμένη.` : '<b>Δεν έχουμε επιβεβαιωμένο ωράριο για σήμερα.</b> Κάλεσέ μας πριν παραγγείλεις.';
    return `<p class="tray-note tray-note--closed"><i data-lucide="clock"></i><span>${text}</span></p>`;
  }
  const allergyHTML = () => `<p class="tray-note"><i data-lucide="info"></i><span><b>Αλλεργία;</b> Πες μας το στο <a href="tel:${CFG.phoneTel}">${CFG.phoneDisplay}</a> πριν παραγγείλεις, όχι μόνο στις σημειώσεις.</span></p>`;

  function trackerHTML() {
    if (Cart.mode !== 'delivery') {
      return `<div class="tracker is-free"><p class="tracker-msg"><i data-lucide="store"></i><span>Παραλαβή από ${esc(CFG.address)}, ${esc(CFG.area)}. Την κλείνεις τηλεφωνικά.</span></p></div>`;
    }
    if (!known(CFG.freeDeliveryOver)) {
      return `<div class="tracker is-free"><p class="tracker-msg"><i data-lucide="bike"></i>${hasWA ? 'Τα έξοδα delivery τα επιβεβαιώνει το κατάστημα.' : 'Το delivery γίνεται από το e-food ή το Wolt. Εκεί θα δεις έξοδα και ελάχιστη παραγγελία.'}</p></div>`;
    }
    const sub = Cart.subtotal();
    const p = clamp(sub / CFG.freeDeliveryOver * 100, 0, 100);
    const left = CFG.freeDeliveryOver - sub;
    const free = left <= 0;
    return `<div class="tracker ${free ? 'is-free' : ''}">
      <p class="tracker-msg"><i data-lucide="${free ? 'party-popper' : 'flame'}"></i>${free ? '<span>Κέρδισες <b>δωρεάν</b> delivery!</span>' : `<span>Βάλε ακόμα <b>${eur(left)}</b> για <b>ΔΩΡΕΑΝ</b> delivery</span>`}</p>
      <div class="tracker-bar" style="--p:${p}%" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(p)}" aria-label="Πρόοδος για δωρεάν delivery"><i></i><span class="rider"><i data-lucide="bike"></i></span></div>
    </div>`;
  }

  function totalsHTML() {
    const fee = Cart.fee();
    const feeTxt = Cart.mode !== 'delivery' ? '<span>—</span>' : !known(CFG.deliveryFee) ? `<span>κατόπιν επιβεβαίωσης</span>` : fee ? `<span>${eur(fee)}</span>` : '<span class="free">ΔΩΡΕΑΝ</span>';
    // without WhatsApp nothing is charged here, so subtotal and total are the same number
    if (!hasWA) return `<div class="totals"><div class="grand"><span>Σύνολο</span><span>${eur(Cart.total())}</span></div></div>`;
    return `<div class="totals">
      <div><span>Υποσύνολο</span><span>${eur(Cart.subtotal())}</span></div>
      <div><span>${Cart.mode === 'delivery' ? 'Delivery' : 'Παραλαβή'}</span>${feeTxt}</div>
      <div class="grand"><span>Σύνολο</span><span>${eur(Cart.total())}</span></div>
    </div>`;
  }

  const belowMin = () => Cart.mode === 'delivery' && known(CFG.minOrder) && Cart.subtotal() < CFG.minOrder;

  const newsHTML = () => (Cart.news.length ? `<div class="tray-note tray-note--news"><i data-lucide="info"></i><span><b>Άλλαξε κάτι από την τελευταία φορά</b>${Cart.news.map((n) => `<br>${esc(n)}`).join('')}</span></div>` : '');

  function renderCartStep() {
    if (!Cart.lines.length) {
      dBody.innerHTML = `<div class="cart-empty">
        ${Art.render({ kind: 'burger', seeds: true, cheese: true, over: ['pickles'], sauce: '#FF8A3D' })}
        <b>Άδεια λίστα</b>
        <p>Διάλεξε κάτι από το μενού και θα εμφανιστεί εδώ.</p>
      </div>${newsHTML()}`;
      dFoot.innerHTML = `<a href="#menu" class="btn btn--block" data-drawer-nav><i data-lucide="utensils-crossed"></i> Δες το μενού</a>`;
      return;
    }
    const modeIdx = Cart.mode === 'delivery' ? 0 : 1;
    dBody.innerHTML = `${closedHTML()}${newsHTML()}
      <div class="seg mode-switch" role="radiogroup" aria-label="Τρόπος παραγγελίας" style="--n:2;--i:${modeIdx}" data-mode-switch>
        <span class="seg-thumb"></span>
        <label><input type="radio" name="mode" value="delivery" ${modeIdx === 0 ? 'checked' : ''}><span aria-hidden="true">🛵</span> Delivery</label>
        <label><input type="radio" name="mode" value="takeaway" ${modeIdx === 1 ? 'checked' : ''}><span aria-hidden="true">🏃</span> Παραλαβή</label>
      </div>
      ${trackerHTML()}
      <ul class="lines">${Cart.lines.map((l) => {
        const p = byId[l.id];
        const d = describe(l.id, l.sel);
        return `<li class="cline" style="--c:${p.bg}" data-key="${esc(l.key)}">
          <div class="line-thumb">${Art.render(p.art)}</div>
          <div>
            <p class="line-name">${esc(p.name)}</p>
            ${d.length ? `<p class="line-opts">${esc(d.join(' · '))}</p>` : ''}
            ${l.notes ? `<p class="line-note">“${esc(l.notes)}”</p>` : ''}
            <button type="button" class="line-edit" data-edit aria-label="Αλλαγή: ${esc(p.name)}">Αλλαγή</button>
          </div>
          <div class="line-side">
            <span class="line-price">${eur(unitPrice(l.id, l.sel) * l.qty)}</span>
            <div class="stepper stepper--sm" role="group" aria-label="Ποσότητα ${esc(p.name)}">
              <button type="button" data-dec aria-label="${l.qty === 1 ? 'Αφαίρεση' : 'Λιγότερα'}: ${esc(p.name)}"><i data-lucide="${l.qty === 1 ? 'trash-2' : 'minus'}"></i></button>
              <output aria-live="off">${l.qty}</output>
              <button type="button" data-inc aria-label="Περισσότερα: ${esc(p.name)}"><i data-lucide="plus"></i></button>
            </div>
          </div>
        </li>`;
      }).join('')}</ul>
      ${allergyHTML()}`;
    const warn = belowMin() ? `<p class="warn"><i data-lucide="triangle-alert"></i>Ελάχιστη παραγγελία για delivery: ${eur(CFG.minOrder)}</p>` : '';
    dFoot.innerHTML = `${totalsHTML()}${warn}
      <div class="foot-actions">
        <button type="button" class="btn btn--block" data-go="details" ${belowMin() ? 'disabled' : ''}><i data-lucide="${hasWA ? 'map-pin' : 'arrow-right'}"></i> ${hasWA ? 'Συνέχεια · στοιχεία' : 'Πώς παραγγέλνω'}</button>
        <button type="button" class="btn-icon" data-clear aria-label="Άδειασμα λίστας" title="Άδειασμα λίστας"><i data-lucide="trash-2"></i></button>
      </div>`;
  }

  function field(name, label, { required = false, type = 'text', auto = '', placeholder = '', err = '', mode = '' } = {}) {
    return `<label class="field" data-f="${name}">
      <span>${label}${required ? ' <b>*</b>' : ''}</span>
      <input name="${name}" type="${type}" value="${esc(Checkout[name])}" ${auto ? `autocomplete="${auto}"` : ''} ${mode ? `inputmode="${mode}"` : ''} ${placeholder ? `placeholder="${esc(placeholder)}"` : ''} ${required ? 'required aria-required="true"' : ''}>
      ${err ? `<em class="err">${err}</em>` : ''}
    </label>`;
  }

  // No WhatsApp number configured: the tray becomes a list to read out (pickup) or to rebuild on e-food / Wolt (delivery).
  function renderHandoffStep() {
    const delivery = Cart.mode === 'delivery';
    dBody.innerHTML = `
      <button type="button" class="back-link" data-go="cart"><i data-lucide="arrow-left"></i> Πίσω στη λίστα</button>
      ${closedHTML()}
      <p class="tray-note tray-note--unsent"><i data-lucide="triangle-alert"></i><span><b>Δεν έχει σταλεί ακόμα.</b> ${delivery ? 'Το κατάστημα δεν βλέπει αυτή τη λίστα. Η παραγγελία γίνεται στο e-food ή στο Wolt.' : 'Το κατάστημα δεν βλέπει αυτή τη λίστα. Η παραγγελία γίνεται όταν μας καλέσεις.'}</span></p>
      <div class="form">
        <details class="preview" open><summary>Η λίστα σου</summary><pre id="msgPreview"></pre></details>
        <p class="form-section-title">// ${delivery ? 'Delivery από e-food ή Wolt' : 'Παραλαβή από το κατάστημα'}</p>
        <ol class="handoff">${(delivery
          ? ['Αντίγραψε τη λίστα ή κράτα τη σελίδα ανοιχτή.', 'Άνοιξε το κατάστημά μας στο e-food ή στο Wolt.', 'Βάλε τα ίδια στο καλάθι σου εκεί και ολοκλήρωσε την παραγγελία.']
          : [`Κάλεσέ μας στο ${esc(CFG.phoneDisplay)}. Με ανοιχτή ακρόαση θα βλέπεις τη λίστα όσο μιλάμε.`, 'Διάβασέ μας τη λίστα. Θα σου πούμε τελική τιμή και ώρα.', `Πέρνα να την πάρεις από ${esc(CFG.address)}, ${esc(CFG.area)}.`]
        ).map((x) => `<li>${x}</li>`).join('')}</ol>
        ${SHOP.priceNote ? `<p class="price-note">${esc(SHOP.priceNote)}</p>` : ''}
      </div>
      ${allergyHTML()}`;
    const call = `<a class="btn ${delivery ? 'btn--bun btn--sm' : 'btn--pickle btn--block btn--lg'}" href="tel:${CFG.phoneTel}"><i data-lucide="phone"></i> ${delivery ? '' : 'Κάλεσε '}${CFG.phoneDisplay}</a>`;
    const copy = '<button type="button" class="btn btn--bun btn--sm" data-copy><i data-lucide="copy"></i> Αντιγραφή</button>';
    dFoot.innerHTML = `${totalsHTML()}
      <div class="foot-actions three">
        ${delivery
          ? `<div class="row"><a class="btn btn--pickle" href="${esc(CFG.efoodUrl)}" target="_blank" rel="noopener"><i data-lucide="external-link"></i> e-food</a><a class="btn btn--pickle" href="${esc(CFG.woltUrl)}" target="_blank" rel="noopener"><i data-lucide="external-link"></i> Wolt</a></div><div class="row">${call}${copy}</div>`
          : `${call}<div class="row row--one">${copy}</div>`}
      </div>`;
    updatePreview();
  }

  function renderDetailsStep() {
    if (!hasWA) { renderHandoffStep(); return; }
    const delivery = Cart.mode === 'delivery';
    const payIdx = Checkout.payment === 'card' ? 1 : 0;
    dBody.innerHTML = `
      <button type="button" class="back-link" data-go="cart"><i data-lucide="arrow-left"></i> Πίσω στη λίστα</button>
      ${closedHTML()}
      <form class="form" id="coForm" novalidate>
        <p class="form-section-title">// Ποιος τρώει</p>
        ${field('name', 'Ονοματεπώνυμο', { required: true, auto: 'name', err: 'Συμπλήρωσε το όνομά σου' })}
        ${field('phone', 'Κινητό', { required: true, type: 'tel', auto: 'tel', mode: 'tel', placeholder: '69x xxx xxxx', err: 'Βάλε ένα έγκυρο τηλέφωνο (10 ψηφία)' })}
        ${delivery ? `
          <p class="form-section-title">// Διεύθυνση</p>
          ${field('street', 'Οδός & αριθμός', { required: true, auto: 'street-address', placeholder: 'π.χ. Καραΐσκου 12', err: 'Χρειαζόμαστε διεύθυνση για το delivery' })}
          <div class="row2">${field('floor', 'Όροφος', { placeholder: 'π.χ. 2ος' })}${field('bell', 'Κουδούνι', { placeholder: 'π.χ. Παπαδόπουλος' })}</div>
          ${field('area', 'Περιοχή', { auto: 'address-level2', placeholder: `π.χ. ${CFG.area}` })}` : ''}
        <p class="form-section-title">// Πληρωμή</p>
        <div class="seg mode-switch" style="--n:2;--i:${payIdx}" data-pay-switch>
          <span class="seg-thumb"></span>
          <label><input type="radio" name="payment" value="cash" ${payIdx === 0 ? 'checked' : ''}>💶 Μετρητά</label>
          <label><input type="radio" name="payment" value="card" ${payIdx === 1 ? 'checked' : ''}>💳 Κάρτα (POS)</label>
        </div>
        <label class="field"><span>Σχόλια παραγγελίας</span><textarea name="comments" maxlength="300" placeholder="π.χ. χτυπήστε δυνατά, φέρτε έξτρα χαρτοπετσέτες, έχω ρέστα από 20€…">${esc(Checkout.comments)}</textarea></label>
        <label class="check"><input type="checkbox" name="remember" ${Checkout.remember ? 'checked' : ''}> Θυμήσου τα στοιχεία μου σε αυτή τη συσκευή</label>
        <details class="preview"><summary>Προεπισκόπηση μηνύματος</summary><pre id="msgPreview"></pre></details>
      </form>`;
    dFoot.innerHTML = `${totalsHTML()}
      <div class="foot-actions three">
        <button type="button" class="btn btn--pickle btn--block btn--lg" data-send><i data-lucide="send"></i> Αποστολή στο WhatsApp</button>
        <div class="row">
          <a class="btn btn--bun btn--sm" href="tel:${CFG.phoneTel}"><i data-lucide="phone"></i> ${CFG.phoneDisplay}</a>
          <button type="button" class="btn btn--bun btn--sm" data-copy><i data-lucide="copy"></i> Αντιγραφή</button>
        </div>
      </div>`;
    updatePreview();
  }

  function renderDoneStep() {
    dBody.innerHTML = `<div class="done">
      <div class="badge-ok"><i data-lucide="check"></i></div>
      <b>Ένα βήμα<br>ακόμα</b>
      <p>Άνοιξε το WhatsApp με την παραγγελία σου έτοιμη. Πάτα «Αποστολή» εκεί για να φτάσει στην κουζίνα. Αν δεν άνοιξε, κάλεσέ μας στο <a href="tel:${CFG.phoneTel}" style="color:var(--mustard);font-weight:800">${CFG.phoneDisplay}</a>.</p>
    </div>`;
    dFoot.innerHTML = `<div class="foot-actions three">
      <button type="button" class="btn btn--block" data-new-order><i data-lucide="sparkles"></i> Στάλθηκε, νέα παραγγελία</button>
      <div class="row">
        <button type="button" class="btn btn--bun btn--sm" data-resend><i data-lucide="send"></i> Ξανά WhatsApp</button>
        <button type="button" class="btn btn--bun btn--sm" data-go="cart"><i data-lucide="arrow-left"></i> Λίστα</button>
      </div>
    </div>`;
  }

  function buildMessage() {
    const delivery = Cart.mode === 'delivery';
    const L = [];
    const hr = '━━━━━━━━━━━━━━';
    if (!hasWA) {
      L.push(`${CFG.name}: ${delivery ? 'delivery' : 'παραλαβή από το κατάστημα'}`, '');
      Cart.lines.forEach((l) => {
        L.push(`${l.qty}× ${byId[l.id].name}: ${eur(unitPrice(l.id, l.sel) * l.qty)}`);
        describe(l.id, l.sel).forEach((d) => L.push(`   ↳ ${d}`));
        if (l.notes) L.push(`   ✎ ${l.notes}`);
      });
      L.push('', `Σύνολο: ${eur(Cart.subtotal())}`);
      return L.join('\n');
    }
    L.push(`🍔 *ΝΕΑ ΠΑΡΑΓΓΕΛΙΑ — ${CFG.name}*`);
    L.push('');
    L.push(`*Τρόπος:* ${delivery ? 'Delivery 🛵' : 'Παραλαβή από το κατάστημα 🏃'}`);
    L.push(`*Όνομα:* ${Checkout.name.trim() || '—'}`);
    L.push(`*Τηλέφωνο:* ${Checkout.phone.trim() || '—'}`);
    if (delivery) {
      L.push(`*Διεύθυνση:* ${[Checkout.street.trim(), Checkout.area.trim()].filter(Boolean).join(', ') || '—'}`);
      const fb = [Checkout.floor.trim() && `Όροφος: ${Checkout.floor.trim()}`, Checkout.bell.trim() && `Κουδούνι: ${Checkout.bell.trim()}`].filter(Boolean);
      if (fb.length) L.push(`*${fb.join(' · ')}*`);
    }
    L.push(hr);
    L.push('*ΠΡΟΪΟΝΤΑ*');
    Cart.lines.forEach((l, i) => {
      const p = byId[l.id];
      L.push(`${i + 1}. ${l.qty}× ${p.name} — ${eur(unitPrice(l.id, l.sel) * l.qty)}`);
      const d = describe(l.id, l.sel);
      if (d.length) L.push(`   ↳ ${d.join(' · ')}`);
      if (l.notes) L.push(`   ✎ ${l.notes}`);
    });
    L.push(hr);
    L.push(`Υποσύνολο: ${eur(Cart.subtotal())}`);
    if (delivery) L.push(`Delivery: ${!known(CFG.deliveryFee) ? 'κατόπιν επιβεβαίωσης' : Cart.fee() ? eur(Cart.fee()) : 'Δωρεάν'}`);
    L.push(`*ΣΥΝΟΛΟ: ${eur(Cart.total())}*`);
    L.push(`*Πληρωμή:* ${Checkout.payment === 'card' ? 'Κάρτα (POS)' : 'Μετρητά'}`);
    if (Checkout.comments.trim()) L.push(`*Σχόλια:* ${Checkout.comments.trim()}`);
    L.push('');
    L.push('Ευχαριστώ! 🙌');
    return L.join('\n');
  }
  function updatePreview() { const pre = $('#msgPreview'); if (pre) pre.textContent = buildMessage(); }

  function validate() {
    const form = $('#coForm');
    if (!form) return false;
    const errs = [];
    const check = (name, ok) => {
      const f = form.querySelector(`[data-f="${name}"]`);
      if (!f) return;
      f.classList.toggle('is-invalid', !ok);
      const input = f.querySelector('input');
      input.setAttribute('aria-invalid', String(!ok));
      if (!ok) errs.push(input);
    };
    check('name', Checkout.name.trim().length >= 2);
    const digits = Checkout.phone.replace(/\D/g, '').replace(/^(00)?30(?=\d{10}$)/, '');
    check('phone', digits.length >= 10);
    if (Cart.mode === 'delivery') check('street', Checkout.street.trim().length >= 3);
    if (errs.length) { errs[0].focus(); Sound.play('error'); return false; }
    return true;
  }

  function persistDetails() {
    if (Checkout.remember) {
      const { comments, ...rest } = Checkout;
      store.set('ob-details', rest);
    } else store.del('ob-details');
  }

  function sendWhatsApp() {
    if (!validate()) return;
    persistDetails();
    const url = `https://wa.me/${CFG.whatsapp}?text=${encodeURIComponent(buildMessage())}`;
    window.open(url, '_blank', 'noopener');
    Sound.play('success');
    Drawer.go('done');
  }

  async function copyOrder() {
    const msg = buildMessage();
    try {
      await navigator.clipboard.writeText(msg);
      toast('Η παραγγελία αντιγράφηκε', 'copy');
    } catch {
      const d = $('.preview'); if (d) d.open = true;
      const pre = $('#msgPreview');
      if (pre) { const r = document.createRange(); r.selectNodeContents(pre); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
      toast('Επίλεξε & αντέγραψε το κείμενο', 'copy');
    }
  }

  const sayQty = (l) => Drawer.say(`${byId[l.id].name}: ${l.qty || 'αφαιρέθηκε'}. Σύνολο ${eur(Cart.total())}`);
  drawerRoot.addEventListener('click', (e) => {
    const t = e.target;
    const line = t.closest('.cline');
    if (t.closest('[data-inc]') && line) { const l = Cart.lines.find((x) => x.key === line.dataset.key); if (l) { Cart.setQty(l.key, l.qty + 1); Sound.play('tick'); sayQty(l); } return; }
    if (t.closest('[data-dec]') && line) { const l = Cart.lines.find((x) => x.key === line.dataset.key); if (l) { Cart.setQty(l.key, l.qty - 1); Sound.play('tick'); sayQty(l); } return; }
    if (t.closest('[data-edit]') && line) { const l = Cart.lines.find((x) => x.key === line.dataset.key); if (l) openEngine(l.id, l); return; }
    const go = t.closest('[data-go]');
    if (go) { if (go.dataset.go === 'details' && belowMin()) return; Sound.play('click'); Drawer.go(go.dataset.go); return; }
    if (t.closest('[data-clear]')) { if (confirm('Να αδειάσει η λίστα σου;')) { Cart.clear(); Sound.play('close'); } return; }
    if (t.closest('[data-send]') || t.closest('[data-resend]')) { if (t.closest('[data-resend]')) { Drawer.go('details'); } sendWhatsApp(); return; }
    if (t.closest('[data-copy]')) { copyOrder(); return; }
    if (t.closest('[data-new-order]')) { Cart.clear(); Drawer.go('cart'); Drawer.close(); toast('Έτοιμοι για τον επόμενο γύρο', 'sparkles'); return; }
    const nav = t.closest('[data-drawer-nav]');
    if (nav) { e.preventDefault(); Drawer.close(); scrollToEl($(nav.getAttribute('href'))); }
  });
  drawerRoot.addEventListener('change', (e) => {
    const t = e.target;
    if (t.name === 'mode') {
      Cart.mode = t.value;
      const seg = t.closest('.seg'); if (seg) seg.style.setProperty('--i', t.value === 'takeaway' ? 1 : 0);
      Sound.play('orbit');
      setTimeout(() => Cart.save(), 320);
      return;
    }
    if (t.name === 'payment') {
      Checkout.payment = t.value;
      const seg = t.closest('.seg'); if (seg) seg.style.setProperty('--i', t.value === 'card' ? 1 : 0);
      Sound.play('tick');
      updatePreview();
      return;
    }
    if (t.name === 'remember') { Checkout.remember = t.checked; persistDetails(); }
  });
  drawerRoot.addEventListener('input', (e) => {
    const t = e.target;
    if (t.closest('#coForm') && t.name && t.name in Checkout && t.type !== 'checkbox' && t.type !== 'radio') {
      Checkout[t.name] = t.value;
      const f = t.closest('.field'); if (f) f.classList.remove('is-invalid');
      updatePreview();
      if (Checkout.remember) persistDetails();
    }
  });

  /* ------------------------------------------------------------------ global delegation */
  document.addEventListener('click', (e) => {
    const cz = e.target.closest('[data-customize]');
    if (cz) { e.preventDefault(); Sound.play('click'); openEngine(cz.dataset.customize); return; }
    const qa = e.target.closest('[data-quick]');
    if (qa) { e.preventDefault(); quickAdd(qa.dataset.quick, qa); return; }
    const oc = e.target.closest('[data-open-cart]');
    if (oc) { e.preventDefault(); Drawer.open('cart'); return; }
    if (e.target.closest('[data-order-now]')) { e.preventDefault(); if (Cart.count()) Drawer.open('cart'); else scrollToEl($('#menu')); return; }
    const cl = e.target.closest('[data-close]');
    if (cl) { const ov = cl.closest('.overlay-root'); if (ov) closeOverlay(ov); return; }
    const a = e.target.closest('a[href^="#"]');
    if (a && a.getAttribute('href').length > 1 && !a.hasAttribute('data-drawer-nav')) {
      const target = $(a.getAttribute('href'));
      if (target) {
        e.preventDefault();
        scrollToEl(target);
        Sound.play('click');
        if (e.detail === 0) { target.setAttribute('tabindex', '-1'); target.focus({ preventScroll: true }); }
      }
    }
  });

  function scrollToEl(el, offset = 0) {
    if (!el) return;
    if (el.id === 'fire') offset = 0;
    if (lenis) lenis.scrollTo(el, { offset, duration: 1.4 });
    else {
      const y = el.getBoundingClientRect().top + window.scrollY + offset;
      window.scrollTo({ top: y, behavior: reduced ? 'auto' : 'smooth' });
    }
  }

  /* ------------------------------------------------------------------ static bits */
  function athensNow() {
    const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Athens', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
    const get = (t) => Number(parts.find((p) => p.type === t)?.value);
    return { date: Date.UTC(get('year'), get('month') - 1, get('day')), mins: get('hour') * 60 + get('minute') };
  }
  const toMins = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };

  const DAYS = ['Κυριακή', 'Δευτέρα', 'Τρίτη', 'Τετάρτη', 'Πέμπτη', 'Παρασκευή', 'Σάββατο'];
  const okTime = (s) => typeof s === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
  // opening windows n days from today: [] = closed, null = unknown
  function dayAt(n, date) {
    const d = new Date(date + n * 864e5), key = d.toISOString().slice(0, 10);
    const special = Object.hasOwn(HOURS.special, key);
    const list = special ? HOURS.special[key] : (HOURS.week[d.getUTCDay()] || []);
    const valid = Array.isArray(list) && list.every((h) => Array.isArray(h) && okTime(h[0]) && okTime(h[1]));
    // a window whose closing time is before its opening time runs past midnight
    const wins = valid ? list.map((h) => { const o = toMins(h[0]), c = toMins(h[1]); return { o, c, h, overnight: c <= o }; }).sort((a, b) => a.o - b.o) : null;
    return { wd: d.getUTCDay(), key, label: `${d.getUTCDate()}/${d.getUTCMonth() + 1}`, special, wins };
  }
  function shopState() {
    const { date, mins } = athensNow();
    const today = dayAt(0, date);
    const cur = (dayAt(-1, date).wins || []).find((w) => w.overnight && mins < w.c)
      || (today.wins || []).find((w) => mins >= w.o && (w.overnight || mins < w.c));
    const week = [0, 1, 2, 3, 4, 5, 6].map((n) => dayAt(n, date));
    if (cur) return { open: true, sure: true, text: `Ανοιχτά · έως ${cur.h[1]}`, week };
    if (!today.wins) return { open: false, sure: false, text: 'Κάλεσε για ωράριο', week };
    const later = today.wins.find((w) => mins < w.o);
    if (later) return { open: false, sure: true, text: `Κλειστά · ανοίγει ${later.h[0]}`, next: `Ανοίγουμε σήμερα στις ${later.h[0]}.`, week };
    const abbr = ['Κυρ', 'Δευ', 'Τρί', 'Τετ', 'Πέμ', 'Παρ', 'Σάβ'];
    const n = Array.from({ length: 30 }, (_, i) => i + 1).find((i) => { const w = dayAt(i, date).wins; return !w || w.length; });
    const day = n && dayAt(n, date);
    if (!day || !day.wins) return { open: false, sure: true, text: 'Κλειστά', next: 'Κάλεσέ μας για το πότε ανοίγουμε ξανά.', week };
    const from = day.wins[0].h[0];
    return {
      open: false, sure: true, week,
      text: `Κλειστά · ${n === 1 ? 'αύριο' : n < 7 ? abbr[day.wd] : day.label} ${from}`,
      next: `Ανοίγουμε ${n === 1 ? 'αύριο' : `${DAYS[day.wd]} ${day.label}`} στις ${from}.`,
    };
  }

  let lastStatus = '';
  function renderStatus() {
    const s = shopState();
    $$('[data-status]').forEach((el) => {
      el.classList.remove('is-unknown');
      el.classList.toggle('is-closed', !s.open);
      const t = el.querySelector('[data-status-text]'); if (t) t.textContent = s.text;
    });
    // the table covers today and the next six days, so special dates replace the weekly hours
    const cell = (w) => !w ? 'Κάλεσέ μας' : w.length ? w.map((x) => `<span>${x.h.join(' – ')}</span>`).join('') : 'Κλειστά';
    const tb = $('#hours tbody');
    if (tb) tb.innerHTML = [1, 2, 3, 4, 5, 6, 0].map((d) => s.week.find((x) => x.wd === d))
      .map((x) => `<tr class="${x === s.week[0] ? 'is-today' : ''}"${x === s.week[0] ? ' aria-current="date"' : ''}><th scope="row">${DAYS[x.wd]}${x.special ? ` <small>${x.label}</small>` : ''}</th><td>${cell(x.wins)}</td></tr>`).join('');
    const note = $('#hoursNote');
    if (note) note.hidden = !s.week.some((x) => x.special);
    if (lastStatus && lastStatus !== s.text && Drawer.isOpen()) Drawer.render();
    lastStatus = s.text;
  }

  // Search engines read the hours and the menu from here.
  function structuredData() {
    const el = $('#ld');
    if (!el) return;
    try {
      const ld = JSON.parse(el.textContent), names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      const spec = (h, more) => ({ '@type': 'OpeningHoursSpecification', opens: h[0], closes: h[1] === '00:00' ? '23:59' : h[1], ...more });
      ld.openingHoursSpecification = Object.entries(HOURS.week).flatMap(([d, list]) => (Array.isArray(list) ? list : []).map((h) => spec(h, { dayOfWeek: `https://schema.org/${names[d]}` })));
      ld.specialOpeningHoursSpecification = Object.entries(HOURS.special).filter(([, list]) => Array.isArray(list))
        .flatMap(([day, list]) => (list.length ? list : [['00:00', '00:00']]).map((h) => ({ ...spec(h, { validFrom: day, validThrough: day }), ...(list.length ? {} : { closes: '00:00' }) })));
      const offer = (p) => ({ '@type': 'Offer', price: p.price.toFixed(2), priceCurrency: 'EUR', availability: `https://schema.org/${p.soldOut ? 'OutOfStock' : 'InStock'}` });
      ld.hasMenu = { '@type': 'Menu', url: `${ld.url}#menu`, inLanguage: 'el', hasMenuSection: CATS.map((c) => ({ '@type': 'MenuSection', name: c.label, hasMenuItem: products.filter((p) => p.cat === c.id).map((p) => ({ '@type': 'MenuItem', name: p.name, description: p.desc, offers: offer(p) })) })).filter((s) => s.hasMenuItem.length) };
      el.textContent = JSON.stringify(ld).replace(/</g, '\\u003c');
    } catch { /* leave the static block as it is */ }
  }

  const CFG_FMT = { rating: (n) => n.toFixed(1), minOrder: eurShort, freeDeliveryOver: eurShort, deliveryFee: eurShort };
  function hydrateStatic() {
    // homepage parts that feature one product leave together with it
    $$('[data-needs]').forEach((el) => { if (!byId[el.dataset.needs]) el.remove(); });
    $$('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });
    $$('[data-cfg]').forEach((el) => {
      const k = el.dataset.cfg;
      if (!known(CFG[k])) return;
      el.textContent = CFG_FMT[k] ? CFG_FMT[k](CFG[k]) : CFG[k];
      if (el.hasAttribute('data-count')) el.dataset.count = CFG[k];
    });
    $$('[data-cat-count]').forEach((el) => { el.textContent = el.dataset.count = MENU.filter((m) => el.dataset.catCount === 'all' || m.cat === el.dataset.catCount).length; });
    $$('[data-price-note]').forEach((el) => { el.textContent = SHOP.priceNote || ''; el.hidden = !SHOP.priceNote; });
    const legal = [SHOP.legalName, SHOP.vat && `ΑΦΜ ${SHOP.vat}`, SHOP.gemi && `Αρ. ΓΕΜΗ ${SHOP.gemi}`, SHOP.email].filter(Boolean);
    $$('[data-legal]').forEach((el) => { el.querySelector('p').textContent = legal.join(' · '); el.hidden = !legal.length; });
    $$('[data-tel]').forEach((el) => { el.href = 'tel:' + CFG.phoneTel; });
    $$('[data-instagram]').forEach((el) => { el.href = `https://www.instagram.com/${CFG.instagram}/`; if (el.textContent.trim().startsWith('@')) el.textContent = '@' + CFG.instagram; });
    $$('[data-efood]').forEach((el) => { el.href = CFG.efoodUrl; });
    $$('[data-wolt]').forEach((el) => { el.href = CFG.woltUrl; });
    $$('[data-order-how]').forEach((el) => { el.textContent = hasWA ? 'Στείλε την στο WhatsApp' : 'Κάλεσε ή άνοιξε e-food / Wolt'; });
    if (!hasWA) {
      const steps = $('.drawer-steps');
      steps.classList.add('is-short');
      steps.querySelector('[data-step="details"]').textContent = '02 · Παραγγελία';
      steps.querySelector('[data-step="done"]').remove();
    }
    $$('[data-maps]').forEach((el) => { el.href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(CFG.mapsQuery); });
    $$('[data-price-of]').forEach((el) => { const p = byId[el.dataset.priceOf]; if (p) el.textContent = eur(p.price); });
    const info = $('#infoTicker');
    if (info) info.setAttribute('aria-label', `${CFG.address}, ${CFG.area} · Τηλ. ${CFG.phoneDisplay} · Delivery μέσω e-food & Wolt`);
    const rl = $('.radar-label');
    if (rl) rl.firstChild.textContent = `${initials} HQ`;
    $$('[data-art]').forEach((el) => { try { el.innerHTML = Art.render(JSON.parse(el.dataset.art)); } catch { /* bad recipe */ } });
    $$('[data-mini]').forEach((el) => { try { el.innerHTML = Art.render(JSON.parse(el.dataset.mini), { face: false }); } catch { /* bad recipe */ } });
    $$('[data-art-of]').forEach((el) => { const p = byId[el.dataset.artOf]; if (p) el.outerHTML = Art.render(p.art); });
    $$('[data-badge]').forEach((el) => { el.innerHTML = Art.badgeRing(`${upper(CFG.name)} • SMASHED BURGERS • ${upper(CFG.area)} • 90s MODE • `, 'badgePath'); });
    $$('[data-sparkle]').forEach((el) => { el.innerHTML = `<svg viewBox="0 0 24 24" width="100%" height="100%"><path d="${Art.SPARKLE_D}" fill="${el.dataset.sparkle}" stroke="#140C08" stroke-width="1.6" stroke-linejoin="round"/></svg>`; });
    $$('svg[data-spark]').forEach((el) => { el.setAttribute('viewBox', '0 0 24 24'); el.innerHTML = `<path d="${Art.SPARKLE_D}" fill="currentColor"/>`; });
    const bl = $('#bulbs');
    if (bl) {
      let s = '';
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        s += `<circle cx="${(50 + 47.2 * Math.cos(a)).toFixed(2)}" cy="${(50 + 47.2 * Math.sin(a)).toFixed(2)}" r="1.5"/>`;
      }
      bl.innerHTML = s;
    }
    buildBigDial();
    buildRadar();
  }

  function buildBigDial() {
    const svg = $('#bigDial');
    if (!svg) return;
    const C = 200;
    const pt = (a, r) => [C + r * Math.sin(a * Math.PI / 180), C - r * Math.cos(a * Math.PI / 180)].map((v) => v.toFixed(1));
    const arc = (a1, a2, r, color, w) => {
      const [x1, y1] = pt(a1, r), [x2, y2] = pt(a2, r);
      return `<path d="M${x1} ${y1} A${r} ${r} 0 ${a2 - a1 > 180 ? 1 : 0} 1 ${x2} ${y2}" fill="none" stroke="#140C08" stroke-width="${w + 6}" stroke-linecap="round"/><path d="M${x1} ${y1} A${r} ${r} 0 ${a2 - a1 > 180 ? 1 : 0} 1 ${x2} ${y2}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round"/>`;
    };
    let s = `<defs><path id="dialText" d="M${C} ${C} m-183 0 a183 183 0 1 1 366 0 a183 183 0 1 1 -366 0"/></defs>`;
    s += `<circle cx="${C + 10}" cy="${C + 12}" r="196" fill="#140C08"/>`;
    s += `<circle cx="${C}" cy="${C}" r="196" fill="#140C08"/>`;
    s += `<text font-family="JetBrains Mono, monospace" font-weight="700" font-size="11" letter-spacing="3.2" fill="#FFF4E0"><textPath href="#dialText" textLength="1140" lengthAdjust="spacing">${esc(upper(CFG.name))} • BUILD STATION • PLAYER 1 READY • ${esc(upper(CFG.address))} • </textPath></text>`;
    s += `<circle cx="${C}" cy="${C}" r="174" fill="#FFF4E0" stroke="#140C08" stroke-width="5"/>`;
    for (let a = -135; a <= 135; a += 5) {
      const major = a % 45 === 0;
      const [x1, y1] = pt(a, major ? 146 : 154), [x2, y2] = pt(a, 166);
      s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#140C08" stroke-width="${major ? 4.5 : 2}" stroke-linecap="round"/>`;
    }
    s += arc(-135, -48, 132, '#6CCB4E', 12) + arc(-42, 42, 132, '#FFC526', 12) + arc(48, 135, 132, '#E63326', 12);
    [['EASY', -92], ['HARD', 0], ['BOSS', 92]].forEach(([t, a]) => {
      const [x, y] = pt(a, 106);
      s += `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="middle" font-family="'Dela Gothic One', Impact, sans-serif" font-size="15" letter-spacing="1" fill="#140C08" transform="rotate(${a} ${x} ${y})">${t}</text>`;
    });
    s += `<g class="rotor" id="rotor">
      <circle cx="${C}" cy="${C}" r="86" fill="#140C08" transform="translate(6 8)"/>
      <circle cx="${C}" cy="${C}" r="86" fill="#2C1D13" stroke="#140C08" stroke-width="5"/>`;
    for (let a = 0; a < 360; a += 10) { const [x1, y1] = pt(a, 64), [x2, y2] = pt(a, 80); s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#4A3322" stroke-width="3" stroke-linecap="round"/>`; }
    s += `<rect x="${C - 7}" y="${C - 84}" width="14" height="52" rx="7" fill="#FFC526" stroke="#140C08" stroke-width="3.5"/>
      <circle cx="${C}" cy="${C}" r="34" fill="#E63326" stroke="#140C08" stroke-width="4.5"/>
      ${Art.face(C, C + 2, 1.05, true)}
    </g>`;
    s += `<g transform="translate(${C - 14} ${C - 210})"><path d="${Art.SPARKLE_D}" fill="#FFF4E0" stroke="#140C08" stroke-width="2"/></g>`;
    svg.innerHTML = s;
  }

  function buildRadar() {
    const svg = $('#radarMap');
    if (!svg) return;
    const M = '#FFC526';
    const street = upper(CFG.address.replace(/\s+\d+\S*$/, ''));
    let s = '';
    s += `<g transform="rotate(-24 200 200)">`;
    for (let x = -200; x <= 600; x += 58) s += `<line x1="${x}" y1="-200" x2="${x}" y2="600" stroke="${M}" stroke-opacity=".14" stroke-width="${x % 116 === 0 ? 5 : 2.5}"/>`;
    for (let y = -200; y <= 600; y += 46) s += `<line x1="-200" y1="${y}" x2="600" y2="${y}" stroke="${M}" stroke-opacity=".1" stroke-width="2"/>`;
    [[70, 90], [186, 44], [244, 136], [128, 228], [302, 274], [70, 320], [244, 228]].forEach(([x, y]) => { s += `<rect x="${x + 6}" y="${y + 6}" width="46" height="34" fill="${M}" fill-opacity=".06"/>`; });
    s += `<line x1="-200" y1="200" x2="600" y2="200" stroke="${M}" stroke-opacity=".55" stroke-width="9"/>`;
    s += `<text x="40" y="188" font-family="JetBrains Mono, monospace" font-size="10" font-weight="700" letter-spacing="3" fill="${M}" fill-opacity=".85">${esc(street)}</text>`;
    s += `</g>`;
    [[110, ''], [170, '']].forEach(([r, t]) => {
      s += `<circle cx="200" cy="200" r="${r}" fill="none" stroke="${M}" stroke-opacity=".4" stroke-width="1.5" stroke-dasharray="3 6"/>`;
      s += `<text x="${200 + r * 0.72}" y="${200 - r * 0.72}" font-family="JetBrains Mono, monospace" font-size="9" font-weight="800" letter-spacing="2" fill="${M}" fill-opacity=".7">${t}</text>`;
    });
    s += `<circle cx="200" cy="200" r="196" fill="none" stroke="${M}" stroke-opacity=".35" stroke-width="1.5"/>`;
    s += `<line x1="200" y1="0" x2="200" y2="400" stroke="${M}" stroke-opacity=".22"/><line x1="0" y1="200" x2="400" y2="200" stroke="${M}" stroke-opacity=".22"/>`;
    s += `<text x="200" y="22" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="12" font-weight="800" fill="${M}">N</text>`;
    [[96, 118], [292, 96], [318, 250], [120, 300], [250, 330], [70, 220]].forEach(([x, y], i) => {
      s += `<circle cx="${x}" cy="${y}" r="4" fill="#E63326" class="map-dot" style="animation-delay:${(i * 0.6).toFixed(1)}s"/>`;
    });
    svg.innerHTML = s;
  }

  /* marquees: repeat content until wider than viewport, then duplicate for a seamless loop */
  function buildMarquees() {
    $$('[data-marquee]').forEach((track) => {
      const span = track.firstElementChild;
      if (!span || track.dataset.built) return;
      const unit = span.innerHTML;
      let guard = 0;
      while (span.scrollWidth < window.innerWidth * 1.2 && guard++ < 10) span.insertAdjacentHTML('beforeend', unit);
      track.appendChild(span.cloneNode(true));
      track.dataset.built = '1';
    });
  }

  /* ------------------------------------------------------------------ pause button, and nothing moves off screen */
  const Motion = {
    off: store.get('ob-motion', '') === 'off',
    subs: [],
    onChange(fn) { this.subs.push(fn); },
    set(off) {
      this.off = off;
      root.classList.toggle('motion-off', off);
      const b = $('#motionBtn'), label = off ? 'Συνέχεια κίνησης' : 'Παύση κίνησης';
      if (b) { b.setAttribute('aria-label', label); b.title = label; b.classList.toggle('is-off', off); }
      this.subs.forEach((f) => f());
    },
  };
  function pauseOffscreen() {
    const io = new IntersectionObserver((ens) => ens.forEach((en) => en.target.classList.toggle('is-away', !en.isIntersecting)), { rootMargin: '200px' });
    $$('.hero, .ticker, .stats, .manifesto, .anatomy, .engine-promo, .coords, .footer-marquee, #grid .card').forEach((el) => io.observe(el));
  }

  /* ------------------------------------------------------------------ hero */
  const HOT = ['#FFC526', '#E63326', '#FF8A1F', '#45D0C0', '#FF9EC4'];
  function splitHero() {
    $$('[data-split]').forEach((el) => {
      const text = el.textContent;
      el.innerHTML = [...text].map((ch) => ch === ' '
        ? '<span class="ch sp">&nbsp;</span>'
        : `<span class="ch" style="--r:${(Math.random() * 16 - 8).toFixed(1)}deg">${esc(ch)}</span>`).join('');
    });
    $$('.hero-title .ch').forEach((c) => {
      c.addEventListener('pointerenter', () => {
        c.style.setProperty('--hc', HOT[Math.floor(Math.random() * HOT.length)]);
        c.style.setProperty('--r', (Math.random() * 24 - 12).toFixed(1) + 'deg');
        Sound.play('tick');
      });
    });
    // neon flicker on the outline line
    if (!reduced) {
      const lit = $$('.hero-title .line-3 .ch');
      setInterval(() => {
        if (document.hidden || Motion.off || window.scrollY > window.innerHeight) return;
        const c = lit[Math.floor(Math.random() * lit.length)];
        if (!c) return;
        c.style.setProperty('--hc', HOT[Math.floor(Math.random() * HOT.length)]);
        c.classList.add('is-lit');
        setTimeout(() => c.classList.remove('is-lit'), 700);
      }, 1400);
    }
  }

  // rising grill embers behind the hero
  function embers() {
    const cv = $('#embers');
    if (!cv) return;
    const ctx = cv.getContext('2d');
    let w = 0, h = 0, dpr = 1, parts = [], mx = 0, my = 0, visible = true, running = false;
    const colors = ['#FFC526', '#FF8A1F', '#E63326', '#FFE9B0'];
    const spawn = (p, anywhere) => Object.assign(p, {
      x: Math.random() * w,
      y: anywhere ? Math.random() * h : h + Math.random() * 60,
      z: Math.random(),
      r: 0.6 + Math.random() * 1.9,
      vy: 0.25 + Math.random() * 0.9,
      sway: Math.random() * 6.28,
      c: colors[Math.floor(Math.random() * colors.length)],
      life: 0.55 + Math.random() * 0.45,
    });
    const resize = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = cv.clientWidth; h = cv.clientHeight;
      cv.width = w * dpr; cv.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      parts = Array.from({ length: Math.round((w * h) / 7000) }, () => spawn({}, true));
    };
    resize();
    window.addEventListener('resize', resize);
    $('.hero').addEventListener('pointermove', (e) => { mx = e.clientX / w - 0.5; my = e.clientY / h - 0.5; });
    const start = () => { if (!running && visible && !Motion.off) { running = true; requestAnimationFrame(draw); } };
    new IntersectionObserver((ens) => { visible = ens[ens.length - 1].isIntersecting; start(); }).observe(cv);
    Motion.onChange(start);
    const draw = (time) => {
      running = false;
      {
        ctx.clearRect(0, 0, w, h);
        ctx.globalCompositeOperation = 'lighter';
        for (const p of parts) {
          if (!reduced) {
            p.y -= p.vy * (0.6 + p.z);
            p.x += Math.sin(time * 0.0012 + p.sway) * 0.35;
            if (p.y < -20) spawn(p, false);
          }
          const heat = clamp(p.y / h, 0, 1); // brightest near the grill
          const flick = reduced ? 1 : 0.6 + 0.4 * Math.sin(time * 0.01 * p.r + p.sway);
          const a = (0.2 + 0.8 * heat) * flick * p.life;
          const px = p.x - mx * 26 * p.z, py = p.y - my * 26 * p.z;
          const r = p.r * (0.7 + p.z);
          ctx.fillStyle = p.c;
          ctx.globalAlpha = a * 0.22;
          ctx.beginPath(); ctx.arc(px, py, r * 3.4, 0, 6.2832); ctx.fill();
          ctx.globalAlpha = a;
          ctx.beginPath(); ctx.arc(px, py, r, 0, 6.2832); ctx.fill();
        }
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1;
      }
      if (!reduced) start();
    };
    running = true;
    requestAnimationFrame(draw);
  }

  function heroParallax() {
    if (!finePointer || reduced) return;
    const hero = $('.hero');
    const items = $$('#heroVisual [data-depth]').map((el) => ({
      el, d: Number(el.dataset.depth),
      qx: hasGSAP ? gsap.quickTo(el, 'x', { duration: 0.9, ease: 'power3.out' }) : null,
      qy: hasGSAP ? gsap.quickTo(el, 'y', { duration: 0.9, ease: 'power3.out' }) : null,
    }));
    hero.addEventListener('pointermove', (e) => {
      const nx = e.clientX / window.innerWidth - 0.5, ny = e.clientY / window.innerHeight - 0.5;
      items.forEach((it) => {
        if (it.qx) { it.qx(nx * it.d); it.qy(ny * it.d); }
        else it.el.style.transform = `translate(${nx * it.d}px, ${ny * it.d}px)`;
      });
    });
  }

  /* ------------------------------------------------------------------ cursor + sesame trail + magnetic */
  function cursor() {
    if (!finePointer || reduced) return;
    root.classList.add('has-cursor');
    const dot = $('#cursorDot'), ring = $('#cursorRing'), label = $('#cursorLabel');
    const cv = $('#trail'), ctx = cv.getContext('2d');
    let x = -100, y = -100, rx = x, ry = y, lx = x, ly = y, dpr = 1;
    const parts = [];
    const size = () => { dpr = Math.min(2, devicePixelRatio || 1); cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    size(); addEventListener('resize', size);
    const colors = ['#FFF4E0', '#FFF4E0', '#FFC526', '#FF8A1F', '#E63326', '#6CCB4E'];
    addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      x = e.clientX; y = e.clientY;
      dot.style.transform = `translate(${x}px, ${y}px)`;
      const dist = Math.hypot(x - lx, y - ly);
      if (dist > 14 && parts.length < 80) {
        parts.push({ x, y, vx: (Math.random() - 0.5) * 1.4, vy: -0.6 - Math.random() * 0.8, life: 1, s: 2.4 + Math.random() * 2.6, c: colors[parts.length % colors.length], r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.2 });
        lx = x; ly = y;
      }
    }, { passive: true });
    document.addEventListener('pointerleave', () => { ring.style.opacity = 0; dot.style.opacity = 0; });
    document.addEventListener('pointerenter', () => { ring.style.opacity = 1; dot.style.opacity = 1; });
    addEventListener('pointerdown', () => ring.classList.add('is-down'));
    addEventListener('pointerup', () => ring.classList.remove('is-down'));
    document.addEventListener('pointerover', (e) => {
      const el = e.target.closest('a, button, label, input, textarea, [data-cursor], .card');
      ring.classList.toggle('is-hover', !!el);
      const lab = e.target.closest('[data-cursor]');
      if (lab) { label.textContent = lab.dataset.cursor; label.classList.add('is-on'); }
      else label.classList.remove('is-on');
    });
    // sesame seeds that pop up and tumble down
    const seed = (p) => {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
      ctx.globalAlpha = p.life; ctx.fillStyle = p.c;
      ctx.beginPath(); ctx.ellipse(0, 0, p.s * 1.25, p.s * 0.62, 0, 0, 6.2832); ctx.fill();
      ctx.restore();
    };
    const loop = () => {
      rx += (x - rx) * 0.2; ry += (y - ry) * 0.2;
      ring.style.transform = `translate(${rx}px, ${ry}px)`;
      label.style.transform = `translate(${rx}px, ${ry}px)`;
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.x += p.vx; p.y += p.vy; p.vy += 0.06; p.life -= 0.02; p.r += p.vr;
        if (p.life <= 0) parts.splice(i, 1); else seed(p);
      }
      requestAnimationFrame(loop);
    };
    loop();

    $$('[data-magnetic]').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', ((e.clientX - (r.left + r.width / 2)) * 0.22).toFixed(1) + 'px');
        el.style.setProperty('--my', ((e.clientY - (r.top + r.height / 2)) * 0.32).toFixed(1) + 'px');
      });
      el.addEventListener('pointerleave', () => { el.style.setProperty('--mx', '0px'); el.style.setProperty('--my', '0px'); });
    });
  }

  /* ------------------------------------------------------------------ nav, heat meter */
  function navBehaviour() {
    const nav = $('#nav');
    const scenes = $$('[data-scene]');
    const list = $('#altList');
    list.innerHTML = scenes.map((s) => `<li><a href="#${s.id}" data-alt="${s.id}">${s.dataset.scene}</a></li>`).join('');
    const icon = $('#altIcon');
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      const down = y > lastY;
      if (Math.abs(y - lastY) > 4) {
        const hide = down && y > 320 && !overlayStack.length;
        nav.classList.toggle('is-hidden', hide);
        document.body.classList.toggle('nav-hidden', hide);
        lastY = y;
      }
      const mid = window.innerHeight * 0.45;
      let active = scenes[0];
      scenes.forEach((s) => { if (s.getBoundingClientRect().top <= mid) active = s; });
      $$('[data-alt]').forEach((a) => a.classList.toggle('is-active', a.dataset.alt === active.id));
      $$('.nav-links a').forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === '#' + active.id));
      const act = $(`[data-alt="${active.id}"]`);
      if (act && icon) icon.style.transform = `translateY(${act.parentElement.offsetTop + act.offsetHeight / 2 - 9}px)`;
    };
    if (lenis) lenis.on('scroll', onScroll); else window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ------------------------------------------------------------------ scroll scenes */
  // c = collapsed offset, e = exploded offset (px at 380px layer width), top of the burger first
  // Label sides keep clear of the intro copy (top-left) and the price card (bottom-right).
  const STACK = [
    { kind: 'crown',   label: 'Brioche',                  side: 'right', c: -171, e: -314, rot: -5 },
    { kind: 'sauce',   label: 'BBQ sauce',                side: 'left',  c: -57,  e: -170, rot: 4, color: '#6B2A12' },
    { kind: 'onion',   label: 'Πίκλα κρεμμύδι',           side: 'right', c: -49,  e: -122, rot: -3 },
    { kind: 'cheese',  label: 'Cheddar',                  side: 'left',  c: -17,  e: -56,  rot: 3 },
    { kind: 'patty',   label: 'Μοσχαρίσιο μπιφτέκι #2',   side: 'right', c: -2,   e: 14,   rot: -2 },
    { kind: 'bacon',   label: 'Μπέικον',                  side: 'right', c: 41,   e: 98,   rot: -4 },
    { kind: 'patty',   label: 'Μοσχαρίσιο μπιφτέκι #1',   side: 'left',  c: 82,   e: 187,  rot: 2 },
    { kind: 'lettuce', label: 'Iceberg & ντομάτα',        side: 'left',  c: 164,  e: 266,  rot: -2 },
    { kind: 'heel',    label: 'Βάση',                     side: 'left',  c: 200,  e: 348,  rot: 0 },
  ];

  function buildStack() {
    const stack = $('#stack');
    if (!stack) return null;
    const N = STACK.length;
    // bottom layers first so upper layers paint on top
    const els = [...STACK].reverse().map((L) => {
      const el = document.createElement('div');
      el.className = 'layer';
      el.innerHTML = Art.stackLayer(L.kind, L.color) + `<span class="layer-label ${L.side}"><span><em>${pad(STACK.indexOf(L) + 1, 2)}</em>${esc(L.label)}</span></span>`;
      stack.appendChild(el);
      return { ...L, el, label: el.querySelector('.layer-label') };
    }).reverse();
    const getK = () => {
      const kw = (stack.clientWidth * 0.9) / 380;
      const kh = stack.clientHeight / 830;
      return clamp(Math.min(kw, kh), 0.42, 1.05);
    };
    const size = () => { const k = getK(); els.forEach((L) => { L.el.style.width = 380 * k + 'px'; }); return k; };
    const k0 = size();
    if (!hasGSAP || reduced) {
      els.forEach((L) => { L.el.style.transform = `translateY(${L.e * k0}px) rotate(${L.rot}deg)`; });
      window.addEventListener('resize', () => { const k = size(); els.forEach((L) => { L.el.style.transform = `translateY(${L.e * k}px) rotate(${L.rot}deg)`; }); });
      $('[data-stack-h]').textContent = '32.0 cm';
      $('[data-stack-n]').textContent = `${N}/${N}`;
      return null;
    }
    const hH = $('[data-stack-h]'), hN = $('[data-stack-n]'), bar = $('.anatomy-progress');
    // centre through GSAP: it would otherwise fold the CSS `translate` into its own transform and lose the vertical half
    els.forEach((L) => { L.el.style.translate = 'none'; gsap.set(L.el, { xPercent: -50, yPercent: -50 }); });
    const tl = gsap.timeline({
      defaults: { ease: 'power2.inOut' },
      scrollTrigger: {
        trigger: '#anatomy', start: 'top top', end: 'bottom bottom', scrub: 0.7, invalidateOnRefresh: true,
        onRefresh: size,
        onUpdate: (self) => {
          const p = self.progress;
          bar.style.setProperty('--p', p.toFixed(3));
          const ex = clamp((p - 0.08) / 0.6, 0, 1);
          hH.textContent = (11 + ex * 21).toFixed(1) + ' cm';
          hN.textContent = `${Math.round(clamp((p - 0.3) / 0.55, 0, 1) * N)}/${N}`;
        },
      },
    });
    els.forEach((L, i) => {
      tl.fromTo(L.el, { y: () => L.c * getK(), rotate: 0 }, { y: () => L.e * getK(), rotate: L.rot, duration: 1 }, 0.12 + i * 0.025);
      tl.fromTo(L.label, { opacity: 0, x: L.side === 'left' ? 24 : -24 }, { opacity: 1, x: 0, duration: 0.25, ease: 'power2.out' }, 0.62 + i * 0.06);
    });
    // the "scroll to take it apart" hint steps aside once the labels start landing
    tl.to('.anatomy-copy p', { opacity: 0, y: -12, duration: 0.2, ease: 'power1.out' }, 0.5);
    tl.fromTo('.anatomy-bg-word', { xPercent: -42 }, { xPercent: -58, duration: 1.7, ease: 'none' }, 0);
    tl.to({}, { duration: 0.25 });
    return tl;
  }

  function scenes() {
    // manifesto words
    const mt = $('[data-words]');
    if (mt) {
      const split = (node) => {
        [...node.childNodes].forEach((n) => {
          if (n.nodeType === 3) {
            const frag = document.createDocumentFragment();
            n.textContent.split(/(\s+)/).forEach((part) => {
              if (!part) return;
              if (/^\s+$/.test(part)) frag.appendChild(document.createTextNode(' '));
              else { const s = document.createElement('span'); s.className = 'w'; s.textContent = part; frag.appendChild(s); }
            });
            n.replaceWith(frag);
          } else if (n.nodeType === 1) {
            if (n.classList.contains('inline-sticker')) n.classList.add('w');
            else split(n);
          }
        });
      };
      split(mt);
    }

    if (!hasGSAP || reduced) return;

    gsap.to('[data-words] .w', {
      opacity: 1, stagger: 0.06, ease: 'none',
      scrollTrigger: { trigger: '[data-words]', start: 'top 80%', end: 'bottom 50%', scrub: true },
    });
    gsap.fromTo('[data-words] .inline-sticker', { scale: 0, rotate: -40 }, {
      scale: 1, rotate: 0, duration: 0.8, ease: 'back.out(2.2)', stagger: 0.2, clearProps: 'transform',
      scrollTrigger: { trigger: '[data-words]', start: 'top 70%', once: true },
    });

    // hero exit
    gsap.to('.hero-copy', { yPercent: -18, opacity: 0.2, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to('.sign-bulbs', { rotate: 120, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to('.hero-visual', { yPercent: 14, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

    // big dial rotor
    gsap.fromTo('#rotor', { rotation: -120, svgOrigin: '200 200' }, { rotation: 110, svgOrigin: '200 200', ease: 'none', scrollTrigger: { trigger: '.engine-promo', start: 'top bottom', end: 'bottom top', scrub: 0.6 } });

    // section titles slide
    $$('.section-title').forEach((t) => {
      if (t.closest('.anatomy')) return;
      gsap.from(t, { y: 80, opacity: 0, duration: 1.1, ease: 'power4.out', scrollTrigger: { trigger: t, start: 'top 88%' } });
    });
    gsap.fromTo('.build-card', { y: 60, rotate: (i) => [-6, 4, -3][i] || 0, opacity: 0 }, { y: 0, rotate: 0, opacity: 1, duration: 0.9, stagger: 0.1, ease: 'back.out(1.5)', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.build-cards', start: 'top 85%', once: true } });
    gsap.from('.hud', { y: 40, opacity: 0, duration: 0.8, stagger: 0.08, ease: 'power3.out', scrollTrigger: { trigger: '.info-grid', start: 'top 85%' } });
    gsap.from('.radar', { scale: 0.7, rotate: -40, opacity: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.radar', start: 'top 85%' } });
  }

  function heroIntro() {
    if (!hasGSAP || reduced) return;
    const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    // explicit end values + clearProps so the resting state never depends on computed styles
    tl.fromTo('.hero-title .ch', { yPercent: 120, rotate: 14, opacity: 0 }, { yPercent: 0, rotate: 0, opacity: 1, duration: 1.1, stagger: 0.035, ease: 'back.out(1.8)', clearProps: 'transform,opacity' })
      .fromTo('.title-sticker', { scale: 0, rotate: -90 }, { scale: 1, rotate: -6, duration: 0.8, ease: 'back.out(2.5)', clearProps: 'transform' }, 0.5)
      .fromTo('[data-hero-in]', { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, stagger: 0.1, clearProps: 'transform,opacity' }, 0.35)
      .fromTo('.sign', { scale: 0.5, rotate: -40, opacity: 0 }, { scale: 1, rotate: 0, opacity: 1, duration: 1.4, ease: 'elastic.out(1, 0.7)' }, 0.15)
      .fromTo('.floaty', { scale: 0, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.9, stagger: 0.08, ease: 'back.out(2)' }, 0.55)
      .fromTo('.tickers .ticker', { yPercent: 120, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 1, stagger: 0.1, clearProps: 'transform,opacity' }, 0.6);
  }

  function counters() {
    const els = $$('[data-count]');
    const fmt = (el, v) => {
      const dec = Number(el.dataset.decimals || 0);
      let s = v.toFixed(dec);
      if (el.hasAttribute('data-thousands')) s = Math.round(v).toLocaleString('el-GR');
      el.textContent = s;
    };
    if (reduced) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        const el = en.target, end = Number(el.dataset.count), t0 = performance.now(), dur = 1400;
        const step = (t) => { const k = clamp((t - t0) / dur, 0, 1); fmt(el, end * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); };
        requestAnimationFrame(step);
      });
    }, { threshold: 0.6 });
    els.forEach((el) => io.observe(el));
  }

  function reveals() {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { threshold: 0.2, rootMargin: '0px 0px -40px 0px' });
    $$('[data-reveal]').forEach((el) => io.observe(el));
  }

  /* ------------------------------------------------------------------ preloader */
  function preloader(done) {
    const el = $('#preloader');
    if (!el) { done(); return; }
    const count = $('#preCount');
    let seen = false;
    try { seen = sessionStorage.getItem('ob-seen') === '1'; sessionStorage.setItem('ob-seen', '1'); } catch { /* storage unavailable */ }
    const minDur = reduced || seen ? 0 : 350;
    const t0 = performance.now();
    let loaded = document.readyState === 'complete';
    window.addEventListener('load', () => { loaded = true; });
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      el.classList.add('is-done');
      setTimeout(() => { el.remove(); }, 900);
      done();
    };
    const tick = (t) => {
      const k = minDur ? clamp((t - t0) / minDur, 0, 1) : 1;
      const shown = loaded ? k : Math.min(k, 0.9);
      el.style.setProperty('--p', (shown * 100).toFixed(1) + '%');
      count.textContent = pad(Math.round(shown * 100));
      if (shown >= 1) setTimeout(finish, 160);
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    setTimeout(finish, 2500); // never block the page
  }

  /* ------------------------------------------------------------------ boot */
  function initLenis() {
    if (!window.Lenis || reduced) return;
    lenis = new window.Lenis({ lerp: 0.11, smoothWheel: true, wheelMultiplier: 1 });
    if (hasGSAP) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
    const ticker = $('.ticker--mustard');
    lenis.on('scroll', ({ velocity }) => { if (ticker) ticker.style.setProperty('--skew', clamp(-velocity * 0.35, -9, 9).toFixed(2) + 'deg'); });
  }

  $('#soundBtn').addEventListener('click', (e) => {
    const on = !Sound.on;
    Sound.set(on);
    e.currentTarget.classList.toggle('sound-on', on);
    e.currentTarget.setAttribute('aria-pressed', String(on));
    toast(on ? 'Ήχος: ναι' : 'Ήχος: όχι', on ? 'volume-2' : 'volume-x');
  });
  if (reduced) $('#motionBtn').hidden = true;
  $('#motionBtn').addEventListener('click', () => { store.set('ob-motion', Motion.off ? 'on' : 'off'); Motion.set(!Motion.off); });
  document.addEventListener('click', (e) => {
    if (e.target.closest('.btn, .filter, .btn-icon, .chip, .cart-btn') && !e.target.closest('[data-customize], [data-quick], [data-open-cart], #mAdd, #soundBtn, .filter')) Sound.play('click');
  });

  Motion.set(Motion.off);
  initLenis();
  hydrateStatic();
  splitHero();
  renderFilters();
  renderGrid();
  applyFilter(false);
  renderBadges();
  renderStatus();
  setInterval(renderStatus, 60_000);
  structuredData();
  icons();
  // from here on the page works: whatever fails below is decoration
  window.OB_READY = true;
  root.classList.remove('boot-failed');
  embers();
  heroParallax();
  cursor();
  scenes();
  buildStack();
  counters();
  reveals();
  navBehaviour();
  pauseOffscreen();
  preloader(heroIntro);

  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
    buildMarquees();
    if (hasGSAP) ScrollTrigger.refresh();
  });
  let rT;
  window.addEventListener('resize', () => { clearTimeout(rT); rT = setTimeout(() => { if (hasGSAP) ScrollTrigger.refresh(); }, 200); });
})();
