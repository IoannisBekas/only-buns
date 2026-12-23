/* ==========================================================================
   Only Buns — admin panel
   Edits assets/js/products.js through the GitHub API. There is no server: the
   person signs in with a GitHub key that can write to this repository only.
   Nothing changes on the site until "Δημοσίευση" is confirmed.
   This page loads no third-party scripts, because it handles that key.
   ========================================================================== */
(() => {
  'use strict';
  if (window.top !== window.self) { document.body.textContent = 'Άνοιξε τη διαχείριση σε δική της καρτέλα.'; return; }

  const REPO = { owner: 'IoannisBekas', name: 'patty-gang', branch: 'main', file: 'assets/js/products.js' };
  const API = `https://api.github.com/repos/${REPO.owner}/${REPO.name}`;
  const KEY_STORE = 'ob-admin-key', DRAFT_STORE = 'ob-admin-draft';
  const CATS = window.SHOP_CATEGORIES, Art = window.Art;

  // Products that also appear outside the menu grid (data-needs in index.html)
  const FEATURED = {
    'dr-neo': 'το animation με τις στρώσεις και η κάρτα «Power up Dr. Neo»',
    'memory-card': 'η κάρτα «Memory Card» στο Build station',
    'crispy-crash': 'η κάρτα «Crispy Crash» στο Build station',
  };

  /* ------------------------------------------------------------------ helpers */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = (n) => n.toFixed(2).replace('.', ',');
  const eur = (n) => money(n) + '€';
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const plain = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const lines = (s) => [...new Set(s.split('\n').map((x) => x.trim()).filter(Boolean))];
  // compare values without caring about key order
  const canon = (x) => JSON.stringify(x, (k, v) => (v && typeof v === 'object' && !Array.isArray(v)
    ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v));
  const same = (a, b) => canon(a) === canon(b);

  function parsePrice(s) {
    const t = String(s).replace('€', '').trim().replace(',', '.');
    return /^\d{1,3}(\.\d{1,2})?$/.test(t) ? Number(t) : null;
  }
  const LATIN = { α: 'a', β: 'v', γ: 'g', δ: 'd', ε: 'e', ζ: 'z', η: 'i', θ: 'th', ι: 'i', κ: 'k', λ: 'l', μ: 'm', ν: 'n', ξ: 'x', ο: 'o', π: 'p', ρ: 'r', σ: 's', ς: 's', τ: 't', υ: 'y', φ: 'f', χ: 'ch', ψ: 'ps', ω: 'o' };
  function newId(name, taken) {
    const slug = plain(name).replace(/[α-ως]/g, (c) => LATIN[c] || '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'item';
    let id = slug, n = 2;
    while (taken.includes(id) || id === 'remove') id = `${slug}-${n++}`;
    return id;
  }
  function toast(text, kind = '') {
    const el = document.createElement('div');
    el.className = `toast ${kind}`;
    el.textContent = text;
    $('#toasts').append(el);
    setTimeout(() => el.remove(), kind === 'bad' ? 9000 : 5000);
  }
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } },
    del(k) { try { localStorage.removeItem(k); } catch { /* storage unavailable */ } },
  };

  /* ------------------------------------------------------------------ bytes, key storage */
  function toB64(bytes) { let s = ''; bytes.forEach((b) => { s += String.fromCharCode(b); }); return btoa(s); }
  const fromB64 = (s) => Uint8Array.from(atob(s.replace(/\s/g, '')), (c) => c.charCodeAt(0));
  const utf8 = (s) => new TextEncoder().encode(s);

  async function passKey(pass, salt) {
    const raw = await crypto.subtle.importKey('raw', utf8(pass), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 600000 }, raw, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  async function lockToken(token, pass) {
    const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await passKey(pass, salt), utf8(token));
    return store.set(KEY_STORE, { salt: toB64(salt), iv: toB64(iv), data: toB64(new Uint8Array(data)) });
  }
  async function unlockToken(pass) {
    const k = store.get(KEY_STORE);
    const data = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(k.iv) }, await passKey(pass, fromB64(k.salt)), fromB64(k.data));
    return new TextDecoder().decode(data);
  }

  /* ------------------------------------------------------------------ products.js <-> data */
  function parseFile(text) {
    const a = text.indexOf('/*DATA*/'), b = text.lastIndexOf('/*END*/');
    const data = a > -1 && b > a ? JSON.parse(text.slice(a + 8, b)) : null;
    if (!data || !Array.isArray(data.menu) || !data.options) throw new Error('format');
    return data;
  }
  function serialize(d) {
    const options = Object.entries(d.options).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n');
    const menu = d.menu.map((m) => JSON.stringify(m)).join(',\n');
    return `/* Only Buns: products and paid extras.
   The admin panel (/admin/) rewrites this file, so keep the part between the markers valid JSON.
   Product fields are described in README.md. */
window.SHOP_DATA = /*DATA*/{
"options": {
${options}
},
"menu": [
${menu}
]
}/*END*/;
window.SHOP_OPTIONS = window.SHOP_DATA.options;
window.SHOP_MENU = window.SHOP_DATA.menu;
`;
  }

  /* ------------------------------------------------------------------ GitHub */
  const S = { token: '', sha: '', base: null, data: null, tab: 'menu', cat: 'all', q: '', busy: false };

  async function gh(path, { method = 'GET', body } = {}) {
    let res;
    try {
      res = await fetch(API + path, {
        method, cache: 'no-store',
        headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${S.token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
        body: body ? JSON.stringify(body) : undefined,
      });
    } catch { throw Object.assign(new Error('Δεν υπάρχει σύνδεση με το GitHub. Έλεγξε το internet και δοκίμασε ξανά.'), { status: 0 }); }
    if (res.ok) return res.json();
    const left = res.headers.get('x-ratelimit-remaining');
    const text = res.status === 401 ? 'Το κλειδί δεν ισχύει ή έχει λήξει. Φτιάξε καινούργιο.'
      : left === '0' ? 'Έγιναν πολλές κλήσεις στο GitHub. Δοκίμασε ξανά σε λίγη ώρα.'
        : res.status === 403 || res.status === 404 ? `Το κλειδί δεν μπορεί να γράψει στο ${REPO.name}. Θέλει πρόσβαση σε αυτό το repository, με «Contents: Read and write».`
          : `Το GitHub απάντησε με σφάλμα ${res.status}. Δοκίμασε ξανά.`;
    throw Object.assign(new Error(text), { status: res.status });
  }
  async function fetchRemote() {
    const f = await gh(`/contents/${REPO.file}?ref=${REPO.branch}`);
    try { return { sha: f.sha, data: parseFile(new TextDecoder().decode(fromB64(f.content))) }; }
    catch { throw new Error('Το αρχείο προϊόντων δεν διαβάζεται. Κάποιος το άλλαξε με το χέρι και χάλασε η μορφή του.'); }
  }

  async function connect(token) {
    S.token = token;
    // storing an unused blob changes nothing in the repository, but fails when the key cannot write
    await gh('/git/blobs', { method: 'POST', body: { content: 'admin check', encoding: 'utf-8' } });
    const remote = await fetchRemote();
    const draft = store.get(DRAFT_STORE);
    if (draft && draft.base && draft.data) {
      S.base = draft.base; S.data = draft.data;
      rebase(remote.data);
    } else { S.base = remote.data; S.data = clone(remote.data); }
    S.sha = remote.sha;
    $('#gate').hidden = true; $('#panel').hidden = false;
    changed();
    if (changes().length) toast('Συνεχίζεις από τις αλλαγές που δεν είχες δημοσιεύσει.');
  }

  // Put this person's unpublished changes on top of a newer published version.
  function rebase(theirs) {
    const { base, data } = S, out = clone(theirs);
    const was = new Map(base.menu.map((p) => [p.id, p])), mine = new Set(data.menu.map((p) => p.id));
    out.menu = out.menu.filter((p) => mine.has(p.id) || !was.has(p.id));
    data.menu.forEach((p) => {
      if (was.has(p.id) && same(was.get(p.id), p)) return;
      const i = out.menu.findIndex((x) => x.id === p.id);
      if (i > -1) out.menu[i] = clone(p); else insertInCat(out.menu, clone(p));
    });
    Object.keys(base.options).forEach((k) => { if (!data.options[k]) delete out.options[k]; });
    Object.entries(data.options).forEach(([k, g]) => { if (!same(base.options[k], g)) out.options[k] = clone(g); });
    S.base = theirs; S.data = out;
  }

  /* ------------------------------------------------------------------ change list */
  const LABEL = { name: 'όνομα', cat: 'κατηγορία', price: 'τιμή', desc: 'περιγραφή', tags: 'ετικέτες', rarity: 'κατάταξη', badge: 'σήμα', art: 'εικόνα', remove: 'υλικά που αφαιρούνται', opts: 'extra', hidden: 'εμφάνιση' };
  function changes() {
    const out = [], { base, data } = S;
    const was = new Map(base.menu.map((p) => [p.id, p])), now = new Map(data.menu.map((p) => [p.id, p]));
    data.menu.forEach((p) => {
      const w = was.get(p.id);
      if (!w) { out.push({ t: 'add', text: `${p.name}, ${eur(p.price)}` }); return; }
      if (same(w, p)) return;
      const parts = Object.keys(LABEL).filter((k) => !same(w[k], p[k])).map((k) => (k === 'price' ? `τιμή ${eur(w.price)} → ${eur(p.price)}`
        : k === 'hidden' ? (p.hidden ? 'κρύβεται από το site' : 'εμφανίζεται ξανά')
          : k === 'name' ? `νέο όνομα «${p.name}»` : LABEL[k]));
      out.push({ t: 'edit', text: `${w.name}: ${parts.join(', ')}`, warn: p.hidden && !w.hidden && FEATURED[p.id] });
    });
    base.menu.forEach((p) => { if (!now.has(p.id)) out.push({ t: 'del', text: p.name, warn: !p.hidden && FEATURED[p.id] }); });
    const order = (a, b) => a.filter((p) => b.has(p.id)).map((p) => p.id);
    const sameCats = base.menu.every((p) => !now.has(p.id) || now.get(p.id).cat === p.cat);
    if (sameCats && !same(order(base.menu, now), order(data.menu, was))) out.push({ t: 'edit', text: 'Σειρά προϊόντων' });
    Object.entries(data.options).forEach(([k, g]) => {
      const w = base.options[k];
      if (!w) { out.push({ t: 'add', text: `Ομάδα extra «${g.title}»` }); return; }
      if (same(w, g)) return;
      const parts = [];
      if (w.title !== g.title || w.label !== g.label) parts.push('τίτλος');
      g.choices.forEach((c) => {
        const o = w.choices.find((x) => x.id === c.id);
        if (!o) parts.push(`+ ${c.label} ${eur(c.price)}`);
        else if (o.price !== c.price) parts.push(`${c.label} ${eur(o.price)} → ${eur(c.price)}`);
        else if (!same(o, c)) parts.push(`νέο όνομα «${c.label}»`);
      });
      w.choices.forEach((c) => { if (!g.choices.some((x) => x.id === c.id)) parts.push(`χωρίς ${c.label}`); });
      out.push({ t: 'edit', text: `Extra «${g.title}»: ${parts.join(', ')}` });
    });
    Object.entries(base.options).forEach(([k, g]) => { if (!data.options[k]) out.push({ t: 'del', text: `Ομάδα extra «${g.title}»` }); });
    return out;
  }
  function changed(redraw = true) {
    if (changes().length) store.set(DRAFT_STORE, { base: S.base, data: S.data }); else store.del(DRAFT_STORE);
    if (redraw) renderAll(); else renderSave();
  }

  /* ------------------------------------------------------------------ product order */
  function insertInCat(menu, p) {
    const rank = (id) => CATS.findIndex((c) => c.id === id);
    let at = 0;
    menu.forEach((x, i) => { if (rank(x.cat) <= rank(p.cat)) at = i + 1; });
    menu.splice(at, 0, p);
  }
  function neighbour(id, step) {
    const m = S.data.menu, i = m.findIndex((p) => p.id === id);
    for (let j = i + step; j >= 0 && j < m.length; j += step) if (m[j].cat === m[i].cat) return [i, j];
    return null;
  }

  /* ------------------------------------------------------------------ lists */
  const catName = (c) => `${c.emoji} ${c.label}`;
  function renderAll() {
    $$('.tabs button').forEach((b) => b.setAttribute('aria-current', b.dataset.tab === S.tab ? 'page' : 'false'));
    $('#tabMenu').hidden = S.tab !== 'menu'; $('#tabExtras').hidden = S.tab !== 'extras';
    if (S.tab === 'menu') renderMenu(); else renderGroups();
    renderSave();
  }
  function renderSave() {
    const n = changes().length;
    $('#save').hidden = !n;
    $('#saveText').textContent = n === 1 ? '1 αλλαγή δεν έχει δημοσιευτεί' : `${n} αλλαγές δεν έχουν δημοσιευτεί`;
  }

  function rowHTML(p, state) {
    const [up, down] = [neighbour(p.id, -1), neighbour(p.id, 1)];
    const mark = state === 'new' ? '<i class="mark mark--new">Νέο</i>' : state === 'edit' ? '<i class="mark">Άλλαξε</i>' : '';
    const extras = (p.opts || []).filter((g) => S.data.options[g]).length;
    return `<li class="row ${p.hidden ? 'is-off' : ''}" data-id="${esc(p.id)}">
      <button type="button" class="thumb" data-act="edit" tabindex="-1" aria-hidden="true">${Art.render(p.art)}</button>
      <div class="row-main">
        <button type="button" class="row-name" data-act="edit">${esc(p.name)}</button>${mark}
        <p>${esc(p.desc)}</p>
        <small>${[p.rarity === 'legendary' && '★ δημοφιλές', extras && `${extras} ${extras === 1 ? 'ομάδα' : 'ομάδες'} extra`, (p.remove || []).length && `${p.remove.length} υλικά αφαιρούνται`].filter(Boolean).join(' · ')}</small>
      </div>
      <b class="row-price">${eur(p.price)}</b>
      <label class="switch" title="Εμφάνιση στο site"><input type="checkbox" data-act="show" ${p.hidden ? '' : 'checked'}><span></span><em>${p.hidden ? 'Κρυφό' : 'Στο site'}</em></label>
      <div class="row-acts">
        <button type="button" class="ico" data-act="up" ${up ? '' : 'disabled'} aria-label="${esc(p.name)}: πιο πάνω" title="Πιο πάνω">↑</button>
        <button type="button" class="ico" data-act="down" ${down ? '' : 'disabled'} aria-label="${esc(p.name)}: πιο κάτω" title="Πιο κάτω">↓</button>
        <button type="button" class="btn btn--sm" data-act="edit" aria-label="Επεξεργασία: ${esc(p.name)}">Επεξεργασία</button>
        <button type="button" class="btn btn--sm btn--del" data-act="del" aria-label="Αφαίρεση: ${esc(p.name)}">Αφαίρεση</button>
      </div></li>`;
  }
  function renderMenu() {
    const { base, data } = S, q = plain(S.q.trim());
    const was = new Map(base.menu.map((p) => [p.id, p]));
    const gone = base.menu.filter((p) => !data.menu.some((x) => x.id === p.id));
    const hit = (p) => !q || plain([p.name, p.desc, ...(p.tags || [])].join(' ')).includes(q);
    $('#cats').innerHTML = [{ id: 'all', emoji: '✦', label: 'Όλα' }, ...CATS].map((c) => {
      const n = data.menu.filter((p) => c.id === 'all' || p.cat === c.id).length;
      return `<button type="button" data-act="cat" data-cat="${c.id}" aria-pressed="${c.id === S.cat}">${esc(catName(c))} <span>${n}</span></button>`;
    }).join('');
    const html = CATS.filter((c) => S.cat === 'all' || S.cat === c.id).map((c) => {
      const items = data.menu.filter((p) => p.cat === c.id && hit(p)), dead = gone.filter((p) => p.cat === c.id && hit(p));
      if (!items.length && !dead.length) return '';
      return `<h2 class="cat-head">${esc(catName(c))}</h2><ul class="rows">
        ${items.map((p) => rowHTML(p, !was.has(p.id) ? 'new' : same(was.get(p.id), p) ? '' : 'edit')).join('')}
        ${dead.map((p) => `<li class="row is-gone" data-id="${esc(p.id)}"><span class="thumb">${Art.render(p.art)}</span><div class="row-main"><s>${esc(p.name)}</s><small>Θα αφαιρεθεί με τη δημοσίευση</small></div><button type="button" class="btn btn--sm" data-act="undel" aria-label="Επαναφορά: ${esc(p.name)}">Επαναφορά</button></li>`).join('')}
      </ul>`;
    }).join('');
    $('#list').innerHTML = html || `<p class="empty">${q ? 'Κανένα προϊόν δεν ταιριάζει στην αναζήτηση.' : 'Δεν υπάρχουν προϊόντα σε αυτή την κατηγορία.'}</p>`;
  }

  const usedBy = (gid) => S.data.menu.filter((p) => (p.opts || []).includes(gid)).map((p) => p.name);
  function renderGroups() {
    $('#groups').innerHTML = Object.entries(S.data.options).map(([gid, g]) => {
      const used = usedBy(gid);
      return `<section class="group" data-gid="${esc(gid)}">
        <div class="group-head">
          <label class="field"><span>Τίτλος</span><input data-set="title" value="${esc(g.title)}" maxlength="30"></label>
          <label class="field"><span>Επεξήγηση</span><input data-set="label" value="${esc(g.label)}" maxlength="40"></label>
        </div>
        <p class="hint">${used.length ? `Σε: ${esc(used.join(', '))}` : 'Δεν χρησιμοποιείται σε κανένα προϊόν. Το βάζεις από την επεξεργασία του προϊόντος.'}</p>
        <ul class="choices">${g.choices.map((c) => `<li data-cid="${esc(c.id)}">
          <input data-set="choice" value="${esc(c.label)}" maxlength="40" aria-label="Όνομα extra">
          <span class="money"><input data-set="price" value="${money(c.price || 0)}" inputmode="decimal" aria-label="Τιμή: ${esc(c.label)}">€</span>
          <button type="button" class="ico" data-act="choice-del" aria-label="Αφαίρεση: ${esc(c.label)}" title="Αφαίρεση">✕</button></li>`).join('')}</ul>
        <form class="choice-new" data-form="choice">
          <input name="label" placeholder="Νέο extra" maxlength="40" aria-label="Όνομα νέου extra" required>
          <span class="money"><input name="price" placeholder="0,00" inputmode="decimal" aria-label="Τιμή νέου extra" required>€</span>
          <button class="btn btn--sm" type="submit">Προσθήκη</button>
        </form>
        ${used.length ? '' : '<button type="button" class="link link--del" data-act="group-del">Διαγραφή ομάδας</button>'}
      </section>`;
    }).join('') + `<form class="group group--new" data-form="group">
      <h2>Νέα ομάδα extra</h2>
      <div class="group-head">
        <label class="field"><span>Τίτλος</span><input name="title" placeholder="π.χ. Sauces" maxlength="30" required></label>
        <label class="field"><span>Επεξήγηση</span><input name="label" placeholder="π.χ. Πρόσθεσε sauce" maxlength="40" required></label>
      </div>
      <button class="btn btn--sm" type="submit">Δημιουργία ομάδας</button></form>`;
  }

  /* ------------------------------------------------------------------ illustrations */
  const col = (k, label, def) => ({ k, label, def, type: 'color' });
  const opt = (k, label, def, off) => ({ k, label, def, off, type: 'optcolor' });
  const flag = (k, label, extra = {}) => ({ k, label, type: 'bool', ...extra });
  const pick = (k, label, choices, extra = {}) => ({ k, label, choices, type: 'select', ...extra });
  const many = (k, label, choices) => ({ k, label, choices, type: 'multi' });
  const CHEDDAR = '#FFB81C';
  const ART = {
    burger: { label: 'Burger', base: { kind: 'burger', seeds: false, cheese: true, sauce: '#FF8A3D' }, fields: [
      pick('patty', 'Μπιφτέκι', [['', 'Μοσχαρίσιο'], ['chicken', 'Κοτόπουλο'], ['halloumi', 'Χαλούμι'], ['shroom', 'Μανιτάρι'], ['plant', 'Vegan']]),
      pick('n', 'Μέγεθος', [['', 'Μονό'], ['2', 'Διπλό']], { number: true }),
      flag('hot', 'Καυτερό', { when: (a) => a.patty === 'chicken' }),
      many('under', 'Κάτω από το μπιφτέκι', [['lettuce', 'Μαρούλι'], ['tomato', 'Ντομάτα'], ['rocket', 'Ρόκα'], ['slaw', 'Coleslaw'], ['pepper', 'Πιπεριά']]),
      many('over', 'Πάνω από το μπιφτέκι', [['bacon', 'Μπέικον'], ['onion', 'Κρεμμύδι'], ['pickles', 'Πίκλα'], ['jalapeno', 'Jalapeño'], ['mushroom', 'Μανιτάρια'], ['slaw', 'Coleslaw'], ['egg', 'Αυγό'], ['fries', 'Πατάτες']]),
      opt('cheese', 'Τυρί', CHEDDAR, false), opt('sauce', 'Σάλτσα', '#FF8A3D'), col('bun', 'Ψωμί', '#EBA24F'), flag('seeds', 'Σουσάμι', { off: false }), opt('flag', 'Σημαιάκι', '#E63326')] },
    duo: { label: 'Burger + πατάτες', base: { kind: 'duo', items: [{ kind: 'fries', box: '#45D0C0' }, { kind: 'burger', seeds: false, cheese: true, sauce: '#E63326' }] }, fields: [] },
    fries: { label: 'Πατάτες', base: { kind: 'fries', box: '#E63326' }, fields: [
      col('box', 'Κουτί', '#E63326'), col('fry', 'Πατάτες', '#FFD34D'), pick('topping', 'Από πάνω', [['', 'Τίποτα'], ['dirty', 'Cheddar & μπέικον'], ['truffle', 'Τρούφα & παρμεζάνα']])] },
    tenders: { label: 'Κοτόπουλο', base: { kind: 'tenders', dip: '#F2C230' }, fields: [col('dip', 'Dip', '#F2C230')] },
    sticks: { label: 'Sticks', base: { kind: 'sticks', dip: '#E63326' }, fields: [col('dip', 'Dip', '#E63326')] },
    rings: { label: 'Onion rings', base: { kind: 'rings' }, fields: [] },
    salad: { label: 'Σαλάτα', base: { kind: 'salad', mix: 'caesar', bowl: '#E63326' }, fields: [pick('mix', 'Είδος', [['caesar', 'Πράσινη'], ['slaw', 'Coleslaw']]), col('bowl', 'Μπολ', '#E63326')] },
    dip: { label: 'Dip', base: { kind: 'dip', color: '#FF8A3D', label: '#E63326' }, fields: [col('color', 'Σάλτσα', CHEDDAR), col('label', 'Ετικέτα', '#E63326')] },
    can: { label: 'Κουτάκι', base: { kind: 'can', color: '#D7261E', accent: '#FFF4E0' }, fields: [col('color', 'Κουτί', '#D7261E'), col('accent', 'Λωρίδα', '#FFF4E0')] },
    bottle: { label: 'Μπουκάλι', base: { kind: 'bottle', liquid: '#3A1C10', label: '#D7261E', cap: '#D7261E' }, fields: [col('liquid', 'Υγρό', '#3A1C10'), col('label', 'Ετικέτα', '#D7261E'), col('cap', 'Καπάκι', '#D7261E'), flag('small', 'Μικρό')] },
    beer: { label: 'Μπύρα', base: { kind: 'beer', liquid: '#F2B33A' }, fields: [col('liquid', 'Μπύρα', '#F2B33A')] },
    ice: { label: 'Κρύο ποτό', base: { kind: 'ice', liquid: '#F2A516', straw: '#E63326', fruit: 'lemon' }, fields: [col('liquid', 'Ποτό', '#F2A516'), col('straw', 'Καλαμάκι', '#E63326'), pick('fruit', 'Φρούτο', [['', 'Χωρίς'], ['lemon', 'Λεμόνι']])] },
    shake: { label: 'Milkshake', base: { kind: 'shake', liquid: '#FF9EC4', drizzle: '#E63326', topper: 'strawberry' }, fields: [
      col('liquid', 'Milkshake', '#FF9EC4'), col('drizzle', 'Σιρόπι', '#E63326'), col('straw', 'Καλαμάκι', '#FFC526'), pick('topper', 'Από πάνω', [['', 'Τίποτα'], ['strawberry', 'Φράουλα'], ['cookie', 'Μπισκότο'], ['caramel', 'Καραμέλα'], ['sprinkles', 'Τρούφα']])] },
  };
  const CAT_ART = { burgers: 'burger', starters: 'fries', salads: 'salad', dips: 'dip', drinks: 'can', beers: 'beer' };

  function artFieldHTML(f, a) {
    const v = a[f.k];
    if (f.when && !f.when(a)) return '';
    if (f.type === 'color') return `<label class="swatch"><input type="color" data-art="${f.k}" value="${esc(v || f.def)}"><span>${f.label}</span></label>`;
    if (f.type === 'optcolor') return `<span class="swatch"><input type="color" data-art="${f.k}" value="${esc(typeof v === 'string' ? v : f.def)}" ${v ? '' : 'disabled'} aria-label="Χρώμα: ${f.label}"><label><input type="checkbox" data-art-on="${f.k}" ${v ? 'checked' : ''}> ${f.label}</label></span>`;
    if (f.type === 'bool') return `<span class="swatch"><label><input type="checkbox" data-art-on="${f.k}" ${v ? 'checked' : ''}> ${f.label}</label></span>`;
    if (f.type === 'select') return `<label class="field field--mini"><span>${f.label}</span><select data-art="${f.k}">${f.choices.map(([id, l]) => `<option value="${id}" ${String(v ?? '') === id || (!v && !id) ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`;
    return `<fieldset class="ticks"><legend>${f.label}</legend>${f.choices.map(([id, l]) => `<label><input type="checkbox" data-art-many="${f.k}" value="${id}" ${(v || []).includes(id) ? 'checked' : ''}><span>${l}</span></label>`).join('')}</fieldset>`;
  }
  function setArt(t) {
    const a = ed.art, k = t.dataset.art || t.dataset.artOn || t.dataset.artMany;
    const f = ART[a.kind].fields.find((x) => x.k === k);
    const clear = () => { if (f.off === undefined) delete a[k]; else a[k] = f.off; };
    if (t.dataset.artMany) {
      const list = (a[k] || []).filter((x) => x !== t.value);
      if (t.checked) list.push(t.value);
      if (list.length) a[k] = list; else delete a[k];
    } else if (t.dataset.artOn) {
      if (!t.checked) clear(); else a[k] = f.type === 'bool' || k === 'cheese' ? true : f.def;
    } else if (f.type === 'select') {
      if (t.value) a[k] = f.number ? Number(t.value) : t.value; else delete a[k];
    } else a[k] = t.value.toUpperCase();
  }

  /* ------------------------------------------------------------------ product editor */
  const editor = $('#editor');
  let ed = null;
  const groupName = (gid, g) => {
    const twins = Object.values(S.data.options).filter((x) => x.title === g.title).length > 1;
    const used = usedBy(gid);
    return `${g.title}${twins && used.length ? ` (${used.join(', ')})` : ''}`;
  };

  function openEditor(id, copy = false) {
    const orig = id ? S.data.menu.find((p) => p.id === id) : null;
    const cat = S.cat !== 'all' ? S.cat : CATS[0].id;
    const p = orig ? clone(orig) : { id: '', cat, name: '', price: null, desc: '', tags: [], rarity: 'common', art: clone(ART[CAT_ART[cat]].base) };
    if (copy) { p.id = ''; p.name = `${p.name} (αντίγραφο)`; }
    ed = { orig: copy ? null : orig, p, art: p.art, arts: {}, artTouched: !!orig, dirty: copy };
    const isNew = !ed.orig;
    editor.innerHTML = `<form id="edForm" novalidate>
      <header class="sheet-head"><h2 id="edTitle">${isNew ? 'Νέο προϊόν' : esc(p.name)}</h2><button type="button" class="ico" data-act="ed-close" aria-label="Κλείσιμο">✕</button></header>
      <div class="sheet-body">
        <div class="ed-main">
          ${!isNew && FEATURED[p.id] ? `<p class="note">Στην αρχική σελίδα εμφανίζεται και ${FEATURED[p.id]}. Η τιμή τους ενημερώνεται μόνη της, τα κείμενα και το animation όχι. Αν το κρύψεις ή το αφαιρέσεις, φεύγουν κι αυτά.</p>` : ''}
          <label class="field"><span>Όνομα</span><input name="name" value="${esc(p.name)}" maxlength="60" required></label>
          <div class="two">
            <label class="field"><span>Τιμή</span><span class="money"><input name="price" value="${p.price === null ? '' : money(p.price)}" inputmode="decimal" placeholder="0,00" required>€</span></label>
            <label class="field"><span>Κατηγορία</span><select name="cat">${CATS.map((c) => `<option value="${c.id}" ${c.id === p.cat ? 'selected' : ''}>${esc(catName(c))}</option>`).join('')}</select></label>
          </div>
          <label class="field"><span>Περιγραφή</span><textarea name="desc" rows="3" maxlength="300">${esc(p.desc)}</textarea></label>
          <label class="field"><span>Υλικά που μπορεί να βγάλει ο πελάτης <em>ένα σε κάθε γραμμή</em></span><textarea name="remove" rows="3" placeholder="cheddar&#10;κρεμμύδι">${esc((p.remove || []).join('\n'))}</textarea></label>
          <fieldset class="ticks"><legend>Extra με χρέωση</legend>${Object.entries(S.data.options).map(([gid, g]) => `<label title="${esc(g.choices.map((c) => `${c.label} +${eur(c.price)}`).join(', '))}"><input type="checkbox" name="opts" value="${esc(gid)}" ${(p.opts || []).includes(gid) ? 'checked' : ''}><span>${esc(groupName(gid, g))}</span></label>`).join('')}
            <small>Τα extra και οι τιμές τους αλλάζουν από την καρτέλα «Extra».</small></fieldset>
          <label class="field"><span>Ετικέτες στην κάρτα <em>μία σε κάθε γραμμή</em></span><textarea name="tags" rows="3" placeholder="διπλό μπιφτέκι&#10;BBQ">${esc((p.tags || []).join('\n'))}</textarea></label>
          <div class="two">
            <label class="field"><span>Κατάταξη</span><select name="rarity">${[['common', '● Common'], ['rare', '◆ Rare'], ['legendary', '★ Legendary (δημοφιλές)']].map(([v, l]) => `<option value="${v}" ${v === (p.rarity || 'common') ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
            <label class="field"><span>Σήμα <em>προαιρετικό</em></span><input name="badge" value="${esc(p.badge || '')}" maxlength="10" placeholder="π.χ. NEW"></label>
          </div>
          <label class="switch switch--big"><input type="checkbox" name="show" ${p.hidden ? '' : 'checked'}><span></span><em>Εμφάνιση στο site</em></label>
        </div>
        <div class="ed-side">
          <div id="preview"></div>
          <fieldset class="kinds"><legend>Εικόνα</legend>${Object.entries(ART).map(([k, x]) => `<label title="${x.label}"><input type="radio" name="kind" value="${k}" ${k === ed.art.kind ? 'checked' : ''}><span>${Art.render(x.base)}<b>${x.label}</b></span></label>`).join('')}</fieldset>
          <div id="artFields"></div>
        </div>
      </div>
      <p class="error" id="edError" role="alert" hidden></p>
      <footer class="sheet-foot">
        ${isNew ? '' : '<button type="button" class="link link--del" data-act="ed-del">Αφαίρεση</button><button type="button" class="link" data-act="ed-copy">Αντιγραφή</button>'}
        <span class="grow"></span>
        <button type="button" class="btn btn--sm" data-act="ed-close">Άκυρο</button>
        <button type="submit" class="btn btn--main">${isNew ? 'Προσθήκη' : 'Αποθήκευση'}</button>
      </footer></form>`;
    renderArt();
    if (!editor.open) editor.showModal();
    if (isNew) $('[name="name"]', editor).focus();
  }

  function renderArt() {
    $('#artFields').innerHTML = ART[ed.art.kind].fields.map((f) => artFieldHTML(f, ed.art)).join('');
    renderPreview();
  }
  function readForm() {
    const f = $('#edForm').elements, p = ed.p;
    const remove = lines(f.remove.value), badge = f.badge.value.trim();
    const ticked = $$('[name="opts"]:checked', editor).map((x) => x.value);
    const opts = [...(p.opts || []).filter((g) => ticked.includes(g)), ...ticked.filter((g) => !(p.opts || []).includes(g))];
    if (remove.length) opts.push('remove');
    const out = { id: p.id, cat: f.cat.value, name: f.name.value.trim(), price: parsePrice(f.price.value), desc: f.desc.value.trim().replace(/\s+/g, ' '), tags: lines(f.tags.value), rarity: f.rarity.value };
    if (badge) out.badge = badge;
    out.art = ed.art;
    if (remove.length) out.remove = remove;
    if (opts.length) out.opts = opts;
    if (!f.show.checked) out.hidden = true;
    // keep fields this form does not know about
    Object.keys(p).forEach((k) => { if (!(k in out) && !(k in LABEL)) out[k] = p[k]; });
    return out;
  }
  function renderPreview() {
    const p = readForm();
    $('#preview').innerHTML = `<article class="pcard ${p.hidden ? 'is-off' : ''}"><div class="pcard-art">${Art.render(p.art)}${p.badge ? `<i>${esc(p.badge)}</i>` : ''}<b>${p.price === null ? '–' : eur(p.price)}</b></div>
      <h3>${esc(p.name || 'Όνομα προϊόντος')}</h3><p>${esc(p.desc)}</p><ul>${p.tags.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></article>`;
  }
  function saveEditor() {
    const p = readForm(), err = $('#edError'), m = S.data.menu;
    const bad = !p.name ? ['name', 'Γράψε ένα όνομα.'] : p.price === null ? ['price', 'Γράψε μια τιμή, π.χ. 7,80.'] : null;
    err.hidden = !bad;
    if (bad) { err.textContent = bad[1]; $('#edForm').elements[bad[0]].focus(); return; }
    if (!ed.orig) {
      p.id = newId(p.name, [...m, ...S.base.menu].map((x) => x.id));
      insertInCat(m, p);
    } else {
      const i = m.findIndex((x) => x.id === p.id);
      if (p.cat === ed.orig.cat) m[i] = p; else { m.splice(i, 1); insertInCat(m, p); }
    }
    ed = null; editor.close(); changed();
  }
  const mayClose = () => !ed || !ed.dirty || window.confirm('Να κλείσει χωρίς να κρατηθούν οι αλλαγές σου σε αυτό το προϊόν;');

  editor.addEventListener('cancel', (e) => { if (!mayClose()) e.preventDefault(); });
  editor.addEventListener('close', () => { ed = null; });
  editor.addEventListener('input', (e) => {
    const t = e.target;
    ed.dirty = true;
    $('#edError').hidden = true;
    if (t.dataset.art || t.dataset.artOn || t.dataset.artMany) {
      setArt(t); ed.artTouched = true;
      // a colour input must survive while its picker is open, so only redraw the fields for other controls
      if (t.type === 'color') renderPreview(); else renderArt();
    } else if (t.name === 'kind') {
      ed.arts[ed.art.kind] = ed.art;
      ed.art = ed.arts[t.value] || clone(ART[t.value].base);
      ed.artTouched = true; renderArt();
    } else if (t.name === 'cat' && !ed.artTouched) {
      ed.art = clone(ART[CAT_ART[t.value] || 'burger'].base);
      $(`[name="kind"][value="${ed.art.kind}"]`, editor).checked = true; renderArt();
    } else renderPreview();
  });
  editor.addEventListener('submit', (e) => { e.preventDefault(); saveEditor(); });

  function removeProduct(id) {
    const p = S.data.menu.find((x) => x.id === id);
    const isNew = !S.base.menu.some((x) => x.id === id);
    if (isNew && !window.confirm(`Το «${p.name}» δεν έχει δημοσιευτεί. Να διαγραφεί;`)) return false;
    S.data.menu = S.data.menu.filter((x) => x.id !== id);
    changed();
    return true;
  }
  function restoreProduct(id) {
    const b = S.base.menu, m = S.data.menu, i = b.findIndex((p) => p.id === id);
    const prev = b.slice(0, i).reverse().find((p) => m.some((x) => x.id === p.id));
    m.splice(prev ? m.findIndex((x) => x.id === prev.id) + 1 : 0, 0, clone(b[i]));
    changed();
  }

  /* ------------------------------------------------------------------ publish */
  const review = $('#review');
  const KIND = { add: ['Προσθήκη', 'Add'], edit: ['Αλλαγή', 'Edit'], del: ['Αφαίρεση', 'Remove'] };
  function openReview() {
    const list = changes();
    if (!list.length) return;
    review.innerHTML = `<header class="sheet-head"><h2 id="rvTitle">Να δημοσιευτούν;</h2><button type="button" class="ico" data-act="rv-close" aria-label="Κλείσιμο">✕</button></header>
      <div class="sheet-body sheet-body--one"><ul class="diff">${list.map((c) => `<li class="diff--${c.t}"><b>${KIND[c.t][0]}</b><span>${esc(c.text)}${c.warn ? `<small>Από την αρχική σελίδα φεύγει και ${c.warn}.</small>` : ''}</span></li>`).join('')}</ul></div>
      <p class="error" id="rvError" role="alert" hidden></p>
      <footer class="sheet-foot"><span class="grow"></span><button type="button" class="btn btn--sm" data-act="rv-close">Όχι ακόμα</button><button type="button" class="btn btn--main" data-act="publish">Δημοσίευση στο site</button></footer>`;
    if (!review.open) review.showModal();
  }
  async function publish(btn) {
    if (S.busy) return;
    S.busy = true; btn.disabled = true; btn.textContent = 'Δημοσιεύεται…';
    const text = serialize(S.data), sent = clone(S.data);
    const message = `Update menu from the admin panel\n\n${changes().map((c) => `- ${KIND[c.t][1]}: ${c.text}`).join('\n')}`;
    try {
      const r = await gh(`/contents/${REPO.file}`, { method: 'PUT', body: { message, content: toB64(utf8(text)), sha: S.sha, branch: REPO.branch } });
      S.sha = r.content.sha; S.base = sent;
      review.close(); changed();
      waitLive(text);
    } catch (e) {
      let msg = e.message;
      if (e.status === 409) {
        try {
          const remote = await fetchRemote();
          rebase(remote.data); S.sha = remote.sha; changed();
          msg = 'Στο μεταξύ δημοσιεύτηκαν άλλες αλλαγές. Τις ένωσα με τις δικές σου. Έλεγξε τη λίστα και πάτα ξανά «Δημοσίευση».';
          openReview();
          if (!changes().length) review.close();
        } catch (e2) { msg = e2.message; }
      }
      const el = $('#rvError');
      if (review.open && el) { el.textContent = msg; el.hidden = false; } else toast(msg, 'bad');
      const b = $('[data-act="publish"]', review);
      if (b) { b.disabled = false; b.textContent = 'Δημοσίευση στο site'; }
    } finally { S.busy = false; }
  }
  // GitHub Pages needs a minute to rebuild; watch the public file until it matches what was sent.
  async function waitLive(text) {
    toast('Αποθηκεύτηκε. Το site ενημερώνεται σε 1–2 λεπτά.', 'good');
    for (let i = 0; i < 36; i++) {
      await new Promise((r) => setTimeout(r, 5000));
      try {
        const live = await (await fetch(`../${REPO.file}?t=${Date.now()}`, { cache: 'no-store' })).text();
        if (live === text) { toast('Οι αλλαγές είναι στο site. Όσοι το είχαν ήδη ανοιχτό μπορεί να τις δουν σε έως 10 λεπτά.', 'good'); return; }
      } catch { /* offline, try again */ }
    }
  }

  /* ------------------------------------------------------------------ events */
  const ACTS = {
    tab: (b) => { S.tab = b.dataset.tab; renderAll(); scrollTo(0, 0); },
    cat: (b) => { S.cat = b.dataset.cat; renderMenu(); },
    new: () => openEditor(),
    edit: (b, id) => openEditor(id),
    del: (b, id) => removeProduct(id),
    undel: (b, id) => restoreProduct(id),
    up: (b, id) => move(id, -1),
    down: (b, id) => move(id, 1),
    reset: () => {
      if (!window.confirm('Να αναιρεθούν όλες οι αλλαγές που δεν έχουν δημοσιευτεί;')) return;
      S.data = clone(S.base); changed();
    },
    review: openReview,
    publish,
    'rv-close': () => { if (!S.busy) review.close(); },
    'ed-close': () => { if (mayClose()) editor.close(); },
    'ed-del': () => { const { id } = ed.p; if (removeProduct(id)) editor.close(); },
    'ed-copy': () => { if (mayClose()) openEditor(ed.p.id, true); },
    'choice-del': (b) => { const { g, c } = choiceOf(b); g.choices = g.choices.filter((x) => x !== c); changed(); },
    'group-del': (b) => { delete S.data.options[b.closest('[data-gid]').dataset.gid]; changed(); },
    logout: () => { S.token = ''; location.reload(); },
    forget: () => { store.del(KEY_STORE); showGate(); },
  };
  function move(id, step) {
    const pair = neighbour(id, step);
    if (!pair) return;
    const m = S.data.menu, [i, j] = pair;
    [m[i], m[j]] = [m[j], m[i]];
    changed();
    const row = $(`.row[data-id="${id}"]`), key = step < 0 ? 'up' : 'down';
    const btn = row && ($(`[data-act="${key}"]:not(:disabled)`, row) || $('.row-name', row));
    if (btn) btn.focus();
  }
  function choiceOf(el) {
    const g = S.data.options[el.closest('[data-gid]').dataset.gid], li = el.closest('[data-cid]');
    return { g, c: li && g.choices.find((x) => x.id === li.dataset.cid) };
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b || b.disabled || b.dataset.act === 'show') return;
    ACTS[b.dataset.act](b, b.closest('[data-id]')?.dataset.id);
  });
  $('#list').addEventListener('change', (e) => {
    if (e.target.dataset.act !== 'show') return;
    const id = e.target.closest('[data-id]').dataset.id, p = S.data.menu.find((x) => x.id === id);
    if (e.target.checked) delete p.hidden; else p.hidden = true;
    changed();
    $(`.row[data-id="${id}"] [data-act="show"]`)?.focus();
  });
  $('#q').addEventListener('input', (e) => { S.q = e.target.value; renderMenu(); });

  $('#groups').addEventListener('change', (e) => {
    const t = e.target, what = t.dataset.set;
    if (!what) return;
    const { g, c } = choiceOf(t), v = t.value.trim();
    if (what === 'price') {
      const n = parsePrice(v);
      if (n === null) toast('Η τιμή δεν είναι σωστή. Γράψε π.χ. 1,50.', 'bad'); else c.price = n;
      t.value = money(c.price);
    } else {
      const o = what === 'choice' ? c : g, k = what === 'choice' ? 'label' : what;
      if (!v) toast('Το όνομα δεν μπορεί να είναι κενό.', 'bad'); else o[k] = v;
      t.value = o[k];
    }
    // no redraw: it would swallow the click or Tab that ended this edit
    changed(false);
  });
  $('#groups').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target, label = f.elements.label.value.trim();
    if (!label) return;
    if (f.dataset.form === 'group') {
      const title = f.elements.title.value.trim();
      if (!title) return;
      S.data.options[newId(title, [...Object.keys(S.data.options), ...Object.keys(S.base.options)])] = { type: 'multi', title, label, choices: [] };
    } else {
      const price = parsePrice(f.elements.price.value), { g } = choiceOf(f);
      if (price === null) { toast('Η τιμή δεν είναι σωστή. Γράψε π.χ. 1,50.', 'bad'); return; }
      g.choices.push({ id: newId(label, g.choices.map((c) => c.id)), label, price });
    }
    changed();
  });
  window.addEventListener('beforeunload', (e) => { if (S.busy || (ed && ed.dirty)) e.preventDefault(); });

  /* ------------------------------------------------------------------ sign in */
  function showGate() {
    const saved = !!store.get(KEY_STORE);
    $('#panel').hidden = true; $('#gate').hidden = false; $('#gateError').hidden = true;
    $('#unlock').hidden = !saved; $('#setup').hidden = saved;
    $(saved ? '#unlock [name="pass"]' : '#setup [name="token"]').focus();
  }
  async function signIn(form, run) {
    const btn = $('[type="submit"]', form), err = $('#gateError'), label = btn.textContent;
    err.hidden = true; btn.disabled = true; btn.textContent = 'Σύνδεση…';
    try { await run(); form.reset(); }
    catch (e) { S.token = ''; err.textContent = e.message; err.hidden = false; }
    finally { btn.disabled = false; btn.textContent = label; }
  }
  $('#unlock').addEventListener('submit', (e) => {
    e.preventDefault();
    signIn(e.target, async () => {
      let token;
      try { token = await unlockToken(e.target.elements.pass.value); } catch { throw new Error('Ο κωδικός δεν είναι σωστός.'); }
      await connect(token);
    });
  });
  $('#setup').addEventListener('submit', (e) => {
    e.preventDefault();
    signIn(e.target, async () => {
      const token = e.target.elements.token.value.trim(), pass = e.target.elements.pass.value;
      if (!/^[\w-]{20,}$/.test(token)) throw new Error('Αυτό δεν μοιάζει με κλειδί GitHub. Ξεκινάει συνήθως με github_pat_.');
      await connect(token);
      if (pass && !(await lockToken(token, pass))) toast('Ο browser δεν άφησε να αποθηκευτεί το κλειδί. Θα το χρειαστείς ξανά.', 'bad');
    });
  });

  const params = new URLSearchParams({ name: 'Only Buns admin', description: `Product changes from the admin panel of ${REPO.name}`, target_name: REPO.owner, expires_in: '366', contents: 'write' });
  $('#tokenLink').href = `https://github.com/settings/personal-access-tokens/new?${params}`;
  $('[data-owner]').textContent = REPO.owner;
  $('[data-repo]').textContent = REPO.name;
  showGate();
})();
