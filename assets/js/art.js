/* ==========================================================================
   Only Buns — sticker illustration engine
   Every product visual is a small inline SVG built from a recipe in
   products.js (art: { kind, ...options }). Flat fills + thick ink outline.
   ========================================================================== */
(function () {
  const INK = '#140C08';
  const PAPER = '#FFF4E0';
  const BUN = '#EBA24F';
  const BUN_CUT = '#F8D9A0';
  const CHEDDAR = '#FFB81C';
  const PATTY = '#6B3A1E';
  let uidCounter = 0;
  const uid = (p) => `${p}-${(++uidCounter).toString(36)}`;
  const f1 = (n) => Math.round(n * 10) / 10;

  const isDark = (hex) => {
    if (!hex || hex[0] !== '#') return false;
    const n = parseInt(hex.slice(1), 16);
    const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    return (0.299 * r + 0.587 * g + 0.114 * b) < 110;
  };

  /* ------------------------------------------------------------ primitives */
  function face(x, y, s = 1, dark = false) {
    const c = dark ? PAPER : INK;
    return `<g class="face" transform="translate(${x} ${y}) scale(${s})">
      <g class="eyes">
        <ellipse cx="-11" cy="0" rx="3.8" ry="5.2" fill="${c}"/>
        <ellipse cx="11" cy="0" rx="3.8" ry="5.2" fill="${c}"/>
        <circle cx="-10" cy="-2" r="1.4" fill="${dark ? INK : '#fff'}"/>
        <circle cx="12" cy="-2" r="1.4" fill="${dark ? INK : '#fff'}"/>
      </g>
      <ellipse cx="-20" cy="8" rx="5" ry="3" fill="#FF7F7F" opacity=".75"/>
      <ellipse cx="20" cy="8" rx="5" ry="3" fill="#FF7F7F" opacity=".75"/>
      <path d="M-6 6 Q0 13 6 6" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"/>
    </g>`;
  }

  const SPARKLE_D = 'M12 0 C13 7 17 11 24 12 C17 13 13 17 12 24 C11 17 7 13 0 12 C7 11 11 7 12 0Z';
  function sparkle(x, y, s = 1, fill = '#fff') {
    return `<path d="${SPARKLE_D}" transform="translate(${x} ${y}) scale(${s}) translate(-12 -12)" fill="${fill}" stroke="${INK}" stroke-width="${2.4 / s}" stroke-linejoin="round"/>`;
  }

  function straw(x1, y1, x2, y2, c) {
    const l = `x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke-linecap="round"`;
    return `<line ${l} stroke="${INK}" stroke-width="14"/>
      <line ${l} stroke="${c}" stroke-width="8"/>
      <line ${l} stroke="#fff" stroke-width="8" stroke-dasharray="4 8" opacity=".55"/>`;
  }

  // Band that sits on top of something and drips down. drips: [[x, len], ...] sorted high→low x
  function dripPath(xL, xR, y, drips, lift = 14) {
    let d = `M${xL} ${y} C${xL} ${y - lift} ${xR} ${y - lift} ${xR} ${y} L${xR} ${y + 6}`;
    drips.forEach(([x, len]) => {
      d += ` L${x + 5} ${y + 6} L${x + 5} ${y + 6 + len} a5 5 0 0 1 -10 0 L${x - 5} ${y + 6}`;
    });
    return d + ` L${xL} ${y + 6} Z`;
  }

  // Smooth closed outline through points (midpoint quadratic smoothing)
  function blob(pts) {
    const n = pts.length;
    const mid = (a, b) => `${f1((a[0] + b[0]) / 2)} ${f1((a[1] + b[1]) / 2)}`;
    let d = `M${mid(pts[n - 1], pts[0])}`;
    for (let i = 0; i < n; i++) d += ` Q${f1(pts[i][0])} ${f1(pts[i][1])} ${mid(pts[i], pts[(i + 1) % n])}`;
    return d + 'Z';
  }
  // Points around a stadium shape with a deterministic wobble — lacy smash edges, crumbed coatings
  const JIT = [0.2, -0.9, 0.8, -0.3, 1, -0.7, 0.4, 0.9, -1, 0.1, 0.6, -0.5];
  function slab(x1, x2, top, bot, step, jit, seed = 0) {
    let k = seed;
    const j = () => JIT[(k++) % JIT.length] * jit;
    const r = (bot - top) / 2, cy = (top + bot) / 2;
    const pts = [];
    for (let x = x1 + r; x <= x2 - r + 0.1; x += step) pts.push([x, top + j()]);
    [-50, 0, 50].forEach((a) => { const t = a * Math.PI / 180, rr = r + j(); pts.push([x2 - r + Math.cos(t) * rr, cy + Math.sin(t) * rr]); });
    for (let x = x2 - r; x >= x1 + r - 0.1; x -= step) pts.push([x, bot + j() * 0.6]);
    [130, 180, 230].forEach((a) => { const t = a * Math.PI / 180, rr = r + j(); pts.push([x1 + r + Math.cos(t) * rr, cy + Math.sin(t) * rr]); });
    return blob(pts);
  }
  // Closed ring (with a real hole) — onion rings, jalapeño slices
  function ring(rx, ry, inner = 0.5) {
    const e = (a, b) => `M${-a} 0 a${a} ${b} 0 1 0 ${2 * a} 0 a${a} ${b} 0 1 0 ${-2 * a} 0 Z`;
    return e(rx, ry) + ' ' + e(rx * inner, ry * inner * 0.85);
  }

  function strawberry(x, y, r = 1, rot = 0) {
    return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${r})">
      <path d="M0 18 C-16 8 -16 -8 -10 -12 C-4 -15 4 -15 10 -12 C16 -8 16 8 0 18Z" fill="#FF3B5C" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
      <g fill="#FFE8A3"><circle cx="-5" cy="-3" r="1.4"/><circle cx="4" cy="-5" r="1.4"/><circle cx="0" cy="4" r="1.4"/><circle cx="-6" cy="6" r="1.2"/><circle cx="6" cy="4" r="1.2"/></g>
      <path d="M-9 -12 L-4 -18 L0 -13 L4 -18 L9 -12 Z" fill="#6CCB4E" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
    </g>`;
  }

  function cookie(x, y, r = 16) {
    return `<g transform="translate(${x} ${y})">
      <circle r="${r}" fill="#2B1E1E" stroke="${INK}" stroke-width="3"/>
      <rect x="${-r}" y="-3" width="${2 * r}" height="6" fill="#FFF4E0" opacity=".95"/>
      <circle r="${r}" fill="none" stroke="${INK}" stroke-width="3"/>
      <circle cx="-5" cy="-8" r="1.6" fill="#4A3838"/><circle cx="6" cy="8" r="1.6" fill="#4A3838"/>
    </g>`;
  }

  function checker(id, size = 14, c = '#E63326') {
    const h = size / 2;
    return `<pattern id="${id}" width="${size}" height="${size}" patternUnits="userSpaceOnUse"><rect width="${size}" height="${size}" fill="${PAPER}"/><path d="M0 0h${h}v${h}H0zM${h} ${h}h${h}v${h}H${h}z" fill="${c}"/></pattern>`;
  }

  // Sesame seeds on a bun dome: [dx, dy, rot] relative to the dome's base centre
  function seeds(cx, base, list, s = 1) {
    return `<g fill="${PAPER}" stroke="${INK}" stroke-width="${1.6 / s}">${list.map(([dx, dy, r]) =>
      `<ellipse cx="${f1(cx + dx * s)}" cy="${f1(base + dy * s)}" rx="${4.2 * s}" ry="${2.3 * s}" transform="rotate(${r} ${f1(cx + dx * s)} ${f1(base + dy * s)})"/>`).join('')}</g>`;
  }
  const SEEDS_SM = [[-44, -30, -25], [-24, -46, 15], [0, -52, -8], [24, -46, 25], [44, -30, -15], [-56, -14, 40], [56, -14, -40], [-34, -18, 5], [34, -18, -5]];

  /* ------------------------------------------------------------ burger pieces
     Each piece sits on surface y (its base) and returns { svg, h } where h is the
     height it adds to the stack. Pieces are drawn bottom → top. */
  const L = 32, RX = 168; // bun extents
  const P = {
    lettuce(y) {
      let d = `M${L - 6} ${y - 10} H${RX + 6} V${y - 3}`;
      for (let x = RX + 6; x > L - 6; x -= 12) d += ` q-6 9 -12 0`;
      return { h: 8, svg: `<path d="${d} Z" fill="#7BC043" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
        <path d="M${L + 14} ${y - 6} h14 M${L + 58} ${y - 7} h18 M${RX - 40} ${y - 6} h16" stroke="#B8E07A" stroke-width="2.5" stroke-linecap="round"/>` };
    },
    rocket(y) {
      let d = `M${L - 4} ${y}`;
      for (let x = L - 4, i = 0; x < RX + 4; x += 8, i++) d += ` l4 ${i % 2 ? -7 : -10} l4 ${i % 2 ? 6 : 9}`;
      return { h: 6, svg: `<path d="${d} L${RX + 4} ${y + 2} H${L - 4} Z" fill="#3F7F2A" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/>` };
    },
    slaw(y) {
      let d = `M${L - 2} ${y - 11} H${RX + 2} V${y - 3}`;
      for (let x = RX + 2; x > L - 2; x -= 14) d += ` q-7 8 -14 0`;
      const shreds = [[52, -7, '#9B59B6'], [74, -5, '#FF8A1F'], [98, -8, '#9B59B6'], [120, -5, '#FF8A1F'], [142, -7, '#9B59B6']]
        .map(([x, dy, c]) => `<path d="M${x} ${y + dy} l9 -2" stroke="${c}" stroke-width="2.6" stroke-linecap="round"/>`).join('');
      return { h: 9, svg: `<path d="${d} Z" fill="#F4EFD8" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>${shreds}` };
    },
    tomato(y) {
      const sl = (x1, x2) => `<rect x="${x1}" y="${y - 10}" width="${x2 - x1}" height="11" rx="5.5" fill="#E8412F" stroke="${INK}" stroke-width="3"/>
        <g fill="#FFC9B0"><circle cx="${x1 + 12}" cy="${y - 4.5}" r="1.6"/><circle cx="${(x1 + x2) / 2}" cy="${y - 5}" r="1.6"/><circle cx="${x2 - 12}" cy="${y - 4.5}" r="1.6"/></g>`;
      return { h: 8, svg: sl(L + 4, 99) + sl(101, RX - 4) };
    },
    pepper(y) {
      const st = (x, r, c) => `<path transform="translate(${x} ${y - 4}) rotate(${r})" d="M-26 0 q13 -8 26 0 t26 0 v6 q-13 -8 -26 0 t-26 0 Z" fill="${c}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>`;
      return { h: 6, svg: st(74, -4, '#D7302A') + st(126, 5, '#F2A516') };
    },
    patty(y, a, type = 'beef') {
      const thick = !!a.thick;
      if (type === 'halloumi') {
        const T = 13;
        let s = `<rect x="${L + 2}" y="${y - T}" width="${RX - L - 4}" height="${T}" rx="5" fill="#F6EBCB" stroke="${INK}" stroke-width="3.5"/>`;
        s += [52, 82, 112, 142].map((x) => `<path d="M${x} ${y - T + 3} l10 ${T - 6}" stroke="#B98A4E" stroke-width="3.5" stroke-linecap="round"/>`).join('');
        return { h: T - 1, svg: s };
      }
      if (type === 'shroom') {
        const T = 22;
        let s = `<path d="M${L - 2} ${y} Q${L - 2} ${y - T} 100 ${y - T - 2} Q${RX + 2} ${y - T} ${RX + 2} ${y} Z" fill="#7A5234" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>`;
        s += `<path d="M${L + 6} ${y - 2} H${RX - 6}" stroke="#C9A27E" stroke-width="3" stroke-dasharray="3 4"/>`;
        s += `<path d="M58 ${y - 12} Q72 ${y - 20} 92 ${y - 21}" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".35"/>`;
        return { h: T - 2, svg: s };
      }
      if (type === 'chicken') {
        const T = 21;
        const fill = a.hot ? '#D8572A' : '#E3A34D';
        let s = `<path d="${slab(L - 8, RX + 8, y - T, y, 9, 2.6, 3)}" fill="${fill}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>`;
        s += `<g fill="${a.hot ? '#9E2F14' : '#C47A2C'}">${[[48, -12], [66, -6], [86, -14], [104, -8], [124, -13], [142, -6], [156, -12]].map(([x, dy]) => `<circle cx="${x}" cy="${y + dy}" r="2"/>`).join('')}</g>`;
        s += `<path d="M${L + 4} ${y - T + 5} Q100 ${y - T} ${RX - 10} ${y - T + 5}" stroke="#fff" stroke-width="2.5" fill="none" opacity=".35" stroke-linecap="round"/>`;
        return { h: T - 2, svg: s };
      }
      const T = thick ? 26 : 17;
      const x1 = thick ? L - 2 : L - 10, x2 = thick ? RX + 2 : RX + 10;
      const fill = type === 'plant' ? '#7A3B2A' : PATTY;
      let s = `<path d="${slab(x1, x2, y - T, y, 10, thick ? 1.4 : 2.4, type === 'plant' ? 5 : 1)}" fill="${fill}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>`;
      s += `<path d="M${x1 + 12} ${y - T + 4} Q100 ${y - T - 1} ${x2 - 14} ${y - T + 4}" stroke="#9A5A30" stroke-width="3" fill="none" stroke-linecap="round"/>`;
      s += `<g fill="#3E1E0C">${[[50, -6], [72, -10], [96, -5], [118, -9], [140, -6]].map(([x, dy]) => `<ellipse cx="${x}" cy="${y + dy * T / 17}" rx="3.2" ry="1.6"/>`).join('')}</g>`;
      return { h: T - 2, svg: s };
    },
    cheese(y, color = CHEDDAR) {
      return { h: 2, svg: `<path d="${dripPath(L - 4, RX + 4, y + 1, [[RX - 12, 11], [124, 5], [86, 13], [L + 8, 7]], 3)}" fill="${color}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>` };
    },
    bacon(y) {
      const st = (x, r) => `<g transform="translate(${x} ${y - 5}) rotate(${r})"><path d="M-40 -4 q10 -8 20 0 t20 0 t20 0 t20 0 v10 q-10 -8 -20 0 t-20 0 t-20 0 t-20 0 Z" fill="#D9534F" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M-36 0 q10 -7 20 0 t20 0 t20 0" fill="none" stroke="#FFD0C2" stroke-width="2.5"/></g>`;
      return { h: 9, svg: st(72, -3) + st(128, 4) };
    },
    pickles(y) {
      return { h: 6, svg: [54, 86, 116, 146].map((x, i) => `<g transform="translate(${x} ${y - 4}) rotate(${i % 2 ? 6 : -6})"><ellipse rx="14" ry="5.2" fill="#7BC043" stroke="${INK}" stroke-width="2.6"/><ellipse rx="8.5" ry="2.4" fill="#B8E07A"/></g>`).join('') };
    },
    onion(y) {
      return { h: 5, svg: [66, 100, 134].map((x) => `<ellipse cx="${x}" cy="${y - 3}" rx="16" ry="4.5" fill="none" stroke="${INK}" stroke-width="6"/><ellipse cx="${x}" cy="${y - 3}" rx="16" ry="4.5" fill="none" stroke="#C77DD6" stroke-width="2.6"/>`).join('') };
    },
    jalapeno(y) {
      return { h: 7, svg: [54, 80, 106, 132, 154].map((x) => `<g transform="translate(${x} ${y - 4})"><path d="${ring(9, 5.5, 0.55)}" fill="#4E9A2E" fill-rule="evenodd" stroke="${INK}" stroke-width="2.4"/><circle cx="-1" r="1.3" fill="#F6F0C8"/><circle cx="2.5" cy="1" r="1.1" fill="#F6F0C8"/></g>`).join('') };
    },
    mushroom(y) {
      return { h: 8, svg: [58, 90, 120, 148].map((x, i) => `<g transform="translate(${x} ${y - 2}) rotate(${i % 2 ? 8 : -8})"><path d="M-13 0 Q-13 -12 0 -12 Q13 -12 13 0 Z M-4 0 V5 H4 V0" fill="#A77B56" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/></g>`).join('') };
    },
    fries(y) {
      const fr = (x, r) => `<rect x="${x - 30}" y="${y - 8}" width="60" height="8" rx="3" transform="rotate(${r} ${x} ${y - 4})" fill="#FFD34D" stroke="${INK}" stroke-width="2.4"/>`;
      return { h: 8, svg: fr(60, -8) + fr(140, 7) + fr(100, 2) + fr(78, 10) + fr(124, -6) };
    },
    egg(y) {
      return { h: 10, svg: `<path d="M${L + 4} ${y} C${L} ${y - 12} ${L + 30} ${y - 12} 84 ${y - 9} C96 ${y - 14} 110 ${y - 13} 120 ${y - 9} C150 ${y - 12} ${RX + 2} ${y - 10} ${RX - 4} ${y} Z" fill="#fff" stroke="${INK}" stroke-width="3"/>
        <path d="M86 ${y - 8} A14 12 0 0 1 114 ${y - 8} Z" fill="#FFB703" stroke="${INK}" stroke-width="3"/>` };
    },
    sauce(y, color) {
      return { h: 1, svg: `<path d="${dripPath(L + 2, RX - 2, y + 2, [[RX - 18, 12], [110, 7], [74, 16], [L + 14, 6]], 4)}" fill="${color}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>` };
    },
  };

  /* ------------------------------------------------------------ recipes */
  const R = {};

  R.burger = (a, withFace) => {
    const bun = a.bun || BUN;
    const n = a.n || 1;
    let y = 150;
    let s = '';
    // heel
    s += `<path d="M${L} ${y} H${RX} V${y + 10} Q${RX} ${y + 30} ${RX - 20} ${y + 30} H${L + 20} Q${L} ${y + 30} ${L} ${y + 10} Z" fill="${bun}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`;
    s += `<rect x="${L + 4}" y="${y + 2}" width="${RX - L - 8}" height="6" rx="3" fill="${BUN_CUT}"/>`;
    s += `<path d="M${RX - 12} ${y + 12} Q${RX - 14} ${y + 24} ${RX - 30} ${y + 26}" stroke="${INK}" stroke-width="6" fill="none" opacity=".12" stroke-linecap="round"/>`;
    const put = (piece, ...args) => { const r = piece(y, ...args); s += r.svg; y -= r.h; };
    (a.under || []).forEach((k) => P[k] && put(P[k]));
    for (let i = 0; i < n; i++) {
      put(P.patty, a, a.patty || 'beef');
      if (a.cheese) put(P.cheese, typeof a.cheese === 'string' ? a.cheese : CHEDDAR);
      if (i === 0 && n > 1 && (a.over || []).includes('bacon')) { put(P.bacon); }
    }
    (a.over || []).forEach((k) => { if (k === 'bacon' && n > 1) return; if (P[k]) put(P[k]); });
    if (a.sauce) put(P.sauce, a.sauce);
    // crown
    const b = y - 2;
    const top = b - 60;
    s += `<path d="M${L - 4} ${b} C${L - 4} ${b - 46} ${L + 24} ${top} 100 ${top} C${RX - 24} ${top} ${RX + 4} ${b - 46} ${RX + 4} ${b} Q${RX + 4} ${b + 8} ${RX - 4} ${b + 8} H${L + 4} Q${L - 4} ${b + 8} ${L - 4} ${b} Z" fill="${bun}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`;
    s += `<path d="M${RX - 8} ${b - 10} Q${RX - 12} ${b - 36} ${RX - 40} ${top + 8}" stroke="${INK}" stroke-width="9" fill="none" opacity=".1" stroke-linecap="round"/>`;
    s += `<path d="M${L + 16} ${b - 22} Q${L + 22} ${top + 14} 76 ${top + 6}" stroke="#fff" stroke-width="5" fill="none" opacity=".55" stroke-linecap="round"/>`;
    if (a.seeds) s += seeds(100, b, SEEDS_SM);
    let peak = top;
    if (a.flag) {
      s += `<line x1="112" y1="${top + 10}" x2="116" y2="${top - 26}" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>`;
      s += `<path d="M116 ${top - 26} L142 ${top - 19} L115 ${top - 10} Z" fill="${a.flag}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`;
      peak = top - 28;
    }
    if (withFace) s += face(100, b - 22, 0.9, isDark(bun));
    // fit + centre vertically inside the 200×200 box
    const bottom = 182;
    const H = bottom - peak;
    const k = Math.min(1, 176 / H);
    const newTop = (200 - H * k) / 2 + 1;
    return `<g transform="translate(100 ${f1(newTop)}) scale(${f1(k * 1000) / 1000}) translate(-100 ${f1(-peak)})">${s}</g>`;
  };

  R.fries = (a, withFace) => {
    const box = a.box || '#E63326';
    const fry = a.fry || '#FFD34D';
    let s = `<path d="M46 102 L54 58 Q100 44 146 58 L154 102 Z" fill="${box}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`;
    s += `<path d="M46 102 L54 58 Q100 44 146 58 L154 102 Z" fill="${INK}" opacity=".3"/>`;
    [[62, 42, -14], [136, 44, 16], [76, 26, -6], [122, 30, 10], [92, 18, 4], [108, 22, -3], [84, 40, 12], [116, 40, -10], [100, 32, 0]].forEach(([x, t, r]) => {
      s += `<rect x="${x - 6.5}" y="${t}" width="13" height="84" rx="4" transform="rotate(${r} ${x} ${t + 42})" fill="${fry}" stroke="${INK}" stroke-width="3"/>`;
    });
    if (a.topping === 'dirty') {
      const zig = 'M52 70 L66 58 L80 72 L96 54 L110 70 L126 56 L140 70 L150 62';
      s += `<path d="${zig}" fill="none" stroke="${INK}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>`;
      s += `<path d="${zig}" fill="none" stroke="${CHEDDAR}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`;
      s += `<g fill="#D9534F" stroke="${INK}" stroke-width="1.6">${[[70, 46, 20], [104, 40, -15], [126, 48, 35], [88, 60, 5]].map(([x, y, r]) => `<rect x="${x - 4}" y="${y - 3}" width="8" height="6" rx="1.5" transform="rotate(${r} ${x} ${y})"/>`).join('')}</g>`;
      s += [[114, 62], [78, 38]].map(([x, y]) => `<g transform="translate(${x} ${y})"><path d="${ring(6, 5, 0.5)}" fill="#4E9A2E" fill-rule="evenodd" stroke="${INK}" stroke-width="1.8"/></g>`).join('');
      s += `<g fill="#6CCB4E">${[[60, 56], [96, 34], [138, 54], [118, 36]].map(([x, y]) => `<rect x="${x}" y="${y}" width="6" height="2.6" rx="1.3"/>`).join('')}</g>`;
    } else if (a.topping === 'truffle') {
      s += `<g fill="#FFF7DE" stroke="${INK}" stroke-width="1.4">${[[66, 50], [88, 36], [110, 42], [132, 52], [98, 60], [76, 64], [122, 64]].map(([x, y], i) => `<path d="M${x} ${y} l6 -3 l3 5 l-6 3 Z" transform="rotate(${i * 40} ${x} ${y})"/>`).join('')}</g>`;
      s += `<g fill="#3F7F2A">${[[72, 44], [104, 32], [118, 56], [92, 52], [140, 44]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.2"/>`).join('')}</g>`;
    }
    s += `<path d="M38 96 Q100 124 162 96 L148 184 Q147 192 139 192 H61 Q53 192 52 184 Z" fill="${box}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`;
    s += `<path d="M44 108 Q100 134 156 108" stroke="${isDark(box) ? '#FFC526' : PAPER}" stroke-width="5" fill="none" stroke-linecap="round" opacity=".9"/>`;
    s += `<path d="M150 112 L140 188" stroke="${INK}" stroke-width="12" opacity=".1"/>`;
    if (withFace) s += face(100, 152, 0.95, isDark(box));
    return s;
  };

  function boat(id) {
    return `<defs>${checker(id)}</defs>
      <path d="M26 120 H174 L160 180 Q158 188 150 188 H50 Q42 188 40 180 Z" fill="url(#${id})" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
      <path d="M156 126 L146 184" stroke="${INK}" stroke-width="10" opacity=".12"/>`;
  }
  const boatRim = `<rect x="20" y="112" width="160" height="13" rx="6.5" fill="${PAPER}" stroke="${INK}" stroke-width="4"/>`;
  const boatFace = (withFace) => withFace ? `<ellipse cx="100" cy="154" rx="30" ry="20" fill="${PAPER}" stroke="${INK}" stroke-width="3"/>${face(100, 152, 0.72)}` : '';

  function dipCup(x, y, c) {
    return `<g transform="translate(${x} ${y})"><path d="M-17 -6 L-13 18 Q-12 22 -8 22 H8 Q12 22 13 18 L17 -6 Z" fill="${PAPER}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
      <ellipse cy="-6" rx="17" ry="6" fill="${c}" stroke="${INK}" stroke-width="3.5"/><ellipse cx="-5" cy="-7" rx="5" ry="1.8" fill="#fff" opacity=".45"/></g>`;
  }

  R.rings = (a, withFace) => {
    const id = uid('chk');
    let s = boat(id);
    const one = (x, y, rx, ry, r) => `<g transform="translate(${x} ${y}) rotate(${r})">
      <path d="${ring(rx, ry, 0.5)}" fill="#E6A548" fill-rule="evenodd" stroke="${INK}" stroke-width="3.5"/>
      <path d="M${-rx + 6} -4 Q${-rx / 2} ${-ry + 2} 0 ${-ry + 1}" stroke="#fff" stroke-width="3" fill="none" opacity=".4" stroke-linecap="round"/>
      <g fill="#C47A2C"><circle cx="${-rx * 0.7}" cy="4" r="1.8"/><circle cx="${rx * 0.72}" cy="-3" r="1.8"/><circle cx="${rx * 0.2}" cy="${ry * 0.72}" r="1.6"/><circle cx="${-rx * 0.3}" cy="${-ry * 0.74}" r="1.6"/></g></g>`;
    s += one(68, 104, 34, 22, -24) + one(132, 100, 34, 22, 20) + one(100, 74, 36, 23, -4);
    s += boatRim + boatFace(withFace);
    return s;
  };

  R.sticks = (a, withFace) => {
    const id = uid('chk');
    let s = boat(id);
    const stick = (x, y, r, w = 74) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="${-w / 2}" y="-9" width="${w}" height="18" rx="9" fill="#E6A548" stroke="${INK}" stroke-width="3.5"/>
      <g fill="#C47A2C"><circle cx="${-w / 4}" cy="-2" r="1.8"/><circle cx="0" cy="3" r="1.8"/><circle cx="${w / 4}" cy="-3" r="1.8"/></g></g>`;
    s += stick(62, 100, -28) + stick(140, 100, 26) + stick(100, 106, -4, 64);
    // one stick pulled apart: lower half in the boat, upper half lifted, cheese strands between
    const strands = ['M88 90 C86 76 94 66 98 52', 'M98 92 C100 78 104 66 108 54', 'M106 88 C112 76 114 66 118 56'];
    s += strands.map((d) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="7.5" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${PAPER}" stroke-width="3.5" stroke-linecap="round"/>`).join('');
    s += `<g transform="translate(96 96) rotate(-8)"><path d="M-22 -9 H10 Q16 -9 16 -3 L12 0 L16 3 Q16 9 10 9 H-22 A9 9 0 0 1 -22 -9 Z" fill="#E6A548" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/><circle cx="-12" cy="-1" r="1.8" fill="#C47A2C"/></g>`;
    s += `<g transform="translate(112 46) rotate(-24)"><path d="M22 -9 H-10 Q-16 -9 -16 -3 L-12 0 L-16 3 Q-16 9 -10 9 H22 A9 9 0 0 0 22 -9 Z" fill="#E6A548" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/><circle cx="10" cy="1" r="1.8" fill="#C47A2C"/></g>`;
    s += boatRim + dipCup(150, 150, a.dip || '#E63326') + boatFace(withFace);
    return s;
  };

  R.tenders = (a, withFace) => {
    const id = uid('chk');
    let s = boat(id);
    const t = (x, y, r, seed) => `<g transform="translate(${x} ${y}) rotate(${r})"><path d="${slab(-34, 34, -12, 12, 8, 2.4, seed)}" fill="#E3A34D" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
      <g fill="#C47A2C"><circle cx="-18" cy="-2" r="1.9"/><circle cx="-2" cy="4" r="1.9"/><circle cx="14" cy="-4" r="1.9"/><circle cx="24" cy="3" r="1.6"/></g>
      <path d="M-24 -6 Q-8 -11 10 -8" stroke="#fff" stroke-width="2.5" fill="none" opacity=".35" stroke-linecap="round"/></g>`;
    s += t(66, 100, -40, 1) + t(134, 98, 36, 4) + t(90, 84, -14, 7) + t(116, 80, 12, 2) + t(100, 104, 2, 9);
    s += boatRim + dipCup(150, 150, a.dip || '#F2C230') + boatFace(withFace);
    return s;
  };

  R.ice = (a, withFace) => {
    const id = uid('ice');
    const cup = 'M48 64 H152 L139 184 Q138 192 130 192 H70 Q62 192 61 184 Z';
    const liqTop = 76;
    let s = straw(124, 6, 108, 150, a.straw || '#E63326');
    s += `<defs><clipPath id="${id}"><path d="${cup}"/></clipPath></defs>`;
    s += `<path d="${cup}" fill="#fff" fill-opacity=".35"/>`;
    s += `<g clip-path="url(#${id})">`;
    s += `<path d="M40 ${liqTop} q15 -6 30 0 t30 0 t30 0 t30 0 V200 H40Z" fill="${a.liquid}"/>`;
    const cube = (x, y, r) => `<rect x="${x}" y="${y}" width="26" height="24" rx="6" transform="rotate(${r} ${x + 13} ${y + 12})" fill="#fff" fill-opacity=".42" stroke="${INK}" stroke-width="3"/>`;
    s += cube(66, liqTop + 4, -14) + cube(104, liqTop + 14, 12);
    s += `<g fill="#fff" opacity=".4"><circle cx="80" cy="${liqTop + 50}" r="3"/><circle cx="118" cy="${liqTop + 64}" r="2.5"/><circle cx="96" cy="${liqTop + 80}" r="2"/></g>`;
    s += `<rect x="124" y="60" width="40" height="140" fill="${INK}" opacity=".12"/></g>`;
    s += `<path d="M64 82 L71 172" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".6"/>`;
    s += `<path d="${cup}" fill="none" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`;
    s += `<rect x="42" y="56" width="116" height="14" rx="7" fill="${PAPER}" stroke="${INK}" stroke-width="4"/>`;
    if (a.fruit === 'lemon') {
      s += `<g transform="translate(150 56)"><circle r="19" fill="#FFE45C" stroke="${INK}" stroke-width="4"/><circle r="13" fill="#FFF6B8"/>
        <path d="M0 -13 V13 M-13 0 H13 M-9 -9 L9 9 M9 -9 L-9 9" stroke="#FFE45C" stroke-width="2.4"/><circle r="13" fill="none" stroke="${INK}" stroke-width="2" opacity=".4"/></g>`;
      s += `<path d="M44 52 C40 40 50 32 60 38 C58 48 52 54 44 52Z" fill="#6CCB4E" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`;
    }
    if (withFace) s += face(100, 156, 1, isDark(a.liquid));
    return s;
  };

  R.shake = (a, withFace) => {
    const id = uid('shk');
    const cup = 'M52 80 H148 L136 186 Q135 193 128 193 H72 Q65 193 64 186 Z';
    let s = straw(128, 2, 114, 80, a.straw || '#FFC526');
    s += `<defs><clipPath id="${id}"><path d="${cup}"/></clipPath></defs>`;
    s += `<g clip-path="url(#${id})"><rect x="40" y="76" width="120" height="130" fill="${a.liquid}"/>
      <path d="M60 84 q8 22 2 44 M84 84 q6 14 0 26 M120 84 q-6 18 0 36 M140 84 q-6 14 -2 30" fill="none" stroke="${a.drizzle}" stroke-width="5" stroke-linecap="round" opacity=".85"/>
      <rect x="122" y="76" width="40" height="130" fill="${INK}" opacity=".13"/></g>`;
    s += `<path d="M66 96 L73 176" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".5"/>`;
    s += `<path d="${cup}" fill="none" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`;
    s += `<path d="M46 84 C40 66 60 58 70 64 C70 46 92 38 102 48 C110 34 138 40 134 60 C152 58 160 78 154 84 Z" fill="#FFF7EA" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`;
    s += `<path d="M70 66 C78 72 92 72 100 66 M104 50 C110 56 122 56 128 50" fill="none" stroke="${INK}" stroke-width="2.5" stroke-linecap="round" opacity=".35"/>`;
    const zig = 'M60 76 L74 62 L88 76 L102 58 L116 74 L130 62 L144 76';
    s += `<path d="${zig}" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`;
    s += `<path d="${zig}" fill="none" stroke="${a.drizzle}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>`;
    switch (a.topper) {
      case 'sprinkles': {
        const cols = ['#FFC526', '#E63326', '#6CCB4E', '#FF9EC4', '#45D0C0'];
        [[70, 52, 20], [86, 44, -30], [100, 40, 50], [114, 46, 10], [126, 52, -40], [94, 54, 70], [110, 58, -10], [80, 62, 35]].forEach(([x, y, r], i) => {
          s += `<rect x="${x - 5}" y="${y - 2}" width="10" height="4.5" rx="2.2" transform="rotate(${r} ${x} ${y})" fill="${cols[i % cols.length]}" stroke="${INK}" stroke-width="1.6"/>`;
        });
        s += `<circle cx="100" cy="34" r="9" fill="#E63326" stroke="${INK}" stroke-width="3"/><circle cx="97" cy="31" r="2.5" fill="#fff" opacity=".7"/>`;
        break;
      }
      case 'cookie':
        s += cookie(112, 36, 16);
        s += `<g transform="translate(82 50) rotate(-30)"><path d="M-13 0 A13 13 0 0 1 13 0 Z" fill="#2B1E1E" stroke="${INK}" stroke-width="3"/></g>`;
        s += `<g fill="#2B1E1E"><rect x="94" y="58" width="5" height="5" rx="1"/><rect x="128" y="62" width="4" height="4" rx="1"/><rect x="70" y="66" width="4" height="4" rx="1"/></g>`;
        break;
      case 'strawberry':
        s += strawberry(100, 36, 1.3, 8) + strawberry(76, 56, 0.8, -26);
        break;
      case 'caramel':
        s += `<path d="M84 40 C84 26 116 26 116 40 C116 48 108 50 100 50 C92 50 84 48 84 40Z" fill="#C98A45" stroke="${INK}" stroke-width="3"/>`;
        s += `<g fill="#fff" stroke="${INK}" stroke-width="1.2"><rect x="92" y="34" width="4" height="4" transform="rotate(20 94 36)"/><rect x="104" y="36" width="3.5" height="3.5" transform="rotate(-15 105 37)"/><rect x="98" y="30" width="3" height="3"/></g>`;
        break;
    }
    if (withFace) s += face(100, 146, 1, isDark(a.liquid));
    return s;
  };

  R.beer = (a, withFace) => {
    const id = uid('beer');
    const glass = 'M54 62 H146 L136 184 Q135 192 127 192 H73 Q65 192 64 184 Z';
    let s = `<defs><clipPath id="${id}"><path d="${glass}"/></clipPath></defs>`;
    s += `<path d="${glass}" fill="#fff" fill-opacity=".35"/>`;
    s += `<g clip-path="url(#${id})"><rect x="40" y="70" width="120" height="130" fill="${a.liquid}"/>
      <g fill="#fff" opacity=".55"><circle cx="78" cy="118" r="3"/><circle cx="86" cy="150" r="2.4"/><circle cx="118" cy="104" r="2.6"/><circle cx="110" cy="136" r="2"/><circle cx="96" cy="170" r="2.8"/><circle cx="124" cy="160" r="2"/></g>
      <rect x="124" y="60" width="40" height="140" fill="${INK}" opacity=".13"/></g>`;
    s += `<path d="M66 92 L73 176" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".55"/>`;
    s += `<path d="${glass}" fill="none" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`;
    s += `<path d="M136 72 V94 a6 6 0 0 0 12 0 V72 Z" fill="#FFF7E6" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>`;
    s += `<path d="M48 78 C40 60 58 44 72 50 C78 34 100 30 110 42 C122 30 148 38 146 56 C158 58 160 76 150 80 Z" fill="#FFF7E6" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`;
    s += `<g fill="${INK}" opacity=".18"><circle cx="72" cy="66" r="3"/><circle cx="104" cy="54" r="3.4"/><circle cx="128" cy="66" r="2.6"/><circle cx="90" cy="70" r="2"/></g>`;
    if (withFace) s += face(100, 140, 1, isDark(a.liquid));
    return s;
  };

  // Takeaway bowl. mix: 'caesar' | 'slaw'
  R.salad = (a, withFace) => {
    const bowl = a.bowl || '#E63326';
    const leaf = (x, y, r, c, k = 1) => `<path transform="translate(${x} ${y}) rotate(${r}) scale(${k})" d="M0 26 C-20 14 -20 -14 0 -28 C20 -14 20 14 0 26 Z" fill="${c}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/><path transform="translate(${x} ${y}) rotate(${r}) scale(${k})" d="M0 18 V-16" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".45"/>`;
    let s = '';
    if (a.mix === 'slaw') {
      s += `<path d="M34 104 C30 74 52 62 66 66 C74 48 108 44 118 60 C140 50 172 74 166 104 Z" fill="#F4EFD8" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`;
      [[52, 90, 20, '#9B59B6'], [70, 76, -30, '#FF8A1F'], [88, 66, 15, '#6CCB4E'], [104, 78, -20, '#9B59B6'], [122, 72, 35, '#FF8A1F'], [138, 88, -15, '#9B59B6'], [82, 92, 10, '#E63326'], [116, 94, -35, '#6CCB4E'], [152, 96, 25, '#FF8A1F'], [60, 100, -10, '#E63326']].forEach(([x, y, r, c]) => {
        s += `<path transform="translate(${x} ${y}) rotate(${r})" d="M-11 0 q5.5 -6 11 0 t11 0" fill="none" stroke="${c}" stroke-width="4.5" stroke-linecap="round"/>`;
      });
    } else {
      s += leaf(50, 84, -42, '#6CCB4E') + leaf(150, 84, 42, '#6CCB4E') + leaf(76, 70, -18, '#7BC043', 1.1) + leaf(124, 70, 18, '#7BC043', 1.1) + leaf(100, 66, 0, '#8FD65A', 1.15);
      s += [[66, 92, -12], [104, 84, 10]].map(([x, y, r]) => `<rect x="${x - 17}" y="${y - 8}" width="34" height="15" rx="7" transform="rotate(${r} ${x} ${y})" fill="#E3A34D" stroke="${INK}" stroke-width="3.2"/>`).join('');
      s += [[134, 88, 14], [84, 74, -20], [122, 64, 30]].map(([x, y, r]) => `<rect x="${x - 7}" y="${y - 7}" width="14" height="14" rx="3" transform="rotate(${r} ${x} ${y})" fill="#F0C987" stroke="${INK}" stroke-width="2.8"/>`).join('');
      s += [[56, 78], [92, 96], [118, 96], [146, 98], [100, 62]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="#FFD34D" stroke="${INK}" stroke-width="2"/>`).join('');
      s += [[110, 74, 20], [74, 60, -25], [140, 72, 40]].map(([x, y, r]) => `<path transform="translate(${x} ${y}) rotate(${r})" d="M-9 0 l9 -5 l9 5 l-9 4 Z" fill="#FFF7DE" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>`).join('');
    }
    s += `<path d="M28 110 H172 C170 156 146 184 124 188 H76 C54 184 30 156 28 110 Z" fill="${bowl}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`;
    s += `<path d="M154 122 C150 152 134 172 118 178" stroke="${INK}" stroke-width="10" fill="none" opacity=".12" stroke-linecap="round"/>`;
    s += `<rect x="20" y="100" width="160" height="15" rx="7.5" fill="${PAPER}" stroke="${INK}" stroke-width="4"/>`;
    if (withFace) s += face(100, 146, 1, isDark(bowl));
    return s;
  };

  R.dip = (a, withFace) => {
    const c = a.color || CHEDDAR, label = a.label || '#E63326';
    let s = `<path d="M40 78 L54 170 Q56 182 68 182 H132 Q144 182 146 170 L160 78 Z" fill="${PAPER}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`;
    s += `<path d="M45 108 L52.5 158 H147.5 L155 108 Q100 126 45 108 Z" fill="${label}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>`;
    s += `<path d="M146 92 L134 176" stroke="${INK}" stroke-width="10" opacity=".1"/>`;
    s += `<ellipse cx="100" cy="76" rx="66" ry="22" fill="${PAPER}" stroke="${INK}" stroke-width="4"/>`;
    s += `<ellipse cx="100" cy="76" rx="54" ry="15" fill="${c}" stroke="${INK}" stroke-width="3.5"/>`;
    s += `<path d="M72 78 C76 66 98 64 108 71 C118 78 104 85 96 80 C91 77 96 73 101 74" fill="none" stroke="${isDark(c) ? '#fff' : INK}" stroke-width="3.5" stroke-linecap="round" opacity=".3"/>`;
    s += `<path d="M118 72 C116 48 126 32 116 20 C104 30 98 50 104 72 Z" fill="${c}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M110 62 C109 50 113 42 113 34" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".5"/>`;
    if (withFace) s += face(100, 134, 0.95, isDark(label));
    return s;
  };

  R.can = (a, withFace) => {
    const c = a.color || '#D7261E', acc = a.accent || PAPER, id = uid('can');
    const body = 'M58 38 H142 L150 54 V170 L140 186 H60 L50 170 V54 Z';
    let s = `<defs><clipPath id="${id}"><path d="${body}"/></clipPath></defs>`;
    s += `<path d="${body}" fill="${c}"/>`;
    s += `<g clip-path="url(#${id})"><path d="M40 96 C70 70 120 112 160 78 V100 C120 134 72 92 40 118 Z" fill="${acc}"/><rect x="130" y="30" width="30" height="170" fill="${INK}" opacity=".15"/>
      <rect x="40" y="30" width="120" height="24" fill="#D9DEE2"/><rect x="40" y="171" width="120" height="20" fill="#D9DEE2"/></g>`;
    s += `<path d="M50 54 H150 M50 170 H150" stroke="${INK}" stroke-width="3.5"/>`;
    s += `<path d="M64 64 V158" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".45"/>`;
    s += `<path d="${body}" fill="none" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`;
    s += `<ellipse cx="100" cy="37" rx="42" ry="10" fill="#EEF1F3" stroke="${INK}" stroke-width="4"/><path d="M92 36 q0 -7 12 -7 t12 7 q0 5 -12 5 t-12 -5 Z" fill="#B9C2C8" stroke="${INK}" stroke-width="2.6"/>`;
    s += `<g fill="#fff" stroke="${INK}" stroke-width="2"><path d="M138 128 q6 9 0 13 q-6 -4 0 -13 Z"/><path d="M80 66 q5 8 0 11 q-5 -3 0 -11 Z"/></g>`;
    if (withFace) s += face(100, 142, 1, isDark(c));
    return s;
  };

  R.bottle = (a, withFace) => {
    const id = uid('btl'), lab = a.label || '#D7261E';
    const body = 'M86 30 H114 V48 C114 62 142 68 142 92 V176 Q142 192 126 192 H74 Q58 192 58 176 V92 C58 68 86 62 86 48 Z';
    let s = `<defs><clipPath id="${id}"><path d="${body}"/></clipPath></defs>`;
    s += `<path d="${body}" fill="#EAF6FA"/><g clip-path="url(#${id})"><rect x="50" y="58" width="100" height="140" fill="${a.liquid}"/>
      <rect x="50" y="104" width="100" height="54" fill="${lab}"/><path d="M50 104 H150 M50 158 H150" stroke="${INK}" stroke-width="3.5"/>
      <rect x="124" y="30" width="30" height="170" fill="${INK}" opacity=".13"/></g>`;
    s += `<path d="M70 92 V98 M70 166 V176" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".6"/>`;
    s += `<path d="${body}" fill="none" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`;
    s += `<rect x="80" y="12" width="40" height="20" rx="5" fill="${a.cap || lab}" stroke="${INK}" stroke-width="4"/><path d="M90 16 V28 M100 16 V28 M110 16 V28" stroke="${INK}" stroke-width="2" opacity=".4"/>`;
    if (withFace) s += face(100, 128, 0.9, isDark(lab));
    return a.small ? `<g transform="translate(100 104) scale(.86) translate(-100 -100)">${s}</g>` : s;
  };

  // Two products side by side; the second one sits in front
  R.duo = (a, withFace) => {
    const [x, y] = a.items;
    const draw = (it, f) => recipeOf(it.kind === 'duo' ? '' : it.kind)(it, f);
    return `<g transform="translate(78 -2) scale(.6)">${draw(x, false)}</g><g transform="translate(-4 50) scale(.74)">${draw(y, withFace)}</g>`;
  };

  // Recipe values end up inside SVG markup, so anything but a colour, a keyword, a number or true/false is dropped.
  const SAFE = /^(#[0-9a-f]{3}|#[0-9a-f]{6}|[a-z0-9-]{1,20})$/i;
  function clean(v, depth = 0) {
    if (typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v))) return v;
    if (typeof v === 'string') return SAFE.test(v) ? v : undefined;
    if (!v || typeof v !== 'object' || depth > 3) return undefined;
    if (Array.isArray(v)) return v.map((x) => clean(x, depth + 1)).filter((x) => x !== undefined);
    const out = {};
    Object.keys(v).forEach((k) => { const c = clean(v[k], depth + 1); if (c !== undefined) out[k] = c; });
    return out;
  }
  const recipeOf = (kind) => (Object.prototype.hasOwnProperty.call(R, kind) ? R[kind] : R.burger);
  function render(art, opts = {}) {
    const withFace = opts.face !== false;
    const a = clean(art) || {};
    if (a.kind === 'duo' && !(Array.isArray(a.items) && a.items.length === 2)) a.kind = 'burger';
    return `<svg class="art" viewBox="0 0 200 200" aria-hidden="true" focusable="false">${recipeOf(a.kind)(a, withFace)}</svg>`;
  }

  /* ------------------------------------------------------------ scene pieces */
  function badgeRing(text, id) {
    return `<svg viewBox="0 0 200 200" aria-hidden="true" focusable="false">
      <defs><path id="${id}" d="M100 100 m-74 0 a74 74 0 1 1 148 0 a74 74 0 1 1 -148 0"/></defs>
      <circle cx="100" cy="100" r="96" fill="#FFC526" stroke="${INK}" stroke-width="4"/>
      <circle cx="100" cy="100" r="56" fill="${INK}"/>
      <text font-family="'JetBrains Mono', monospace" font-weight="700" font-size="15" letter-spacing="2.3" fill="${INK}">
        <textPath href="#${id}" startOffset="0" textLength="460" lengthAdjust="spacing">${text}</textPath>
      </text>
    </svg>`;
  }

  /* Layers for the "Anatomy of a boss" scene (viewBox 320×110, crown 320×160) */
  function stackLayer(kind, color) {
    const wrap = (inner, vb = '0 0 320 110') => `<svg viewBox="${vb}" aria-hidden="true" focusable="false">${inner}</svg>`;
    switch (kind) {
      case 'crown': {
        const b = 146;
        let s = `<line x1="176" y1="6" x2="170" y2="70" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>`;
        s += `<path d="M176 7 L220 18 L175 30 Z" fill="#E63326" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`;
        s += `<path d="M192 13 l3 5 l5 1 l-4 3 l1 5 l-5 -3 l-4 3 l1 -5 l-4 -3 l5 -1 Z" fill="#FFC526"/>`;
        s += `<path d="M16 ${b} C16 76 76 42 160 42 C244 42 304 76 304 ${b} Q304 ${b + 10} 292 ${b + 10} H28 Q16 ${b + 10} 16 ${b} Z" fill="${BUN}" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>`;
        s += `<path d="M288 ${b - 12} Q282 84 232 58" stroke="${INK}" stroke-width="14" fill="none" opacity=".1" stroke-linecap="round"/>`;
        s += `<path d="M44 ${b - 40} Q56 74 110 56" stroke="#fff" stroke-width="7" fill="none" opacity=".55" stroke-linecap="round"/>`;
        s += face(160, b - 42, 1.35);
        s += sparkle(24, 40, 0.9, '#FFC526') + sparkle(290, 30, 0.7, '#fff') + sparkle(250, 8, 0.5, '#FF9EC4');
        return wrap(s, '0 0 320 160');
      }
      case 'sauce':
        return wrap(`<path d="${dripPath(24, 296, 46, [[268, 26], [222, 14], [176, 34], [128, 18], [84, 30], [44, 12]], 18)}" fill="${color || '#FF8A3D'}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
          <path d="M70 36 Q160 22 250 34" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none" opacity=".4"/>
          <path d="M104 44 Q140 38 170 42" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".3"/>`);
      case 'pickles': {
        let s = [74, 160, 246].map((x) => `<ellipse cx="${x}" cy="52" rx="34" ry="9" fill="none" stroke="${INK}" stroke-width="10"/><ellipse cx="${x}" cy="52" rx="34" ry="9" fill="none" stroke="#C77DD6" stroke-width="5"/>`).join('');
        s += [38, 94, 142, 190, 232, 282].map((x, i) => `<g transform="translate(${x} ${58 + (i % 2 ? -3 : 3)}) rotate(${i % 2 ? 7 : -6})"><ellipse rx="26" ry="10" fill="#7BC043" stroke="${INK}" stroke-width="3.5"/><ellipse rx="17" ry="5" fill="#B8E07A"/><g fill="#F4F7D8"><circle cx="-8" r="1.6"/><circle cx="0" cy="-1" r="1.6"/><circle cx="8" r="1.6"/></g></g>`).join('');
        return wrap(s);
      }
      case 'onion':
        return wrap([60, 128, 194, 260].map((x, i) => `<g transform="rotate(${i % 2 ? 4 : -4} ${x} 54)"><ellipse cx="${x}" cy="54" rx="36" ry="10" fill="none" stroke="${INK}" stroke-width="11"/><ellipse cx="${x}" cy="54" rx="36" ry="10" fill="none" stroke="#E46FB4" stroke-width="5.5"/></g>`).join(''));
      case 'cheese':
        return wrap(`<path d="${dripPath(18, 302, 44, [[282, 30], [236, 16], [190, 38], [132, 20], [80, 32], [36, 14]], 6)}" fill="${CHEDDAR}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
          <path d="M40 42 H250" stroke="#FFE08A" stroke-width="4" stroke-linecap="round"/>`);
      case 'patty': {
        let s = `<path d="${slab(12, 308, 32, 78, 14, 3.4, 2)}" fill="${PATTY}" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>`;
        s += `<path d="M40 40 Q160 26 280 40" stroke="#9A5A30" stroke-width="5" fill="none" stroke-linecap="round"/>`;
        s += `<g fill="#3E1E0C">${[[54, 56], [92, 64], [130, 52], [168, 62], [206, 54], [246, 64], [276, 54], [112, 70], [190, 70]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="6" ry="2.6"/>`).join('')}</g>`;
        s += `<g fill="#8A4B26">${[[70, 46], [150, 44], [228, 46]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="14" ry="3"/>`).join('')}</g>`;
        return wrap(s);
      }
      case 'bacon': {
        const strip = (y, dx, c) => {
          let d = `M${24 + dx} ${y}`;
          for (let i = 0; i < 8; i++) d += ' q17 -12 34 0';
          d += ' v16';
          for (let i = 0; i < 8; i++) d += ' q-17 -12 -34 0';
          let fat = `M${28 + dx} ${y + 7}`;
          for (let i = 0; i < 7; i++) fat += ' q17 -10 34 0';
          return `<path d="${d} Z" fill="${c}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="${fat}" fill="none" stroke="#FFD0C2" stroke-width="4" stroke-linecap="round"/>`;
        };
        return wrap(strip(46, 0, '#C9443F') + strip(60, 14, '#D9534F'));
      }
      case 'lettuce': {
        let d = 'M14 46 H306 V58';
        for (let x = 306; x > 14; x -= 24.33) d += ' q-12.16 16 -24.33 0';
        let s = `<path d="${d} Z" fill="#7BC043" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`;
        s += `<path d="M40 54 h24 M96 56 h30 M168 54 h26 M232 56 h28" stroke="#B8E07A" stroke-width="4" stroke-linecap="round"/>`;
        s += [[80, 34, -3], [160, 30, 2], [240, 34, 4]].map(([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-44" y="-10" width="88" height="20" rx="10" fill="#E8412F" stroke="${INK}" stroke-width="4"/><g fill="#FFC9B0"><circle cx="-22" r="2.4"/><circle cx="0" cy="-1" r="2.4"/><circle cx="22" r="2.4"/></g><path d="M-30 -5 H10" stroke="#fff" stroke-width="3" opacity=".35" stroke-linecap="round"/></g>`).join('');
        return wrap(s);
      }
      case 'heel': {
        const id = uid('chk');
        let s = `<defs>${checker(id, 18)}</defs>`;
        s += `<path d="M4 62 L316 62 L300 104 H20 Z" fill="url(#${id})" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`;
        s += `<path d="M22 32 H298 V50 Q298 84 264 84 H56 Q22 84 22 50 Z" fill="${BUN}" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>`;
        s += `<rect x="28" y="35" width="264" height="9" rx="4.5" fill="${BUN_CUT}"/>`;
        s += `<path d="M282 54 Q280 76 250 80" stroke="${INK}" stroke-width="10" fill="none" opacity=".12" stroke-linecap="round"/>`;
        return wrap(s);
      }
      default: return wrap('');
    }
  }

  window.Art = { render, face, sparkle, badgeRing, stackLayer, SPARKLE_D, isDark };
})();
