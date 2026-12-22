/* Second Brain · Travel — interactive demo (vanilla JS).
   Port of the Claude Design handoff: overview → planet cover → department → focus → drawer, plus search.
   Runs on fictional data (data/second-brain-demo.js). Geometry and timings follow the handoff README. */
(function () {
  'use strict';
  var DATA = window.SB_DATA;
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var IMG = function (k) { return 'images/projects/second-brain/planet-' + k.toLowerCase() + '.png'; };
  var deptOf = function (id) { return id.split('/')[0].toUpperCase(); };

  // ---------- data ----------
  var byId = {};
  DATA.cats.forEach(function (c) { byId[c.id] = c; });
  var ANG = { DRA: 20, LYR: 92, ORI: 164, AUR: 236, CYG: 308 };
  var LAND = { AUR: 271, CYG: 313, DRA: 264, LYR: 323, ORI: 327 };
  var S = DATA.deps.map(function (d) {
    var top = DATA.cats.filter(function (c) { return c.d === d.k; }).sort(function (a, b) { return b.rn - a.rn; }).slice(0, 3).map(function (c) { return c.t; }).join(' · ');
    return Object.assign({}, d, { top: top, land: LAND[d.k] });
  });
  var N = S.length + 1;
  var totalCats = DATA.cats.length, totalRepos = DATA.deps.reduce(function (a, d) { return a + d.rc; }, 0);
  var tier = function (c) { return c.ln >= 6 ? 0 : c.ln >= 1 ? 1 : 2; };
  var orderCache = {};
  var orderFor = function (cd) {
    return orderCache[cd] || (orderCache[cd] = DATA.cats.filter(function (c) { return c.d === cd; }).sort(function (a, b) { return tier(a) - tier(b) || b.ln - a.ln || (a.t < b.t ? -1 : 1); }));
  };
  var cidx = DATA.cats.map(function (c) { return [c.id, c.t, c.r.map(function (r) { return r[0]; })]; });

  // ---------- stage scaling ----------
  var stage = $('stage');
  var fit = function () { stage.style.transform = 'scale(' + Math.min(innerWidth / 1440, innerHeight / 900) + ')'; };
  addEventListener('resize', fit); fit();

  // =====================================================================
  // Overview + planet covers
  // =====================================================================
  var tv = $('tv'), ov = $('ov');
  var st = { idx: 0, prev: null, dir: 'fw', landing: false, dept: false, pSel: '', pRepo: '', q: '', sq: null, dd: false };
  var timers = {};
  var OVP = {};
  Object.keys(ANG).forEach(function (k) { var a = ANG[k] * Math.PI / 180; OVP[k] = { x: 950 + 340 * Math.cos(a), y: 460 + 130 * Math.sin(a), a: a }; });

  $('ovSub').textContent = S.length + ' departments, ' + totalCats + ' catalogs.';
  $('ovP').textContent = totalRepos + ' repos compiled and ' + DATA.links.length + ' links between catalogs. Scroll to travel through each department, or pick a planet.';

  // overview planets
  var ovPl = {};
  Object.keys(ANG).forEach(function (k) {
    var d = S.filter(function (x) { return x.k === k; })[0];
    var wrap = document.createElement('div');
    wrap.className = 'opl';
    wrap.innerHTML = '<button type="button" class="pb" aria-label="Travel to ' + k + '"><img src="' + IMG(k) + '" alt=""></button>' +
      '<span class="ol mono"><b>' + k + '</b>' + d.rc + ' repos</span><span class="mb"></span>';
    $('ovPlanets').appendChild(wrap);
    ovPl[k] = { wrap: wrap, btn: wrap.firstChild, mb: wrap.lastChild, rc: d.rc, si: S.indexOf(d) };
    wrap.firstChild.addEventListener('click', function () { if (st.idx === 0) go(ovPl[k].si + 1); });
  });

  // stations (planet covers)
  var stEls = [];
  S.forEach(function (d, i) {
    var sec = document.createElement('section');
    sec.className = 'st';
    var letters = d.k.split('').map(function (c, j) { return '<span style="animation-delay:' + (0.85 + j * 0.18).toFixed(2) + 's">' + c + '</span>'; }).join('');
    var nc = Math.min(6, Math.ceil(d.xl / 3)), comets = '';
    for (var c = 0; c < nc; c++) comets += '<span class="cmw" aria-hidden="true" style="left:' + (360 + (c % 3) * 160) + 'px;top:' + (250 + c * 62 + (c % 2) * 18) + 'px;transform:rotate(' + (-11 - (c % 3) * 3) + 'deg)"><span class="cm" style="width:' + (220 + (c % 3) * 90) + 'px;animation-delay:' + (1.4 + c * 0.55).toFixed(2) + 's"></span></span>';
    var routes = d.xl ? d.xl + ' routes leave or arrive from other departments.' : 'No routes to other departments are recorded.';
    sec.innerHTML = '<div class="gl" aria-hidden="true">' + letters + '</div>' + comets +
      '<div class="pw"><button type="button" class="pp" aria-label="Land on ' + d.k + '"><img src="' + IMG(d.k) + '" alt=""></button></div>' +
      '<div class="txt"><h1>' + d.k + '</h1><p class="sub">' + d.cat + ' catalogs, ' + d.rc + ' repos.</p>' +
      '<p>Largest catalogs: ' + esc(d.top) + '. ' + routes + '</p>' +
      '<div class="stat mono"><b>' + d.rc + '</b> / ' + d.rr + ' registered repos compiled</div>' +
      '<button type="button" class="land mono">Land on ' + d.k + ' <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M6 13l6 6 6-6"></path></svg></button></div>';
    $('stations').appendChild(sec);
    var pw = sec.querySelector('.pw'), btns = sec.querySelectorAll('button');
    btns.forEach(function (b) { b.addEventListener('click', function () { land(i); }); });
    stEls.push({ sec: sec, pw: pw, btns: btns });
  });

  // index
  var idxEls = [];
  [{ k: 'Overview' }].concat(S).forEach(function (d, i) {
    var li = document.createElement('li');
    li.innerHTML = '<button type="button"><span class="mono nm">' + d.k + '</span><span class="mono">' + String(i).padStart(2, '0') + '</span><span class="tk" aria-hidden="true"></span><span class="ring" aria-hidden="true"></span></button>';
    $('idx').appendChild(li);
    li.firstChild.addEventListener('click', function () { go(i); });
    idxEls.push(li.firstChild);
  });

  function set(patch) { Object.assign(st, patch); renderOv(); }

  function go(i) {
    if (i === st.idx || i < 0 || i >= N || st.landing) return;
    set({ prev: st.idx, idx: i, dir: i > st.idx ? 'fw' : 'bw' });
  }
  function land(i) {
    if (st.landing) return;
    set({ landing: true });
    clearTimeout(timers.land);
    timers.land = setTimeout(function () { set({ dept: true }); showDept(S[i].k, st.pSel, st.pRepo); }, 780);
  }

  function renderOv() {
    var idx = st.idx, prev = st.prev, landing = st.landing;
    tv.className = 'tv ' + st.dir + (landing ? ' landing' : '') + (st.dept ? ' indept' : '');
    ov.className = 'ov ' + (idx === 0 ? 'on' : prev === 0 ? 'out' : '');
    ov.setAttribute('aria-hidden', idx === 0 ? 'false' : 'true');
    var ref = OVP[S[Math.max(0, (idx || prev || 1) - 1)].k];
    ov.style.setProperty('--ox', ref.x.toFixed(0) + 'px');
    ov.style.setProperty('--oy', ref.y.toFixed(0) + 'px');
    $('neb').style.transform = 'translateX(' + (-idx * 140) + 'px) rotate(-7deg)';
    $('stars').style.transform = 'translateX(' + (-idx * 60) + 'px)';
    var hitK = null;
    if (st.sq) { hitK = {}; var m = match(st.sq.toLowerCase()); m.d.concat(m.c, m.rp).forEach(function (x) { hitK[x.k] = (hitK[x.k] || 0) + 1; }); }
    Object.keys(ovPl).forEach(function (k) {
      var p = ovPl[k], o = OVP[k], depth = 0.72 + 0.28 * (Math.sin(o.a) + 1) / 2;
      var s = (60 + Math.sqrt(p.rc) * 5) * depth;
      p.wrap.style.left = o.x.toFixed(0) + 'px'; p.wrap.style.top = o.y.toFixed(0) + 'px';
      p.wrap.style.zIndex = Math.round(depth * 100);
      p.btn.style.width = p.btn.style.height = s.toFixed(0) + 'px';
      p.btn.tabIndex = idx === 0 ? 0 : -1;
      p.wrap.className = 'opl ' + (hitK ? (hitK[k] ? 'hit' : 'dim') : '');
      p.mb.textContent = hitK && hitK[k] ? hitK[k] + (hitK[k] === 1 ? ' match' : ' matches') : '';
    });
    S.forEach(function (d, i) {
      var on = i + 1 === idx, out = i + 1 === prev && !on, e = stEls[i];
      e.sec.className = 'st ' + (on ? 'on' : out ? 'out' : '');
      e.sec.setAttribute('aria-hidden', on ? 'false' : 'true');
      var ps = on && landing ? d.land : 380, cx = on && landing ? 720 : 1010, cy = on && landing ? 450 : 420;
      e.pw.style.left = (cx - ps / 2).toFixed(0) + 'px'; e.pw.style.top = (cy - ps / 2).toFixed(0) + 'px';
      e.pw.style.width = e.pw.style.height = ps + 'px';
      e.btns.forEach(function (b) { b.tabIndex = on ? 0 : -1; });
    });
    idxEls.forEach(function (b, i) { b.className = i === idx ? 'on' : ''; b.setAttribute('aria-current', i === idx ? 'step' : 'false'); });
    renderSearch();
  }

  // one wheel tick = one station
  var wt = 0;
  tv.addEventListener('wheel', function (ev) {
    var now = Date.now();
    if (st.dept || (wt && now - wt < 1400) || Math.abs(ev.deltaY) < 8) return;
    wt = now;
    go(st.idx + (ev.deltaY > 0 ? 1 : -1));
  }, { passive: true });
  // touch: swipe up/down does the same as the wheel
  var ty = null;
  tv.addEventListener('touchstart', function (e) { ty = e.touches[0].clientY; }, { passive: true });
  tv.addEventListener('touchend', function (e) {
    if (ty === null) return;
    var dy = ty - e.changedTouches[0].clientY; ty = null;
    if (Math.abs(dy) < 50) return;
    if (st.dept) { if (!D.sel) stepOff(dy > 0 ? GAP * 2 : -GAP * 2); return; }
    var now = Date.now(); if (wt && now - wt < 1400) return; wt = now;
    go(st.idx + (dy > 0 ? 1 : -1));
  }, { passive: true });

  // =====================================================================
  // Search
  // =====================================================================
  var sIn = $('sIn'), dd = $('dd');
  function match(Q) {
    var rank = function (t) { return t.indexOf(Q) === 0 ? 0 : 1; };
    var d = S.filter(function (x) { return x.k.toLowerCase().indexOf(Q) >= 0; }).map(function (x) { return { type: 'dept', name: x.k, k: x.k, sub: 'Department · ' + x.cat + ' catalogs', r: rank(x.k.toLowerCase()) }; });
    var c = [], rp = [];
    cidx.forEach(function (row) {
      var id = row[0], t = row[1], repos = row[2], k = deptOf(id), slug = id.split('/')[1];
      if (t.toLowerCase().indexOf(Q) >= 0 || slug.indexOf(Q) >= 0) c.push({ type: 'cat', name: t, k: k, id: id, sub: 'Catalog · ' + k + ' · ' + repos.length + ' repos', r: rank(t.toLowerCase()) });
      repos.forEach(function (n) { if (n.toLowerCase().indexOf(Q) >= 0) rp.push({ type: 'repo', name: n, k: k, id: id, sub: 'Repo · ' + t + ' · ' + k, r: rank(n.toLowerCase()) }); });
    });
    var so = function (a, b) { return a.r - b.r || a.name.length - b.name.length; };
    return { d: d.sort(so), c: c.sort(so), rp: rp.sort(so) };
  }
  function openHit(x) {
    var si = S.findIndex(function (d) { return d.k === x.k; });
    if (si < 0 || st.landing) return;
    set({ dd: false });
    if (x.type === 'dept') { go(si + 1); return; }
    var landNow = function () { st.pSel = x.id; st.pRepo = x.type === 'repo' ? x.name : ''; land(si); };
    clearTimeout(timers.jump);
    if (st.idx === si + 1) landNow();
    else { go(si + 1); timers.jump = setTimeout(landNow, 1700); }
  }
  function submitSearch() {
    var v = sIn.value.trim();
    if (!v) return;
    set({ sq: v, dd: false });
    if (st.idx !== 0) go(0);
  }
  function clearSearch() { sIn.value = ''; set({ q: '', sq: null, dd: false }); }
  function renderSearch() {
    var Q = st.q.trim().toLowerCase(), on = st.dd && !!Q && !st.dept;
    $('sClr').hidden = !st.q.length;
    $('search').style.opacity = st.landing ? 0 : ''; $('search').style.pointerEvents = st.landing ? 'none' : '';
    $('search').hidden = st.dept;
    dd.hidden = !on; sIn.setAttribute('aria-expanded', on ? 'true' : 'false');
    if (!on) { dd.innerHTML = ''; return; }
    dd.style.opacity = st.landing ? 0 : ''; dd.style.pointerEvents = st.landing ? 'none' : '';
    var m = match(Q), total = m.d.length + m.c.length + m.rp.length;
    var ds = m.d.slice(0, 2), cs = m.c.slice(0, 4), rs = m.rp.slice(0, 8 - ds.length - cs.length);
    var items = ds.concat(cs, rs);
    var html = items.map(function (x, i) {
      var j = x.name.toLowerCase().indexOf(Q);
      var nm = j < 0 ? esc(x.name) : esc(x.name.slice(0, j)) + '<b>' + esc(x.name.slice(j, j + Q.length)) + '</b>' + esc(x.name.slice(j + Q.length));
      return '<button type="button" class="ddr" data-i="' + i + '"><span class="ddot dd-' + x.type + '" aria-hidden="true"></span><span class="nm">' + nm + '<span class="sb">' + esc(x.sub) + '</span></span><span class="tp">' + (x.type === 'dept' ? 'DEPT' : x.type === 'cat' ? 'CATALOG' : 'REPO') + '</span></button>';
    }).join('');
    if (!total) html = '<p class="ddempty">No results for “' + esc(st.q) + '” · try a department code, a catalog or a repo name</p>';
    if (total > items.length) html += '<button type="button" class="ddmore" data-more="1">Highlight all ' + total + ' results ↵</button>';
    dd.innerHTML = html; dd._items = items;
  }
  dd.addEventListener('mousedown', function (e) { e.preventDefault(); });
  dd.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.more) submitSearch(); else openHit(dd._items[+b.dataset.i]);
  });
  dd.addEventListener('keydown', function (e) {
    var rows = Array.prototype.slice.call(dd.querySelectorAll('button')), i = rows.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); (rows[i + 1] || rows[0]).focus(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (i <= 0) sIn.focus(); else rows[i - 1].focus(); }
    else if (e.key === 'Escape') { e.preventDefault(); sIn.focus(); set({ dd: false }); }
  });
  sIn.addEventListener('input', function () { set({ q: sIn.value, dd: sIn.value.trim().length > 0 }); });
  sIn.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); submitSearch(); }
    else if (e.key === 'Escape') { e.preventDefault(); if (st.dd) set({ dd: false }); else clearSearch(); }
    else if (e.key === 'ArrowDown') { var f = dd.querySelector('button'); if (f) { e.preventDefault(); f.focus(); } }
  });
  sIn.addEventListener('focus', function () { if (sIn.value.trim()) set({ dd: true }); });
  sIn.addEventListener('blur', function () { setTimeout(function () { if (document.activeElement !== sIn && !dd.contains(document.activeElement)) set({ dd: false }); }, 150); });
  $('sGo').addEventListener('click', submitSearch);
  $('sClr').addEventListener('click', clearSearch);

  // =====================================================================
  // Department
  // =====================================================================
  var odl = $('odl'), od = $('od'), cam = $('cam'), drawer = $('drawer');
  var PX = 40, PY = 450, GAP = 76, MARGIN = 26, HALF = 390, TOP = MARGIN + GAP, R = [440, 590, 740], Z = 2;
  var D = { cd: null, sel: null, rsel: null, hov: null, off: 0, leaving: false, nodes: {}, maxOff: 0, bpos: {}, moonSig: '', drawerSig: '' };

  function showDept(cd, sel, repo) {
    D = { cd: cd, sel: sel || null, rsel: repo || null, hov: null, off: 0, leaving: false, nodes: {}, maxOff: 0, bpos: {}, moonSig: '', drawerSig: '' };
    odl.hidden = false;
    buildDept();
    if (D.sel) D.off = reveal(D.sel);
    od.className = 'od embed play p' + cd;
    renderDept();
  }
  function hideDept() {
    odl.hidden = true;
    od.className = 'od embed';
    clearTimeout(timers.land);
    st.pSel = ''; st.pRepo = '';
    set({ dept: false, landing: false, prev: null });
  }
  function replay() {
    od.className = 'od embed p' + D.cd;
    void od.offsetWidth;
    od.className = 'od embed play p' + D.cd;
  }
  function backHome() {
    if (D.leaving) return;
    D.leaving = true; od.classList.add('leave');
    clearTimeout(timers.leave); timers.leave = setTimeout(hideDept, 680);
  }
  // state changes inside the department; a different cd restarts the entrance
  function dgo(patch) {
    if ('sel' in patch || 'cd' in patch) patch.rsel = null;
    if (patch.cd && patch.cd !== D.cd) { Object.assign(D, patch, { off: 0, hov: null }); buildDept(); if (D.sel) D.off = reveal(D.sel); replay(); }
    else Object.assign(D, patch);
    renderDept();
  }

  function reveal(id) {
    var c = byId[id]; if (!c) return 0;
    var ti = tier(c), list = orderFor(c.d).filter(function (x) { return tier(x) === ti; }), i = list.findIndex(function (x) { return x.id === id; });
    var r = R[ti], lim = Math.asin(HALF / r), vis = 2 * lim * r - TOP - MARGIN;
    return Math.max(0, i * GAP - vis / 2);
  }
  function stepOff(k) { dgo({ off: Math.max(0, Math.min(D.maxOff, Math.min(D.off, D.maxOff) + k)) }); }

  function satD(c, on) { var d = 14 + Math.sqrt(c.rn) * 5; return on ? Math.max(d, 48) : d; }

  // build the satellites and background planets for the current department
  function buildDept() {
    var cd = D.cd, order = orderFor(cd);
    $('bigImg').src = IMG(cd); $('bigp').setAttribute('aria-label', cd + ' department');
    $('crumbCd').textContent = cd;
    $('scrollHint').textContent = 'Scroll to move along the orbits · hover a catalog to trace its routes · ' + order.length + ' catalogs';
    $('clearSel').textContent = '← All ' + cd + ' catalogs';
    var sats = $('sats'); sats.innerHTML = ''; D.nodes = {};
    order.forEach(function (c, n) {
      var sw = document.createElement('div'); sw.className = 'sw'; sw.dataset.id = c.id;
      var slug = c.id.split('/')[1].toUpperCase();
      var nm = slug.length > 11 ? slug.replace(/-/g, '-\u200b') : slug;
      sw.innerHTML = '<button type="button" class="sat" aria-label="' + esc(c.t + ', ' + c.ln + ' links, ' + c.rn + ' repos') + '" style="animation-delay:' + (1.2 + n * 0.035).toFixed(3) + 's"><span class="nm">' + esc(nm) + '</span></button>' +
        '<span class="ctag" style="animation-delay:' + (1.2 + n * 0.035).toFixed(3) + 's"><span class="mono">' + esc(c.id.split('/')[1] + ' · ' + c.ln) + '</span><b>' + esc(c.t) + '</b></span>';
      sats.appendChild(sw);
      D.nodes[c.id] = { sw: sw, sat: sw.firstChild, tag: sw.lastChild, nm: sw.firstChild.firstChild, slug: nm };
    });
    // background departments that share a route with this one
    var xc = {};
    DATA.links.forEach(function (l) { var a = deptOf(l.f), b = deptOf(l.t); if (a !== b && (a === cd || b === cd)) { var o = a === cd ? b : a; xc[o] = (xc[o] || 0) + 1; } });
    var SLOT = [{ x: 860, y: 150 }, { x: 860, y: 760 }];
    D.bgs = {}; D.bpos = {};
    var bgHtml = '';
    Object.keys(xc).sort(function (a, b) { return xc[b] - xc[a]; }).slice(0, 2).forEach(function (k, i) {
      D.bpos[k] = SLOT[i];
      bgHtml += '<div class="bgp" data-k="' + k + '" style="left:' + (SLOT[i].x - 60) + 'px;top:' + (SLOT[i].y - 60) + 'px;width:120px;height:120px"><img src="' + IMG(k) + '" alt=""><span class="bl mono"><b>' + k + '</b>' + xc[k] + ' routes</span></div>';
    });
    $('bgs').innerHTML = bgHtml;
    D.noX = !Object.keys(xc).length;
    D.moonSig = ''; D.drawerSig = '';
    $('moons').innerHTML = ''; $('morbits').innerHTML = ''; $('mmore').hidden = true;
  }

  function lineGeom(a, b, cls) {
    var dx = b.x - a.x, dy = b.y - a.y;
    return { x: Math.round(a.x), y: Math.round(a.y), len: Math.round(Math.sqrt(dx * dx + dy * dy)), deg: (Math.atan2(dy, dx) * 180 / Math.PI).toFixed(2), cls: cls };
  }

  function renderDept() {
    var cd = D.cd, order = orderFor(cd);
    var selId = D.sel && byId[D.sel] && byId[D.sel].d === cd ? D.sel : null;
    var focusId = D.hov && byId[D.hov] && byId[D.hov].d === cd ? D.hov : selId;
    var related = {};
    if (focusId) { related[focusId] = 1; DATA.links.forEach(function (l) { if (l.f === focusId) related[l.t] = 1; if (l.t === focusId) related[l.f] = 1; }); }

    // satellites slide along three orbits
    var spos = {}, maxOff = 0, off = D.off;
    R.forEach(function (r, ti) {
      var list = order.filter(function (c) { return tier(c) === ti; });
      var lim = Math.asin(HALF / r), vis = 2 * lim * r - TOP - MARGIN, need = (list.length - 1) * GAP;
      var mo = Math.max(0, need - vis); maxOff = Math.max(maxOff, mo);
      var o = Math.min(off, mo), start = need < vis ? (vis - need) / 2 : 0;
      list.forEach(function (c, i) {
        var s = TOP + start + i * GAP - o, th = -lim + s / r;
        var x = PX + r * Math.cos(th), y = PY + r * Math.sin(th);
        var edge = Math.min(th + lim, lim - th), fade = edge < 0 ? 0 : Math.min(1, edge / 0.09);
        var op = fade * (focusId && !related[c.id] ? 0.35 : 1);
        var on = selId === c.id, d = satD(c, on), n = D.nodes[c.id];
        var longest = Math.max.apply(null, n.slug.split('\u200b').map(function (p) { return p.length; }));
        var fs = Math.max(4, Math.min(9, (d - 6) / (Math.min(longest, 11) * 0.62) - 2));
        spos[c.id] = { x: x, y: y, vis: fade > 0.3 };
        var locked = selId && !on;
        var vo = locked ? (related[c.id] ? 0.32 : 0.12) * Math.min(1, Math.max(0, edge) / 0.09) : op;
        var live = op > 0.3 && !locked;
        n.sw.style.left = x.toFixed(1) + 'px'; n.sw.style.top = y.toFixed(1) + 'px';
        n.sw.style.opacity = vo.toFixed(2); n.sw.style.pointerEvents = live ? 'auto' : 'none';
        n.sw.className = 'sw' + (on ? ' selw' : '');
        n.sat.className = 'sat' + (on ? ' on' : '') + (c.ln === 0 ? ' iso' : '');
        n.sat.tabIndex = live ? 0 : -1;
        n.sat.style.left = n.sat.style.top = (-d / 2).toFixed(1) + 'px';
        n.sat.style.width = n.sat.style.height = d.toFixed(1) + 'px';
        n.nm.style.fontSize = fs.toFixed(1) + 'px';
        n.tag.className = 'ctag' + (on ? ' on' : '');
        n.tag.style.left = (d / 2 + 10).toFixed(1) + 'px';
      });
    });
    D.maxOff = maxOff;
    var offC = Math.min(off, maxOff);

    // background departments dim unless the focused catalog routes to them
    var hotDept = {};
    if (focusId) DATA.links.forEach(function (l) { if (l.f === focusId && deptOf(l.t) !== cd) hotDept[deptOf(l.t)] = 1; if (l.t === focusId && deptOf(l.f) !== cd) hotDept[deptOf(l.f)] = 1; });
    Array.prototype.forEach.call($('bgs').children, function (b) {
      var k = b.dataset.k;
      b.style.opacity = focusId ? (hotDept[k] ? (selId ? '0.35' : '0.9') : '0.18') : '0.6';
    });

    // routes: all faint by default; hover or select keeps just that catalog's routes
    var lines = [], bundle = {};
    DATA.links.forEach(function (l) {
      var fIn = deptOf(l.f) === cd, tIn = deptOf(l.t) === cd;
      if (!fIn && !tIn) return;
      var hot = focusId && (l.f === focusId || l.t === focusId);
      if (focusId && !hot) return;
      if (fIn && tIn) {
        var a = spos[l.t], b = spos[l.f];
        if (!a || !b || !a.vis || !b.vis) return;
        var ln = lineGeom(a, b, hot ? 'in' : 'in q'); ln.h = hot ? 1.2 : 0.8; lines.push(ln);
      } else {
        var mine = fIn ? l.f : l.t, od2 = deptOf(fIn ? l.t : l.f), key = mine + '>' + od2;
        bundle[key] = bundle[key] || { mine: mine, od: od2, n: 0, out: fIn, hot: hot };
        bundle[key].n += Math.max(1, l.n || 0);
      }
    });
    Object.keys(bundle).forEach(function (key) {
      var g = bundle[key], a = spos[g.mine], b = D.bpos[g.od];
      if (!a || !b || !a.vis) return;
      var ln = g.out ? lineGeom(b, a, g.hot ? 'x' : 'x q') : lineGeom(a, b, g.hot ? 'x' : 'x q');
      ln.h = (g.hot ? Math.min(2.2, 1.2 + Math.log2(1 + g.n) * 0.3) : 0.8).toFixed(1); lines.push(ln);
    });
    $('lnwrap').innerHTML = lines.map(function (l) {
      return '<div class="ln ' + l.cls + '" style="left:' + l.x + 'px;top:' + l.y + 'px;width:' + l.len + 'px;height:' + l.h + 'px;transform:rotate(' + l.deg + 'deg)"><i></i></div>';
    }).join('');

    // camera
    var sp = selId ? spos[selId] : null, focusOn = !!(selId && sp && sp.vis);
    cam.className = 'cam' + (focusOn ? ' focus' : '');
    cam.style.transform = 'translate(' + (focusOn ? 480 - Z * sp.x : 0).toFixed(1) + 'px,' + (focusOn ? 450 - Z * sp.y : 0).toFixed(1) + 'px) scale(' + (focusOn ? Z : 1) + ')';
    $('focusbar').hidden = !focusOn;
    $('scrollui').className = 'ui scrollui' + (selId ? ' off' : '');
    $('up').disabled = offC <= 0; $('down').disabled = offC >= maxOff;

    renderMoons(selId, sp);
    renderDrawer(selId);
  }

  // repos of the selected catalog orbit it as moons
  function renderMoons(selId, sp) {
    var moonsEl = $('moons'), morbitsEl = $('morbits'), more = $('mmore');
    var sig = selId && sp && sp.vis ? D.cd + '|' + selId + '|' + sp.x.toFixed(1) + '|' + sp.y.toFixed(1) : '';
    if (sig !== D.moonSig) {
      D.moonSig = sig; moonsEl.innerHTML = ''; morbitsEl.innerHTML = ''; more.hidden = true;
      if (sig) {
        var c = byId[selId], MAX = 82, shown = c.r.slice(0, MAX), d = satD(c, true);
        var r1 = d * 0.61 + 26, r2 = r1 + 17, r3 = r2 + 17, r4 = r3 + 17;
        var n1 = Math.min(shown.length, 12), n2 = Math.min(shown.length - n1, 16), n3 = Math.min(shown.length - n1 - n2, 22), n4 = shown.length - n1 - n2 - n3;
        var mh = '', oh = '';
        [[0, n1, r1], [n1, n2, r2], [n1 + n2, n3, r3], [n1 + n2 + n3, n4, r4]].forEach(function (g, ring) {
          var from = g[0], cnt = g[1], rr = g[2]; if (!cnt) return;
          oh += '<span class="morbit" style="left:' + (sp.x - rr).toFixed(1) + 'px;top:' + (sp.y - rr).toFixed(1) + 'px;width:' + (rr * 2).toFixed(1) + 'px;height:' + (rr * 2).toFixed(1) + 'px"></span>';
          for (var k = 0; k < cnt; k++) {
            var rp = shown[from + k], a = -Math.PI / 2 + (k / cnt) * Math.PI * 2 + ring * 0.3;
            var live = ['active', 'production', 'development'].indexOf(rp[2]) >= 0;
            mh += '<div class="mwrap" data-n="' + esc(rp[0]) + '" style="left:' + (sp.x + rr * Math.cos(a)).toFixed(1) + 'px;top:' + (sp.y + rr * Math.sin(a)).toFixed(1) + 'px"><button type="button" class="moon ' + (live ? '' : 'dim') + '" aria-label="' + esc(rp[0] + ', ' + (rp[2] || 'no status')) + '" style="animation-delay:' + (0.55 + (from + k) * 0.012).toFixed(3) + 's"></button><span class="mlab">' + esc(rp[0]) + '</span></div>';
          }
        });
        moonsEl.innerHTML = mh; morbitsEl.innerHTML = oh;
        if (c.r.length > MAX) {
          more.hidden = false; more.textContent = '+' + (c.r.length - MAX) + ' more in the list';
          more.style.left = sp.x.toFixed(1) + 'px'; more.style.top = (sp.y + (n4 ? r4 : n3 ? r3 : n2 ? r2 : r1) + 8).toFixed(1) + 'px';
        }
      }
    }
    Array.prototype.forEach.call(moonsEl.children, function (w) {
      var on = D.rsel && w.dataset.n === D.rsel;
      w.className = 'mwrap' + (on ? ' on' : ''); w.firstChild.classList.toggle('on', !!on);
    });
  }

  // white drawer: department / catalog / repo
  function renderDrawer(selId) {
    var cd = D.cd, order = orderFor(cd), c = selId ? byId[selId] : null;
    var rs = c && D.rsel ? c.r.filter(function (r) { return r[0] === D.rsel; })[0] : null;
    var sig = cd + '|' + (selId || '') + '|' + (rs ? rs[0] : '');
    drawer.setAttribute('aria-label', rs ? 'Repo details' : selId ? 'Catalog details' : 'Department details');
    if (sig === D.drawerSig) return;
    D.drawerSig = sig;
    var pos = c ? order.indexOf(c) + 1 : 0, dep = DATA.deps.filter(function (d) { return d.k === cd; })[0];
    var dCat = rs ? cd + ' · ' + c.t + ' · REPO' : c ? cd + ' · SERVICE CATALOG' : 'DEPARTMENT';
    var dTitle = rs ? rs[0] : c ? c.t : cd;
    var html = '<div class="dh"><div style="display:flex;align-items:center;justify-content:space-between;gap:12px"><span class="cat">' + esc(dCat) + '</span>' +
      (c ? '<span class="cnt"><b>' + pos + '</b> / ' + order.length + '</span>' : '') + '</div><h2>' + esc(dTitle) + '</h2></div><div class="db">';
    var row = function (k, v) { return '<span class="k">' + k + '</span><span>' + v + '</span>'; };
    var repoRows = function (list) {
      return list.map(function (r) { return '<button type="button" class="repo' + (D.rsel === r[0] ? ' hl' : '') + '" data-act="repo" data-n="' + esc(r[0]) + '"><code>' + esc(r[0]) + '</code><span>' + esc((r[1] || '—') + ' · ' + (r[2] || '—')) + '</span></button>'; }).join('');
    };
    if (!c) {
      var iso = order.filter(function (x) { return x.ln === 0; }).length;
      html += '<p>' + dep.cat + ' service catalogs in the ' + cd + ' department, with ' + dep.rc + ' repos compiled out of ' + dep.rr + ' registered.</p>' +
        '<div class="card">' + row('Type', 'department') + row('Code', cd) + '</div>' +
        '<div class="card">' + row('Catalogs', dep.cat) + row('Repos', dep.rc + ' compiled · ' + dep.rr + ' registered') + row('Cross-dept links', dep.xl) + row('Without links', iso + ' catalogs') + '</div>' +
        (D.noX ? '<p class="note">This department has no route to another department in the dataset.</p>' : '') +
        '<span class="bar" aria-hidden="true"></span><h3>Catalogs <small>by links</small></h3>' +
        order.map(function (x) { return '<button type="button" class="rrow" data-act="sel" data-id="' + x.id + '"><span class="rn">' + esc(x.t) + '<span class="rs">' + esc(x.s) + '</span></span><span class="rt">' + x.ln + ' links</span></button>'; }).join('');
    } else if (rs) {
      html += '<button type="button" class="back" data-act="clearrepo">← ' + esc(c.t) + '</button>' +
        '<p>Repository in the ' + esc(c.t) + ' catalog of the ' + cd + ' department.</p>' +
        '<div class="card">' + row('Type', 'repository') + row('Name', '<code>' + esc(rs[0]) + '</code>') + '</div>' +
        '<div class="card">' + row('Kind', esc(rs[1] || '—') + '<span class="inf">inferred</span>') + row('Status', esc(rs[2] || '—')) + row('Catalog', c.id) + row('Department', cd) + '</div>' +
        '<p class="note">This dataset only holds the repo name, kind and status. Description, owner and links can be added when the data has them.</p>' +
        '<span class="bar" aria-hidden="true"></span><h3>Other repos <small>in ' + esc(c.t) + '</small></h3>' + repoRows(c.r);
    } else {
      var routes = [];
      DATA.links.forEach(function (l) {
        if (l.f !== c.id && l.t !== c.id) return;
        var oid = l.f === c.id ? l.t : l.f, o = byId[oid], od2 = deptOf(oid), out = l.f === c.id;
        routes.push('<div class="route"><div class="top"><span class="dir ' + (out ? 'out' : 'in') + '">' + (out ? 'uses' : 'used by') + '</span><button type="button" data-act="route" data-id="' + oid + '">' + esc(o ? o.t : oid) + '</button></div><div class="chips">' +
          (od2 !== cd ? '<span class="chip x">' + od2 + '</span>' : '') + (l.c || []).map(function (k) { return '<span class="chip">' + esc(k[0]) + ' ×' + k[1] + '</span>'; }).join('') +
          (l.s === 'edges.json-only' ? '<span class="chip warn">edges.json only</span>' : '') + '</div></div>');
      });
      html += '<button type="button" class="back" data-act="clearsel">← ' + cd + ' overview</button><p>' + esc(c.s) + '</p>' +
        '<div class="card">' + row('Type', 'service catalog') + row('Catalog', c.id) + '</div>' +
        '<div class="card">' + row('Status', c.st) + row('Updated', c.u) + row('Repos', c.rn) + row('Links', c.ln) + row('Kind', c.k + '<span class="inf">inferred</span>') + row('Freshness', '<span class="ph">— not in data</span>') + '</div>' +
        (c.p ? '<span class="bar" aria-hidden="true"></span><h3>Purpose</h3><p>' + esc(c.p) + '</p>' : '') +
        '<span class="bar" aria-hidden="true"></span><h3>Routes <small>' + routes.length + '</small></h3>' +
        (routes.length ? '' : '<p class="note">No route in or out. This catalog stands alone in the dataset.</p>') + routes.join('') +
        '<p class="note" style="margin-top:10px">Direction is inferred: provider → consumer.</p>' +
        '<span class="bar" aria-hidden="true"></span><h3>Repos <small>' + c.rn + '</small></h3>' + repoRows(c.r) +
        '<p class="note" style="margin-top:10px">Repo kind is inferred from names. Moons around the selected catalog are its repos: bright = active / production / development, dim = hold, deprecated, legacy, reference.</p>';
    }
    html += '</div>';
    if (c) {
      var ic = function (p) { return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="' + p + '"></path></svg>'; };
      html += '<div class="df"><button type="button" class="nav" data-act="prev"><span aria-hidden="true">' + ic('M19 12H5M11 6l-6 6 6 6') + '</span>PREV</button>' +
        '<button type="button" class="nav" data-act="next">NEXT<span aria-hidden="true">' + ic('M5 12h14M13 6l6 6-6 6') + '</span></button></div>';
    }
    drawer.innerHTML = html;
  }

  // ---------- department events ----------
  var ids = function (t) { var w = t.closest('.sw'); return w ? w.dataset.id : null; };
  $('sats').addEventListener('click', function (e) {
    var b = e.target.closest('.sat'); if (!b) return;
    var id = ids(b); dgo({ sel: D.sel === id ? null : id });
  });
  var hov = function (e) { var b = e.target.closest && e.target.closest('.sat'); if (b) { var id = ids(b); if (D.hov !== id) dgo({ hov: id }); } };
  var unhov = function (e) { var b = e.target.closest && e.target.closest('.sat'); if (b && D.hov === ids(b)) dgo({ hov: null }); };
  $('sats').addEventListener('mouseover', hov); $('sats').addEventListener('mouseout', unhov);
  $('sats').addEventListener('focusin', hov); $('sats').addEventListener('focusout', unhov);
  $('moons').addEventListener('click', function (e) {
    var w = e.target.closest('.mwrap'); if (w) dgo({ rsel: w.dataset.n });
  });
  $('scene').addEventListener('wheel', function (e) { if (!D.sel) stepOff(e.deltaY > 0 ? GAP : -GAP); }, { passive: true });
  $('up').addEventListener('click', function () { stepOff(-GAP * 2); });
  $('down').addEventListener('click', function () { stepOff(GAP * 2); });
  $('home').addEventListener('click', backHome);
  $('clearSel').addEventListener('click', function () { dgo({ sel: null }); });
  drawer.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]'); if (!b) return;
    var a = b.dataset.act, order = orderFor(D.cd), c = D.sel ? byId[D.sel] : null;
    if (a === 'sel') dgo({ sel: b.dataset.id, off: reveal(b.dataset.id) });
    else if (a === 'clearsel') dgo({ sel: null });
    else if (a === 'clearrepo') dgo({ rsel: null });
    else if (a === 'repo') dgo({ rsel: b.dataset.n });
    else if (a === 'route') { var oid = b.dataset.id; if (deptOf(oid) === D.cd) dgo({ sel: oid, off: reveal(oid) }); else dgo({ cd: deptOf(oid), sel: oid }); }
    else if ((a === 'prev' || a === 'next') && c) {
      var k = a === 'prev' ? -1 : 1;
      if (D.rsel) { var i = c.r.findIndex(function (r) { return r[0] === D.rsel; }); dgo({ rsel: c.r[(i + k + c.r.length) % c.r.length][0] }); }
      else { var n = order.length, p = order.indexOf(c), nx = order[((p + k) % n + n) % n]; dgo({ sel: nx.id, off: reveal(nx.id) }); }
    }
  });
  addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || !st.dept || e.target === sIn) return;
    if (D.rsel) dgo({ rsel: null }); else if (D.sel) dgo({ sel: null });
  });

  renderOv();
})();
