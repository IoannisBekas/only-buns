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
  const CATS = window.SHOP_CATEGORIES, ALLERGENS = window.SHOP_ALLERGENS, Art = window.Art;
  const KEY_DAYS = 90; // lifetime the key link asks GitHub for
  const KEYS_PAGE = 'https://github.com/settings/personal-access-tokens';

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
  const has = (o, k) => Object.hasOwn(o, k);
  const byId = (list) => new Map(list.map((x) => [x.id, x]));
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
  function toast(text, kind = '', link = null) {
    const el = document.createElement('div');
    el.className = `toast ${kind}`;
    el.textContent = text;
    if (link) el.append(' ', Object.assign(document.createElement('a'), { href: link[1], textContent: link[0], target: '_blank', rel: 'noopener noreferrer' }));
    $('#toasts').append(el);
    setTimeout(() => el.remove(), link ? 60000 : kind === 'bad' ? 9000 : 5000);
  }
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } },
    del(k) { try { localStorage.removeItem(k); } catch { /* storage unavailable */ } },
  };

  /* ------------------------------------------------------------------ dates and hours */
  const DAYS = ['Κυριακή', 'Δευτέρα', 'Τρίτη', 'Τετάρτη', 'Πέμπτη', 'Παρασκευή', 'Σάββατο'];
  const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Athens' }).format(new Date());
  const dayName = (d) => `${DAYS[new Date(`${d}T12:00:00Z`).getUTCDay()]} ${d.split('-').reverse().map(Number).join('/')}`;
  const spans = (list) => (!list ? 'ρώτα το κατάστημα' : list.length ? list.map((w) => w.join('–')).join(', ') : 'κλειστά');
  const mins = (s) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3));
  // "16", "1600", "16.00" and "16:00" are all fine; "24:00" is midnight
  function parseTime(s) {
    const m = s.trim().replace('.', ':').match(/^(\d{1,2})(?::?(\d{2}))?$/), h = m && Number(m[1]) % 24;
    return m && Number(m[1]) <= 24 && Number(m[2] || 0) < 60 ? `${String(h).padStart(2, '0')}:${m[2] || '00'}` : null;
  }
  // the site reads a closing time that is not after the opening time as "past midnight"
  function hoursFault(list) {
    if (!list || !list.length) return '';
    if (list.some(([o, c]) => o === c)) return 'Η ώρα που ανοίγει είναι ίδια με την ώρα που κλείνει.';
    const l = [...list].sort((a, b) => mins(a[0]) - mins(b[0]));
    return l.some(([o, c], i) => i < l.length - 1 && (mins(c) <= mins(o) || mins(c) > mins(l[i + 1][0]))) ? 'Το ένα ωράριο πέφτει πάνω στο άλλο.' : '';
  }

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
    return store.set(KEY_STORE, { at: Date.now(), salt: toB64(salt), iv: toB64(iv), data: toB64(new Uint8Array(data)) });
  }
  async function unlockToken(pass) {
    const k = store.get(KEY_STORE);
    const data = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(k.iv) }, await passKey(pass, fromB64(k.salt)), fromB64(k.data));
    return new TextDecoder().decode(data);
  }

  /* ------------------------------------------------------------------ products.js <-> data */
  const complete = (d) => ({ ...d, shop: d.shop || {}, hours: { ...d.hours, week: { 0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [], ...d.hours?.week }, special: { ...d.hours?.special } } });
  function parseFile(text) {
    const a = text.indexOf('/*DATA*/'), b = text.lastIndexOf('/*END*/');
    const data = a > -1 && b > a ? JSON.parse(text.slice(a + 8, b)) : null;
    if (!data || !Array.isArray(data.menu) || !data.options) throw new Error('Το αρχείο προϊόντων δεν διαβάζεται');
    const fault = faultIn(data);
    if (fault) throw new Error(`Στο αρχείο προϊόντων έχει λάθος στοιχεία ${fault}`);
    return complete(data);
  }

  // Drafts live in browser storage, and the file can be edited by hand, so neither is trusted as it is.
  const ID = /^[\w-]{1,60}$/, TIME = /^([01]\d|2[0-3]):[0-5]\d$/, DATE = /^\d{4}-\d{2}-\d{2}$/, ART_TEXT = /^(#[0-9a-f]{6}|[a-z0-9-]{1,20})$/i;
  const isText = (v, max = 100) => typeof v === 'string' && v.length <= max;
  const maybe = (v, test) => v === undefined || test(v);
  const isTexts = (v) => Array.isArray(v) && v.length <= 40 && v.every((x) => isText(x));
  const isPrice = (v) => typeof v === 'number' && v >= 0 && v < 1000;
  const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
  const isArt = (v, deep = 0) => (typeof v === 'string' ? ART_TEXT.test(v) : typeof v === 'object' ? !!v && deep < 4 && Object.values(v).every((x) => isArt(x, deep + 1)) : typeof v === 'number' || typeof v === 'boolean');
  const isSpans = (v) => Array.isArray(v) && v.length <= 3 && v.every((w) => Array.isArray(w) && w.length === 2 && w.every((x) => isText(x) && TIME.test(x)));
  const okProduct = (p) => isObj(p) && isText(p.id) && ID.test(p.id) && isText(p.name) && !!p.name.trim() && isPrice(p.price) && CATS.some((c) => c.id === p.cat)
    && maybe(p.desc, (v) => isText(v, 500)) && maybe(p.badge, isText) && maybe(p.rarity, isText) && [p.tags, p.remove, p.opts, p.allergens].every((v) => maybe(v, isTexts))
    && isObj(p.art) && has(ART, p.art.kind) && isArt(p.art);
  const okGroup = (k, g) => ID.test(k) && isObj(g) && isText(g.title) && isText(g.label) && maybe(g.type, isText) && Array.isArray(g.choices)
    && g.choices.every((c) => isObj(c) && isText(c.id) && ID.test(c.id) && isText(c.label) && maybe(c.price, isPrice));
  function faultIn(d) {
    const p = d.menu.find((x, i) => !okProduct(x) || d.menu.findIndex((y) => y.id === x.id) !== i);
    if (p !== undefined) return `το προϊόν «${isText(p?.name) ? p.name : '?'}»`;
    const g = isObj(d.options) ? Object.entries(d.options).find(([k, x]) => !okGroup(k, x)) : ['?', {}];
    if (g) return `η ομάδα extra «${isText(g[1]?.title) ? g[1].title : g[0]}»`;
    const { week = {}, special = {} } = d.hours || {};
    if (!isObj(week) || !isObj(special) || !Object.entries(week).every(([k, v]) => /^[0-6]$/.test(k) && isSpans(v)) || !Object.entries(special).every(([k, v]) => DATE.test(k) && (v === null || isSpans(v)))) return 'το ωράριο';
    return maybe(d.shop, (s) => isObj(s) && Object.values(s).every((v) => isText(v, 400))) ? '' : 'τα στοιχεία της επιχείρησης';
  }

  // Every part is written, also the ones this panel has no screen for.
  function serialize(d) {
    const text = {
      options: `{\n${Object.entries(d.options).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n')}\n}`,
      menu: `[\n${d.menu.map((m) => JSON.stringify(m)).join(',\n')}\n]`,
    };
    const keys = [...new Set(['shop', 'hours', ...Object.keys(d).filter((k) => !text[k]), 'options', 'menu'])];
    return `/* Only Buns: products, paid extras, opening hours and business details.
   The admin panel (/admin/) rewrites this file, so keep the part between the markers valid JSON.
   The fields are described in README.md. */
window.SHOP_DATA = /*DATA*/{
${keys.map((k) => `${JSON.stringify(k)}: ${text[k] || JSON.stringify(d[k])}`).join(',\n')}
}/*END*/;
window.SHOP_OPTIONS = window.SHOP_DATA.options;
window.SHOP_MENU = window.SHOP_DATA.menu;
`;
  }

  /* ------------------------------------------------------------------ GitHub */
  const S = { token: '', sha: '', base: null, data: null, tab: 'menu', cat: 'all', q: '', busy: false, broken: '', watch: 0 };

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
    const why = await res.json().then((b) => String(b.message || ''), () => '');
    // GitHub answers 409 both for "someone else saved first" and for a branch rule that blocks the save
    const ruled = /rule violation|protected branch/i.test(why);
    const text = ruled ? `Ένας κανόνας του repository δεν επιτρέπει αλλαγές στο ${REPO.branch}. Στο GitHub, Settings → Rules, ο κανόνας δεν πρέπει να ζητάει pull request.`
      : res.status === 401 ? 'Το κλειδί δεν ισχύει ή έχει λήξει. Φτιάξε καινούργιο.'
      : left === '0' ? 'Έγιναν πολλές κλήσεις στο GitHub. Δοκίμασε ξανά σε λίγη ώρα.'
        : res.status === 403 || res.status === 404 ? `Το κλειδί δεν μπορεί να γράψει στο ${REPO.name}. Θέλει πρόσβαση σε αυτό το repository, με «Contents: Read and write».`
          : `Το GitHub απάντησε με σφάλμα ${res.status}. Δοκίμασε ξανά.`;
    throw Object.assign(new Error(text), { status: res.status, stale: res.status === 409 && !ruled });
  }
  const readBlob = (f) => parseFile(new TextDecoder().decode(fromB64(f.content)));
  async function fetchRemote() {
    const f = await gh(`/contents/${REPO.file}?ref=${REPO.branch}`);
    try { return { sha: f.sha, data: readBlob(f) }; }
    catch (e) { throw Object.assign(new Error(e instanceof SyntaxError ? 'Το αρχείο προϊόντων δεν διαβάζεται' : e.message), { broken: f.sha }); }
  }
  const versions = () => gh(`/commits?path=${REPO.file}&sha=${REPO.branch}&per_page=15`);
  const readVersion = async (id) => readBlob(await gh(`/contents/${REPO.file}?ref=${id}`));
  const when = (iso) => new Date(iso).toLocaleString('el-GR', { timeZone: 'Europe/Athens', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });

  // The published file cannot be read (a manual edit went wrong): start from the last version that can.
  async function rescue(e) {
    for (const v of (await versions()).slice(0, 10)) {
      try {
        const data = await readVersion(v.sha);
        S.broken = `${e.message}, οπότε οι πελάτες δεν βλέπουν σωστά το μενού. Φόρτωσα την τελευταία σωστή έκδοση (${when(v.commit.committer.date)}). Έλεγξέ την και πάτα «Δημοσίευση».`;
        return { sha: e.broken, data };
      } catch (x) { if (x.status !== undefined) throw x; /* this one is unreadable too, try the one before */ }
    }
    throw new Error(`${e.message} και δεν βρέθηκε παλιότερη σωστή έκδοση. Χρειάζεται διόρθωση στο GitHub.`);
  }

  async function connect(token) {
    S.token = token; S.broken = '';
    // storing an unused blob changes nothing in the repository, but fails when the key cannot write
    await gh('/git/blobs', { method: 'POST', body: { content: 'admin check', encoding: 'utf-8' } });
    const remote = await fetchRemote().catch((e) => { if (e.broken) return rescue(e); throw e; });
    const draft = store.get(DRAFT_STORE);
    S.base = remote.data; S.data = clone(remote.data); S.sha = remote.sha;
    if (draft) {
      const fine = [draft.base, draft.data].every((d) => isObj(d) && Array.isArray(d.menu) && !faultIn(d));
      if (fine) { S.base = complete(draft.base); S.data = complete(draft.data); rebase(remote.data); }
      else toast('Οι αλλαγές που δεν είχες δημοσιεύσει δεν διαβάζονται και αγνοήθηκαν.', 'bad');
    }
    $('#gate').hidden = true; $('#panel').hidden = false;
    changed(); renderNotice();
    scrollTo(0, 0); $('#panelTitle').focus();
    if (changes().some((c) => !c.fixed)) toast('Συνεχίζεις από τις αλλαγές που δεν είχες δημοσιεύσει.');
  }
  function renderNotice() {
    const at = store.get(KEY_STORE)?.at, left = at ? KEY_DAYS - Math.floor((Date.now() - at) / 864e5) : 99;
    const text = S.broken || (left <= 14 ? `Το κλειδί GitHub λήγει ${left > 1 ? `σε περίπου ${left} μέρες` : 'σήμερα ή έχει ήδη λήξει'}. Για καινούργιο: «Έξοδος» και μετά «Ξέχασα τον κωδικό ή θέλω άλλο κλειδί».` : '');
    $('#notice').textContent = text; $('#notice').hidden = !text;
  }

  /* ------------------------------------------------------------------ joining two sets of changes */
  // For each field: mine if I changed it since `was`, otherwise theirs.
  function mergeFields(was, mine, theirs) {
    const out = {};
    new Set([...Object.keys(theirs), ...Object.keys(mine)]).forEach((k) => {
      const v = same(was[k], mine[k]) ? theirs[k] : mine[k];
      if (v !== undefined) out[k] = v;
    });
    return out;
  }
  function mergeList(was, mine, theirs, join, add) {
    const W = byId(was), M = byId(mine), T = byId(theirs);
    let out = theirs.filter((x) => M.has(x.id) || !W.has(x.id)).map((x) => (!M.has(x.id) ? x : W.has(x.id) ? join(W.get(x.id), M.get(x.id), x) : M.get(x.id)));
    mine.forEach((x) => { if (!T.has(x.id) && !same(W.get(x.id), x)) add(out, x); });
    const order = (list, other) => list.filter((x) => other.has(x.id)).map((x) => x.id);
    if (!same(order(was, M), order(mine, W))) { // I moved something: keep my order
      const O = byId(out), next = order(mine, O);
      out = out.map((x) => (M.has(x.id) ? O.get(next.shift()) : x));
    }
    return out;
  }
  const mergeGroup = (w, m, t) => ({ ...mergeFields(w, m, t), choices: mergeList(w.choices, m.choices, t.choices, mergeFields, (l, x) => l.push(x)) });
  // Put this person's unpublished changes on top of a newer published version.
  function rebase(theirs) {
    const { base, data } = S;
    if (same(base, theirs)) { S.base = theirs; return; }
    const out = clone(theirs);
    out.menu = mergeList(base.menu, data.menu, theirs.menu, mergeFields, insertInCat);
    out.options = mergeFields(base.options, data.options, theirs.options);
    Object.keys(out.options).forEach((k) => { const [w, m, t] = [base, data, theirs].map((d) => d.options[k]); if (w && m && t) out.options[k] = mergeGroup(w, m, t); });
    out.shop = mergeFields(base.shop, data.shop, theirs.shop);
    out.hours = { ...out.hours, week: mergeFields(base.hours.week, data.hours.week, theirs.hours.week), special: mergeFields(base.hours.special, data.hours.special, theirs.hours.special) };
    S.base = theirs; S.data = clone(out);
  }

  /* ------------------------------------------------------------------ change list */
  const LABEL = { name: 'όνομα', cat: 'κατηγορία', price: 'τιμή', desc: 'περιγραφή', tags: 'ετικέτες', rarity: 'κατάταξη', badge: 'σήμα', art: 'εικόνα', remove: 'υλικά που αφαιρούνται', opts: 'extra', allergens: 'αλλεργιογόνα', soldOut: 'διαθεσιμότητα', hidden: 'εμφάνιση' };
  const SHOP_FIELDS = { legalName: 'επωνυμία', vat: 'ΑΦΜ', gemi: 'αριθμός ΓΕΜΗ', email: 'email', priceNote: 'σημείωση για τις τιμές' };
  const allergenText = (l) => (!Array.isArray(l) ? 'άγνωστα' : l.length ? l.map((a) => ALLERGENS[a] || a).join(', ') : 'κανένα από τα 14');
  // prices that are more likely a slip than a decision; the person has to confirm these
  function priceDoubt(now, was, high) {
    if (now === was) return '';
    if (now === 0) return 'Η τιμή είναι μηδέν.';
    if (now > high && !(was > high)) return `Η τιμή είναι πάνω από ${high}€.`;
    return was && Math.abs(now - was) / was > 0.5 ? 'Η τιμή αλλάζει πάνω από 50%.' : '';
  }
  // t: kind, text: one line (also goes in the commit), more: details, warn: note, check: needs a tick before publishing
  function changes() {
    const out = [], { base, data } = S;
    const was = byId(base.menu), now = byId(data.menu);
    if (S.broken) out.push({ t: 'edit', text: 'Διόρθωση του αρχείου προϊόντων', fixed: true });
    const detail = (p, k) => ({ desc: () => p.desc, tags: () => (p.tags || []).join(', '), remove: () => (p.remove || []).join(', '), allergens: () => allergenText(p.allergens), opts: () => (p.opts || []).filter((g) => g !== 'remove').map((g) => data.options[g]?.title || g).join(', ') }[k]);
    data.menu.forEach((p) => {
      const w = was.get(p.id);
      if (!w) { out.push({ t: 'add', text: `${p.name}, ${eur(p.price)}`, check: priceDoubt(p.price, undefined, 30) }); return; }
      if (same(w, p)) return;
      const diff = [...new Set([...Object.keys(LABEL), ...Object.keys(w), ...Object.keys(p)])].filter((k) => k !== 'id' && !same(w[k], p[k]));
      const parts = diff.map((k) => (k === 'price' ? `τιμή ${eur(w.price)} → ${eur(p.price)}`
        : k === 'hidden' ? (p.hidden ? 'κρύβεται από το site' : 'εμφανίζεται ξανά')
          : k === 'soldOut' ? (p.soldOut ? 'εξαντλήθηκε' : 'διαθέσιμο ξανά')
            : k === 'name' ? `νέο όνομα «${p.name}»` : k === 'cat' ? `κατηγορία ${CATS.find((c) => c.id === p.cat).label}` : LABEL[k] || `άλλο στοιχείο (${k})`));
      out.push({
        t: 'edit', text: `${w.name}: ${parts.join(', ')}`, warn: p.hidden && !w.hidden && FEATURED[p.id], check: priceDoubt(p.price, w.price, 30),
        more: diff.filter((k) => detail(p, k)).map((k) => `${LABEL[k]}: ${detail(p, k)() || '(κενό)'}`),
      });
    });
    base.menu.forEach((p) => { if (!now.has(p.id)) out.push({ t: 'del', text: p.name, warn: !p.hidden && FEATURED[p.id] }); });
    const order = (a, b) => a.filter((p) => b.has(p.id)).map((p) => p.id);
    const sameCats = base.menu.every((p) => !now.has(p.id) || now.get(p.id).cat === p.cat);
    if (sameCats && !same(order(base.menu, now), order(data.menu, was))) out.push({ t: 'edit', text: 'Σειρά προϊόντων' });
    Object.entries(data.options).forEach(([k, g]) => {
      const w = base.options[k];
      if (!w) { out.push({ t: 'add', text: `Ομάδα extra «${g.title}»`, more: g.choices.map((c) => `${c.label} ${eur(c.price || 0)}`) }); return; }
      if (same(w, g)) return;
      const parts = [], doubts = [];
      if (w.title !== g.title || w.label !== g.label) parts.push('τίτλος');
      g.choices.forEach((c) => {
        const o = w.choices.find((x) => x.id === c.id), doubt = priceDoubt(c.price || 0, o && (o.price || 0), 10);
        if (doubt) doubts.push(`${c.label}: ${doubt}`);
        if (!o) parts.push(`+ ${c.label} ${eur(c.price || 0)}`);
        else if (o.price !== c.price) parts.push(`${c.label} ${eur(o.price || 0)} → ${eur(c.price || 0)}`);
        else if (!same(o, c)) parts.push(`νέο όνομα «${c.label}»`);
      });
      w.choices.forEach((c) => { if (!g.choices.some((x) => x.id === c.id)) parts.push(`χωρίς ${c.label}`); });
      out.push({ t: 'edit', text: `Extra «${g.title}»: ${parts.join(', ') || 'άλλα στοιχεία'}`, check: doubts.join(' ') });
    });
    Object.entries(base.options).forEach(([k, g]) => { if (!data.options[k]) out.push({ t: 'del', text: `Ομάδα extra «${g.title}»` }); });
    const hours = (list, prev, name) => ({ t: 'edit', text: `Ωράριο, ${name}: ${prev === undefined ? '' : `${spans(prev)} → `}${spans(list)}`, check: hoursFault(list) });
    [1, 2, 3, 4, 5, 6, 0].forEach((d) => { const [w, n] = [base.hours.week[d], data.hours.week[d]]; if (!same(w, n)) out.push(hours(n, w, DAYS[d])); });
    [...new Set([...Object.keys(base.hours.special), ...Object.keys(data.hours.special)])].sort().forEach((d) => {
      const [w, n] = [base.hours.special[d], data.hours.special[d]];
      if (same(w, n)) return;
      out.push(n === undefined ? { t: 'del', text: `Ειδικό ωράριο, ${dayName(d)}` } : hours(n, w, dayName(d)));
    });
    [...new Set([...Object.keys(base.shop), ...Object.keys(data.shop)])].filter((k) => (base.shop[k] || '') !== (data.shop[k] || ''))
      .forEach((k) => out.push({ t: 'edit', text: `Στοιχεία καταστήματος, ${SHOP_FIELDS[k] || k}: ${data.shop[k] || '(κενό)'}` }));
    return out;
  }
  function changed(redraw = true) {
    if (changes().some((c) => !c.fixed)) store.set(DRAFT_STORE, { base: S.base, data: S.data }); else store.del(DRAFT_STORE);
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
    $('#tabMenu').hidden = S.tab !== 'menu'; $('#tabExtras').hidden = S.tab !== 'extras'; $('#tabShop').hidden = S.tab !== 'shop';
    ({ menu: renderMenu, extras: renderGroups, shop: renderShop })[S.tab]();
    renderSave();
  }
  function renderSave() {
    const n = changes().length;
    $('#save').hidden = !n;
    $('#saveText').textContent = n === 1 ? '1 αλλαγή δεν έχει δημοσιευτεί' : `${n} αλλαγές δεν έχουν δημοσιευτεί`;
  }

  const STATES = { on: 'Στο site', out: 'Εξαντλήθηκε', off: 'Κρυφό' };
  const stateOf = (p) => (p.hidden ? 'off' : p.soldOut ? 'out' : 'on');
  function setState(p, state) {
    delete p.hidden; delete p.soldOut;
    if (state === 'off') p.hidden = true;
    if (state === 'out') p.soldOut = true;
    return p;
  }
  const stateOptions = (p) => Object.entries(STATES).map(([k, l]) => `<option value="${k}" ${k === stateOf(p) ? 'selected' : ''}>${l}</option>`).join('');
  function rowHTML(p, state) {
    const [up, down] = S.q.trim() ? [] : [neighbour(p.id, -1), neighbour(p.id, 1)]; // next to what? not visible while searching
    const mark = state === 'new' ? '<i class="mark mark--new">Νέο</i>' : state === 'edit' ? '<i class="mark">Άλλαξε</i>' : '';
    const extras = (p.opts || []).filter((g) => S.data.options[g]).length;
    return `<li class="row is-${stateOf(p)}" data-id="${esc(p.id)}">
      <button type="button" class="thumb" data-act="edit" tabindex="-1" aria-hidden="true">${Art.render(p.art)}</button>
      <div class="row-main">
        <button type="button" class="row-name" data-act="edit">${esc(p.name)}</button>${mark}
        <p>${esc(p.desc)}</p>
        <small>${[p.rarity === 'legendary' && '★ δημοφιλές', extras && `${extras} ${extras === 1 ? 'ομάδα' : 'ομάδες'} extra`, (p.remove || []).length && `${p.remove.length} υλικά αφαιρούνται`].filter(Boolean).join(' · ')}</small>
      </div>
      <b class="row-price">${eur(p.price)}</b>
      <select class="state" data-state aria-label="Κατάσταση: ${esc(p.name)}">${stateOptions(p)}</select>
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
    const unsure = data.menu.filter((p) => !p.allergens).length;
    $('#todo').hidden = !unsure;
    $('#todo').textContent = `${unsure === 1 ? 'Σε 1 προϊόν' : `Σε ${unsure} προϊόντα`} δεν έχουν επιβεβαιωθεί τα αλλεργιογόνα. Μπαίνουν από την «Επεξεργασία» κάθε προϊόντος.`;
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

  /* ------------------------------------------------------------------ hours and business details */
  // `where` is week or special, `key` a weekday number or a date
  function dayHTML(where, key, name, note = '') {
    const list = S.data.hours[where][key], mode = !list ? 'ask' : list.length ? 'open' : 'closed';
    const modes = { open: 'Ανοιχτά', closed: 'Κλειστά', ...(where === 'special' ? { ask: 'Άγνωστο' } : {}) };
    const time = (i, j) => `<input data-time="${i}-${j}" value="${list[i][j]}" inputmode="numeric" maxlength="5" autocomplete="off" aria-label="${name}: ${j ? 'κλείνει' : 'ανοίγει'}${list.length > 1 ? ` (${i + 1}ο ωράριο)` : ''}">`;
    const fault = hoursFault(list);
    return `<li class="day ${note ? 'is-past' : ''}" data-where="${where}" data-key="${key}">
      <b>${name}${note ? ` <small>${note}</small>` : ''}</b>
      <select data-mode aria-label="${name}">${Object.entries(modes).map(([k, l]) => `<option value="${k}" ${k === mode ? 'selected' : ''}>${l}</option>`).join('')}</select>
      <div class="spans">${(list || []).map((w, i) => `<span>${time(i, 0)} – ${time(i, 1)}${list.length > 1 ? `<button type="button" class="ico" data-act="span-del" data-i="${i}" aria-label="${name}: αφαίρεση ${i + 1}ου ωραρίου" title="Αφαίρεση">✕</button>` : ''}</span>`).join('')}
        ${mode === 'open' && list.length < 2 ? `<button type="button" class="link" data-act="span-add" aria-label="${name}: διάλειμμα">+ Διάλειμμα</button>` : ''}</div>
      ${where === 'special' ? `<button type="button" class="ico" data-act="special-del" aria-label="Αφαίρεση: ${name}" title="Αφαίρεση">✕</button>` : ''}
      ${fault ? `<p class="error">${fault}</p>` : ''}</li>`;
  }
  function todayHours() {
    const now = today(), { week, special } = S.data.hours, usual = week[new Date(`${now}T12:00:00Z`).getUTCDay()];
    return { now, usual, list: has(special, now) ? special[now] : usual };
  }
  function renderShop() {
    const { hours, shop } = S.data, { now, list } = todayHours(), shut = !!list && !list.length;
    const field = (k, label, more = '') => `<label class="field"><span>${label}</span><input data-shop="${k}" value="${esc(shop[k] || '')}" ${more}></label>`;
    $('#shop').innerHTML = `
      <section class="group" aria-labelledby="hToday"><h2 id="hToday">Σήμερα, ${dayName(now)}</h2>
        <p>Το site γράφει: <b id="nowHours">${spans(list)}</b></p>
        <button type="button" class="btn btn--sm" data-act="today">${shut ? 'Τελικά ανοίγουμε σήμερα' : 'Κλειστά σήμερα'}</button></section>
      <section class="group" aria-labelledby="hWeek"><h2 id="hWeek">Κάθε εβδομάδα</h2>
        <ul class="days">${[1, 2, 3, 4, 5, 6, 0].map((d) => dayHTML('week', d, DAYS[d])).join('')}</ul>
        <p class="hint">Για μετά τα μεσάνυχτα γράψε κανονικά την ώρα, π.χ. 18:00 – 01:00.</p></section>
      <section class="group" aria-labelledby="hSpecial"><h2 id="hSpecial">Αργίες και εξαιρέσεις</h2>
        <p class="hint">Αυτές οι μέρες ισχύουν αντί για το εβδομαδιαίο ωράριο. Στο «Άγνωστο» το site λέει στον πελάτη να τηλεφωνήσει.</p>
        <ul class="days">${Object.keys(hours.special).sort().map((d) => dayHTML('special', d, dayName(d), d < now ? 'πέρασε' : '')).join('')}</ul>
        <form class="day-new" data-form="special"><label class="field"><span>Ημερομηνία</span><input type="date" name="date" min="${now}" required></label><button class="btn btn--sm" type="submit">Προσθήκη</button></form></section>
      <section class="group" aria-labelledby="hBiz"><h2 id="hBiz">Στοιχεία επιχείρησης</h2>
        <p class="hint">Εμφανίζονται στο κάτω μέρος του site. Όσα είναι κενά δεν εμφανίζονται.</p>
        ${field('legalName', 'Επωνυμία', 'maxlength="100"')}
        <div class="two">${field('vat', 'ΑΦΜ', 'inputmode="numeric" maxlength="12"')}${field('gemi', 'Αριθμός ΓΕΜΗ', 'inputmode="numeric" maxlength="16"')}</div>
        ${field('email', 'Email', 'type="email" maxlength="100"')}
        <label class="field"><span>Σημείωση για τις τιμές</span><textarea data-shop="priceNote" rows="2" maxlength="200">${esc(shop.priceNote || '')}</textarea></label></section>
      <section class="group" aria-labelledby="hOld"><h2 id="hOld">Προηγούμενες εκδόσεις</h2>
        <p class="hint">Αν κάτι δημοσιεύτηκε κατά λάθος, φέρε πίσω το μενού όπως ήταν πριν. Θα δεις πρώτα τι αλλάζει.</p>
        <button type="button" class="btn btn--sm" data-act="history">Δες τις εκδόσεις</button></section>`;
  }
  // redraw the tab and put the cursor back on the control that was used
  function shopChanged(focus) { changed(); const el = focus && $(focus, $('#shop')); if (el) el.focus(); }
  const dayAt = (el) => { const li = el.closest('[data-where]'), { where, key } = li.dataset; return { days: S.data.hours[where], key, where, sel: `[data-where="${where}"][data-key="${key}"]` }; };
  function shopField(t) {
    const k = t.dataset.shop, v = t.value.trim().replace(/\s+/g, ' ');
    const digits = v.replace(/\D/g, ''), afm = [...digits].slice(0, 8).reduce((sum, d, i) => sum + d * 2 ** (8 - i), 0) % 11 % 10;
    const bad = !v ? '' : k === 'vat' && (digits.length !== 9 || afm !== Number(digits[8])) ? 'Αυτό το ΑΦΜ δεν είναι σωστό. Έλεγξε τα 9 ψηφία.'
      : k === 'gemi' && !/^\d{6,15}$/.test(digits) ? 'Ο αριθμός ΓΕΜΗ έχει μόνο ψηφία.' : k === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? 'Αυτό δεν μοιάζει με email.' : '';
    if (bad) toast(bad, 'bad'); else S.data.shop[k] = k === 'vat' || k === 'gemi' ? digits : v;
    t.value = S.data.shop[k] || '';
    changed(false);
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
            <label class="field"><span>Κατάταξη</span><select name="rarity">${[['common', '● Classic'], ['rare', '◆ Signature'], ['legendary', '★ Δημοφιλές']].map(([v, l]) => `<option value="${v}" ${v === (p.rarity || 'common') ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
            <label class="field"><span>Σήμα <em>προαιρετικό</em></span><input name="badge" value="${esc(p.badge || '')}" maxlength="10" placeholder="π.χ. NEW"></label>
          </div>
          <fieldset class="ticks" id="edAllergens"><legend>Αλλεργιογόνα</legend>
            <label class="tick-line"><input type="checkbox" name="alKnown" ${p.allergens ? 'checked' : ''}><b>Τα έχει επιβεβαιώσει το κατάστημα</b></label>
            ${Object.entries(ALLERGENS).map(([k, l]) => `<label><input type="checkbox" name="al" value="${k}" ${(p.allergens || []).includes(k) ? 'checked' : ''} ${p.allergens ? '' : 'disabled'}><span>${l}</span></label>`).join('')}
            <small>Όσο δεν είναι επιβεβαιωμένα, το site λέει στον πελάτη να ρωτήσει πριν παραγγείλει. Αν τα επιβεβαιώσεις χωρίς να διαλέξεις κανένα, το site γράφει ότι δεν έχει κανένα από τα 14.</small></fieldset>
          <label class="field"><span>Κατάσταση</span><select name="state">${stateOptions(p)}</select></label>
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
    ['name', 'price'].forEach((k) => $('#edForm').elements[k].setAttribute('aria-describedby', 'edError'));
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
    if (f.alKnown.checked) out.allergens = $$('[name="al"]:checked', editor).map((x) => x.value);
    setState(out, f.state.value);
    // keep fields this form does not know about
    Object.keys(p).forEach((k) => { if (!(k in out) && !(k in LABEL)) out[k] = p[k]; });
    return out;
  }
  function renderPreview() {
    const p = readForm();
    $('#preview').innerHTML = `<article class="pcard is-${stateOf(p)}"><div class="pcard-art">${Art.render(p.art)}${p.soldOut || p.badge ? `<i>${p.soldOut ? 'Εξαντλήθηκε' : esc(p.badge)}</i>` : ''}<b>${p.price === null ? '–' : eur(p.price)}</b></div>
      <h3>${esc(p.name || 'Όνομα προϊόντος')}</h3><p>${esc(p.desc)}</p><ul>${p.tags.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></article>`;
  }
  function saveEditor() {
    const p = readForm(), err = $('#edError'), m = S.data.menu, fields = $('#edForm').elements;
    const bad = !p.name ? ['name', 'Γράψε ένα όνομα.'] : p.price === null ? ['price', 'Γράψε μια τιμή, π.χ. 7,80.'] : null;
    ['name', 'price'].forEach((k) => fields[k].setAttribute('aria-invalid', !!bad && bad[0] === k));
    err.hidden = !bad;
    if (bad) { err.textContent = bad[1]; fields[bad[0]].focus(); return; }
    const twin = m.find((x) => x.id !== p.id && plain(x.name) === plain(p.name));
    if (twin && !window.confirm(`Υπάρχει ήδη προϊόν με όνομα «${twin.name}». Να μπει κι άλλο με το ίδιο όνομα;`)) { fields.name.focus(); return; }
    if (!ed.orig) {
      p.id = newId(p.name, [...m, ...S.base.menu].map((x) => x.id));
      insertInCat(m, p);
      // show the new product instead of a filtered list that may not contain it
      S.q = ''; $('#q').value = '';
      if (S.cat !== 'all') S.cat = p.cat;
    } else {
      const i = m.findIndex((x) => x.id === p.id);
      if (p.cat === ed.orig.cat) m[i] = p; else { m.splice(i, 1); insertInCat(m, p); }
    }
    closeEditor(); changed(); focusRow(p.id);
  }
  function closeEditor() { ed = null; editor.close(); }
  function focusRow(id, control = '.row-name') { const el = $(`.row[data-id="${id}"] ${control}`); if (el) el.focus(); }
  const mayClose = () => !ed || !ed.dirty || window.confirm('Να κλείσει χωρίς να κρατηθούν οι αλλαγές σου σε αυτό το προϊόν;');

  editor.addEventListener('cancel', (e) => { e.preventDefault(); if (mayClose()) closeEditor(); });
  // Browsers let a repeated Esc through without asking. The form is still here, so show it again.
  editor.addEventListener('close', () => { if (ed && ed.dirty) editor.showModal(); else ed = null; });
  editor.addEventListener('input', (e) => {
    const t = e.target;
    ed.dirty = true;
    $('#edError').hidden = true;
    if (t.name === 'name' || t.name === 'price') t.removeAttribute('aria-invalid');
    if (t.name === 'alKnown') $$('[name="al"]', editor).forEach((x) => { x.disabled = !t.checked; if (!t.checked) x.checked = false; });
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
      <div class="sheet-body sheet-body--one"><ul class="diff">${list.map((c) => `<li class="diff--${c.t}"><b>${KIND[c.t][0]}</b><span>${esc(c.text)}${c.warn ? `<small>Από την αρχική σελίδα φεύγει και ${c.warn}.</small>` : ''}${(c.more || []).map((x) => `<em>${esc(x)}</em>`).join('')}${c.check ? `<small class="check">⚠ ${esc(c.check)}</small>` : ''}</span></li>`).join('')}</ul>
      ${list.some((c) => c.check) ? '<label class="confirm"><input type="checkbox" id="rvOk"> <span>Έλεγξα όσα έχουν ⚠ και είναι σωστά</span></label>' : ''}</div>
      <p class="error" id="rvError" role="alert" hidden></p>
      <footer class="sheet-foot"><span class="grow"></span><button type="button" class="btn btn--sm" data-act="rv-close">Όχι ακόμα</button><button type="button" class="btn btn--main" data-act="publish">Δημοσίευση στο site</button></footer>`;
    if (!review.open) review.showModal();
  }
  function showFault(msg) {
    const el = $('#rvError', review);
    if (review.open && el) { el.textContent = msg; el.hidden = false; } else toast(msg, 'bad');
  }
  async function publish(btn) {
    if (S.busy) return;
    const tick = $('#rvOk', review);
    if (tick && !tick.checked) { showFault('Έλεγξε πρώτα όσα έχουν ⚠ και βάλε το τικ.'); tick.focus(); return; }
    S.busy = true; btn.disabled = true; btn.textContent = 'Δημοσιεύεται…';
    const text = serialize(S.data), sent = clone(S.data);
    const message = `Update menu from the admin panel\n\n${changes().map((c) => `- ${KIND[c.t][1]}: ${c.text}`).join('\n')}`;
    try {
      const r = await gh(`/contents/${REPO.file}`, { method: 'PUT', body: { message, content: toB64(utf8(text)), sha: S.sha, branch: REPO.branch } });
      S.sha = r.content.sha; S.base = sent; S.broken = '';
      review.close(); changed(); renderNotice(); $('#panelTitle').focus();
      waitLive(text);
    } catch (e) {
      let msg = e.message;
      if (e.stale) {
        try {
          const remote = await fetchRemote();
          rebase(remote.data); S.sha = remote.sha; S.broken = ''; changed(); renderNotice();
          msg = 'Στο μεταξύ δημοσιεύτηκαν άλλες αλλαγές. Τις ένωσα με τις δικές σου. Έλεγξε τη λίστα και πάτα ξανά «Δημοσίευση».';
          openReview();
          if (!changes().length) review.close();
        } catch (e2) { msg = e2.message; }
      }
      showFault(msg);
      const b = $('[data-act="publish"]', review);
      if (b) { b.disabled = false; b.textContent = 'Δημοσίευση στο site'; }
    } finally { S.busy = false; }
  }
  // GitHub Pages needs a minute to rebuild; watch the public file until it matches what was sent.
  async function waitLive(text) {
    toast('Αποθηκεύτηκε. Το site ενημερώνεται σε 1–2 λεπτά.', 'good');
    const turn = ++S.watch;
    for (let i = 0; i < 48; i++) {
      await new Promise((r) => setTimeout(r, 5000));
      if (turn !== S.watch) return; // published again, that one is watched now
      try {
        const live = await (await fetch(`../${REPO.file}?t=${Date.now()}`, { cache: 'no-store' })).text();
        if (live === text) { toast('Οι αλλαγές είναι στο site. Όσοι το είχαν ήδη ανοιχτό μπορεί να τις δουν σε έως 10 λεπτά.', 'good'); return; }
      } catch { /* offline, try again */ }
    }
    toast('Οι αλλαγές αποθηκεύτηκαν, αλλά το site δεν έχει ενημερωθεί μετά από 4 λεπτά. Μην τις ξανακάνεις.', 'bad', ['Δες τι έγινε στο GitHub', `https://github.com/${REPO.owner}/${REPO.name}/actions`]);
  }

  /* ------------------------------------------------------------------ earlier versions */
  const past = $('#history');
  async function openHistory() {
    past.innerHTML = `<header class="sheet-head"><h2 id="hsTitle">Προηγούμενες εκδόσεις</h2><button type="button" class="ico" data-act="hs-close" aria-label="Κλείσιμο">✕</button></header>
      <div class="sheet-body sheet-body--one"><p id="hsText" role="status">Φορτώνει…</p><ul class="diff" id="hsList"></ul></div>`;
    past.showModal();
    try {
      const list = await versions();
      $('#hsText').textContent = list.length > 1 ? 'Διάλεξε ποια έκδοση να έρθει πίσω. Τίποτα δεν αλλάζει στο site πριν πατήσεις «Δημοσίευση».' : 'Δεν υπάρχει προηγούμενη έκδοση.';
      $('#hsList').innerHTML = list.map((v, i) => {
        const at = when(v.commit.committer.date), text = v.commit.message.split('\n').filter((l) => l.startsWith('- ')).map((l) => l.replace(/^- (Add|Edit|Remove): /, ''));
        return `<li><b>${esc(at)}</b><span>${text.slice(0, 4).map((l) => `<em>${esc(l)}</em>`).join('') || '<em>Αλλαγή εκτός διαχείρισης</em>'}${text.length > 4 ? `<em>και άλλες ${text.length - 4}</em>` : ''}
          ${i ? `<button type="button" class="btn btn--sm" data-act="restore" data-version="${esc(v.sha)}" aria-label="Επαναφορά: ${esc(at)}">Επαναφορά</button>` : '<small>Αυτή είναι τώρα στο site</small>'}</span></li>`;
      }).join('');
    } catch (e) { $('#hsText').textContent = e.message; }
  }
  async function restore(btn) {
    if (changes().some((c) => !c.fixed) && !window.confirm('Οι αλλαγές που δεν έχεις δημοσιεύσει θα χαθούν. Να συνεχίσω;')) return;
    btn.disabled = true;
    try {
      const old = await readVersion(btn.dataset.version);
      // versions from before the hours moved into this file keep today's hours and details
      if (!Object.keys(old.shop).length) { old.shop = clone(S.base.shop); old.hours = clone(S.base.hours); }
      S.data = old;
      past.close(); changed();
      if (changes().length) openReview(); else toast('Αυτή η έκδοση είναι ίδια με αυτή που είναι στο site.');
    } catch (e) { btn.disabled = false; $('#hsText').textContent = e.status === undefined ? 'Αυτή η έκδοση δεν διαβάζεται. Διάλεξε άλλη.' : e.message; }
  }

  /* ------------------------------------------------------------------ events */
  const ACTS = {
    tab: (b) => { S.tab = b.dataset.tab; renderAll(); scrollTo(0, 0); },
    cat: (b) => { S.cat = b.dataset.cat; renderMenu(); $(`#cats [data-cat="${S.cat}"]`).focus(); },
    new: () => openEditor(),
    edit: (b, id) => openEditor(id),
    del: (b, id) => { const next = b.closest('.row').nextElementSibling?.dataset.id; if (removeProduct(id)) { if ($(`.row[data-id="${id}"]`)) focusRow(id, '[data-act="undel"]'); else if (next) focusRow(next); } },
    undel: (b, id) => { restoreProduct(id); focusRow(id); },
    up: (b, id) => move(id, -1),
    down: (b, id) => move(id, 1),
    reset: () => {
      if (!window.confirm('Να αναιρεθούν όλες οι αλλαγές που δεν έχουν δημοσιευτεί;')) return;
      S.data = clone(S.base); changed(); $('#panelTitle').focus();
    },
    review: openReview,
    publish,
    'rv-close': () => { if (!S.busy) review.close(); },
    'ed-close': () => { if (mayClose()) closeEditor(); },
    'ed-del': () => { const { id } = ed.p; if (removeProduct(id)) { closeEditor(); focusRow(id, '[data-act="undel"]'); } },
    history: openHistory,
    restore,
    'hs-close': () => past.close(),
    'ed-copy': () => { if (mayClose()) openEditor(ed.p.id, true); },
    'choice-del': (b) => {
      const { gid } = b.closest('[data-gid]').dataset, { g, c } = choiceOf(b), i = g.choices.indexOf(c);
      g.choices.splice(i, 1); changed();
      const box = $(`.group[data-gid="${gid}"]`), left = $$('[data-act="choice-del"]', box);
      (left[Math.min(i, left.length - 1)] || $('.choice-new input', box)).focus();
    },
    'group-del': (b) => { delete S.data.options[b.closest('[data-gid]').dataset.gid]; changed(); $('.group--new input').focus(); },
    today: () => {
      const { now, usual, list } = todayHours(), { special } = S.data.hours, planned = S.base.hours.special[now];
      if (!list || list.length) special[now] = [];
      else if (planned?.length) special[now] = clone(planned);
      else if (usual.length) delete special[now];
      else special[now] = [['16:00', '00:00']]; // normally closed on this weekday
      shopChanged('[data-act="today"]');
    },
    'span-add': (b) => { const { days, key, sel } = dayAt(b), [[o, c]] = days[key]; days[key] = [[o, '15:00'], ['16:00', c]]; shopChanged(`${sel} [data-time="0-1"]`); },
    'span-del': (b) => { const { days, key, sel } = dayAt(b); days[key].splice(Number(b.dataset.i), 1); shopChanged(`${sel} [data-mode]`); },
    'special-del': (b) => { const { days, key } = dayAt(b); delete days[key]; shopChanged('.day-new input'); },
    logout: () => { S.token = ''; location.reload(); },
    forget: () => {
      if (!window.confirm(`Το κλειδί${store.get(DRAFT_STORE) ? ' και οι αλλαγές που δεν έχεις δημοσιεύσει' : ''} θα σβηστούν από αυτόν τον browser. Να συνεχίσω;`)) return;
      store.del(KEY_STORE); store.del(DRAFT_STORE); showGate(); $('#revoke').hidden = false;
    },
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
    if (!b || b.disabled) return;
    ACTS[b.dataset.act](b, b.closest('[data-id]')?.dataset.id);
  });
  $('#list').addEventListener('change', (e) => {
    if (!e.target.matches('[data-state]')) return;
    const { id } = e.target.closest('[data-id]').dataset;
    setState(S.data.menu.find((x) => x.id === id), e.target.value);
    changed(); focusRow(id, '[data-state]');
  });
  $('#shop').addEventListener('change', (e) => {
    const t = e.target;
    if (t.dataset.shop) { shopField(t); return; }
    if (!t.matches('[data-mode], [data-time]')) return;
    const { days, key, sel } = dayAt(t);
    if (t.matches('[data-mode]')) {
      days[key] = t.value === 'open' ? [['13:00', '00:00']] : t.value === 'closed' ? [] : null;
      shopChanged(`${sel} [data-mode]`); return;
    }
    const [i, j] = t.dataset.time.split('-').map(Number);
    const time = parseTime(t.value);
    if (time) days[key][i][j] = time; else toast('Η ώρα δεν είναι σωστή. Γράψε π.χ. 16:00.', 'bad');
    t.value = days[key][i][j];
    // a redraw while the time is being typed would lose the next key press, so only the warning and the top line change
    changed(false);
    $('#nowHours').textContent = spans(todayHours().list);
    const li = t.closest('li'), fault = hoursFault(days[key]);
    $$('.error', li).forEach((x) => x.remove());
    if (fault) li.append(Object.assign(document.createElement('p'), { className: 'error', textContent: fault }));
  });
  $('#shop').addEventListener('submit', (e) => {
    e.preventDefault();
    const d = e.target.elements.date.value, { special } = S.data.hours;
    if (!DATE.test(d)) return;
    if (!has(special, d)) special[d] = [];
    shopChanged(`[data-key="${d}"] [data-mode]`);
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
    $('#panel').hidden = true; $('#gate').hidden = false; $('#gateError').hidden = true; $('#revoke').hidden = true;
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
      if (pass && (pass.length < 12 || /^(\d+|(.)\2+)$/.test(pass))) throw new Error('Ο κωδικός θέλει τουλάχιστον 12 χαρακτήρες και όχι μόνο αριθμούς. Μια μικρή φράση είναι ό,τι πρέπει.');
      await connect(token);
      if (pass && !(await lockToken(token, pass))) toast('Ο browser δεν άφησε να αποθηκευτεί το κλειδί. Θα το χρειαστείς ξανά.', 'bad');
      renderNotice();
    });
  });

  const params = new URLSearchParams({ name: 'Only Buns admin', description: `Product changes from the admin panel of ${REPO.name}`, target_name: REPO.owner, expires_in: String(KEY_DAYS), contents: 'write' });
  $('#tokenLink').href = `https://github.com/settings/personal-access-tokens/new?${params}`;
  $('#keysLink').href = KEYS_PAGE;
  $('[data-owner]').textContent = REPO.owner;
  $('[data-repo]').textContent = REPO.name;
  showGate();
})();
