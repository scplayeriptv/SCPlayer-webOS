/* واجهة التطبيق: الشاشات + المشغّل */
function h(tag, cls, content) {
  var e = document.createElement(tag);
  if (cls) e.className = cls;
  if (content !== undefined && content !== null) {
    if (typeof content === 'string') e.textContent = content;
    else if (content.nodeType) e.appendChild(content);
    else for (var i = 0; i < content.length; i++) e.appendChild(content[i]);
  }
  return e;
}
function btn(label, cls, onclick) {
  var b = h('button', 'focusable ' + (cls || ''), label);
  b.onclick = onclick;
  return b;
}
function pad2(n) { return (n < 10 ? '0' : '') + n; }
function toast(msg) {
  var t_ = document.getElementById('toast');
  t_.textContent = msg; t_.classList.remove('hidden');
  clearTimeout(toast._t);
  toast._t = setTimeout(function () { t_.classList.add('hidden'); }, 2600);
}
var Loader = { iv: null, prevBack: null, prevHandler: null };
function showLoading(msg, onCancel) {
  var m = document.getElementById('modal');
  m.innerHTML = '';
  var txt = h('div', 'ltxt', msg || t('loading'));
  var sub = h('div', 'lsub', '');
  var bar = h('div', 'lbar', [h('div', 'lbarfill')]);
  var cancel = btn(t('cancel'), 'lcancel', function () { doCancel(); });
  function doCancel() { Net.cancelAll(); hideLoading(); if (onCancel) onCancel(); }
  m.appendChild(h('div', 'loading', [h('div', 'spin'), txt, sub, bar, cancel, h('div', 'lhint', t('cancel_hint'))]));
  m.classList.remove('hidden');
  clearInterval(Loader.iv);
  function upd() {
    var secs = Math.floor((Date.now() - (Progress.t0 || Date.now())) / 1000);
    if (Progress.text) txt.textContent = Progress.text;
    var kb = Progress.bytes / 1024, sz = kb >= 1024 ? (kb / 1024).toFixed(1) + ' MB' : Math.round(kb) + ' KB';
    sub.textContent = (Progress.bytes > 0 ? sz + ' · ' : '') + secs + ' ' + t('secs') + (Progress.note ? ' · ' + Progress.note : '');
  }
  upd(); Loader.iv = setInterval(upd, 500);
  Loader.prevBack = Nav.onBack; Loader.handler = doCancel; Nav.onBack = doCancel;
  setTimeout(function () { Nav.focus(cancel); }, 0);
}
function hideLoading() {
  var m = document.getElementById('modal');
  clearInterval(Loader.iv);
  if (Loader.handler && Nav.onBack === Loader.handler) Nav.onBack = Loader.prevBack || goBack;
  Loader.handler = null;
  m.classList.add('hidden'); m.innerHTML = '';
}
function exitApp() {
  try { if (window.webOS && webOS.platformBack) { webOS.platformBack(); return; } } catch (e) {}
  try { window.close(); } catch (e2) {}
}
function logoImg(big) {
  var i = document.createElement('img'); i.src = 'img/sc_logo.png'; i.className = 'logoimg' + (big ? ' big' : ''); i.alt = 'SC';
  return i;
}
function initials(name) { return (name || '?').replace(/^[^\w؀-ۿ]+/, '').charAt(0).toUpperCase() || '?'; }

/* ===== الراوتر ===== */
var App = { stack: [], cur: null, cleanup: null, lastFocus: {} };
function go(name, params, replace) {
  if (App.cur && !replace) App.stack.push(App.cur);
  App.cur = { name: name, params: params || {} };
  renderScreen();
}
function goBack() {
  var prev = App.stack.pop();
  if (prev) { App.cur = prev; renderScreen(); }
  else exitApp(); // رجوع من أول شاشة = الخروج لشاشة LG الرئيسية
}
function renderScreen() {
  if (App.cleanup) { try { App.cleanup(); } catch (e) {} App.cleanup = null; }
  Nav.onExtraKey = null; Nav.onBack = goBack;
  hideLoading();
  var app = document.getElementById('app');
  app.innerHTML = '';
  var s = Screens[App.cur.name](App.cur.params);
  app.appendChild(s);
  if (!Nav.onBack) Nav.onBack = goBack;
  Nav.focusFirst();
}

var Screens = {};

/* ===== Splash ===== */
Screens.splash = function () {
  var d = h('div', 'splash', [logoImg(true), h('div', 'brand', 'SC Player')]);
  return d;
};

/* ===== إضافة قائمة ===== */
Screens.add = function (p) {
  var type = (p && p.type) || 'xtream';
  var first = Store.playlists().length === 0;
  var wrap = h('div', 'screen center');
  var box = h('div', 'form');
  box.appendChild(h('h1', null, t('add_title')));
  var tabs = h('div', 'row');
  var bx = btn(t('xtream'), 'tab' + (type === 'xtream' ? ' on' : ''), function () { go('add', { type: 'xtream' }, true); });
  var bm = btn(t('m3u'), 'tab' + (type === 'm3u' ? ' on' : ''), function () { go('add', { type: 'm3u' }, true); });
  tabs.appendChild(bx); tabs.appendChild(bm);
  box.appendChild(tabs);
  function field(ph, val, pw) {
    var i = h('input', 'focusable field');
    i.type = pw ? 'password' : 'text'; i.placeholder = ph; i.value = val || '';
    i.setAttribute('autocomplete', 'off'); i.setAttribute('autocorrect', 'off'); i.setAttribute('autocapitalize', 'off');
    i.dir = 'ltr'; i.readOnly = true;
    box.appendChild(i); return i;
  }
  var name = field(t('name'), '');
  var server, user, pass, url;
  if (type === 'xtream') { server = field(t('server'), ''); user = field(t('user'), ''); pass = field(t('pass'), '', true); }
  else url = field(t('m3u_url'), '');
  // لو فيه خانة فاضية: نروح لأول واحدة ونفتح كيبوردها
  function missing(list) {
    for (var q = 0; q < list.length; q++) {
      if (!list[q].value.trim()) {
        toast(t('fill_all'));
        Nav.focus(list[q]);
        setTimeout(function (el) { return function () { Nav.edit(el); }; }(list[q]), 80);
        return true;
      }
    }
    return false;
  }
  var actions = h('div', 'row');
  var save = btn(t('save'), 'primary', function () {
    var pl;
    if (type === 'xtream') {
      if (missing([name, server, user, pass])) return;
      pl = { type: 'xtream', name: name.value.trim(), server: normServer(server.value), user: user.value.trim(), pass: pass.value.trim() };
    } else {
      if (missing([name, url])) return;
      pl = { type: 'm3u', name: name.value.trim(), url: url.value.trim() };
    }
    Net.begin(); Progress.set(t('connecting'));
    showLoading(t('connecting'), function () { Nav.focusFirst(); });
    function bad(m) { var e = new Error(m); return e; }
    var test;
    if (pl.type === 'xtream') {
      Progress.set(t('st_auth'));
      test = Xtream.auth(pl).then(function (r) { if (!r || !r.user_info || r.user_info.auth === 0) throw bad('auth'); return pl; }, function (err) {
        if (err.message === 'cancelled' || err.message === 'auth') throw err;
        // السيرفر مش بيرد على player_api: نجرّب get.php كرابط M3U
        Progress.set(t('st_alt'));
        var u = Xtream.m3uUrl(pl);
        return httpGet(u, false, 120000, 2).then(function (txt) {
          if (txt.indexOf('#EXTM3U') < 0 && txt.indexOf('#EXTINF') < 0) throw err;
          return { type: 'm3u', name: pl.name, url: u };
        });
      });
    } else {
      Progress.set(t('st_playlist'));
      test = httpGet(pl.url, false, 120000).then(function (txt) { if (txt.indexOf('#EXTM3U') < 0 && txt.indexOf('#EXTINF') < 0) throw bad('m3u'); return pl; });
    }
    test.then(function (final) {
      Store.add(final); Library.reset(); App.stack = []; go('home', {}, true);
    }, function (err) {
      if (err && err.message === 'cancelled') return;
      hideLoading(); toast(t('error_load')); Nav.focusFirst();
    });
  });
  actions.appendChild(save);
  if (!first) actions.appendChild(btn(t('cancel'), '', goBack));
  else {
    // أول تشغيل من غير قائمة: لازم يبقى فيه إعدادات وخروج
    actions.appendChild(btn(t('settings'), '', function () { go('settings'); }));
    actions.appendChild(btn(t('exit'), '', exitApp));
  }
  box.appendChild(actions);
  wrap.appendChild(box);
  return wrap;
};

/* ===== القوايم ===== */
Screens.playlists = function () {
  var wrap = h('div', 'screen center');
  var box = h('div', 'form');
  box.appendChild(h('h1', null, t('playlists')));
  var act = Store.active();
  Store.playlists().forEach(function (pl) {
    var b = btn((act && act.id === pl.id ? '✓  ' : '') + pl.name, 'wide', function () {
      Store.setActive(pl.id); Library.reset(); App.stack = []; go('home', {}, true);
    });
    box.appendChild(b);
  });
  box.appendChild(btn('+  ' + t('add_title'), 'wide primary', function () { go('add', { type: 'xtream' }); }));
  box.appendChild(btn(t('back'), 'wide', goBack));
  wrap.appendChild(box);
  return wrap;
};

/* ===== الرئيسية: نسخة من شكل تطبيق الأندرويد (Cinematic Hub) ===== */
Screens.home = function () {
  var pl = Store.active();
  if (!pl) { setTimeout(function () { go('add', { type: 'xtream' }, true); }, 0); return h('div'); }
  var C = Theme.hub();
  var wrap = h('div', 'screen home');

  /* الهيدر: لوجو + الاسم بتدرّج ذهبي + كبسولة (انتهاء الاشتراك | اسم القائمة) + ساعة وتاريخ */
  var hdr = h('div', 'hdr');
  var brand = h('div', 'brandrow', [logoImg(false), h('div', 'brand', 'SC Player')]);
  var exp = h('div', 'exppill hidden');
  var pill = h('div', 'gpill', [exp, h('div', 'vdiv'), h('div', 'plname', pl.name)]);
  var ctime = h('div', 'ctime', ''), cdate = h('div', 'cdate', '');
  hdr.appendChild(brand); hdr.appendChild(pill); hdr.appendChild(h('div', 'clockbox', [ctime, cdate]));

  function tick() {
    var d = new Date();
    ctime.textContent = pad2(d.getHours()) + ':' + pad2(d.getMinutes());
    cdate.textContent = d.toLocaleDateString(LANG === 'ar' ? 'ar-EG' : 'en-GB',
      { weekday: 'long', day: 'numeric', month: 'long' });
  }
  tick();
  var iv = setInterval(tick, 10000);
  App.cleanup = function () { clearInterval(iv); };

  /* اللوحات: Live كبيرة، جنبها أفلام ومسلسلات، وتحتهم صف مربعات صغيرة */
  var body = h('div', 'hbody');
  var live = UI.hub({ label: t('live'), icon: 'live', c: C.live, tag: 'LIVE', first: true,
    onOk: function () { go('browse', { kind: 'live' }); } });
  var movies = UI.hub({ label: t('movies'), icon: 'movies', c: C.movies,
    onOk: function () { go('browse', { kind: 'movies' }); } });
  var series = UI.hub({ label: t('series'), icon: 'series', c: C.series,
    onOk: function () { go('browse', { kind: 'series' }); } });
  var row = h('div', 'hrow', [movies, series]);
  var mrow = h('div', 'mrow', [
    UI.mini({ label: t('reload'), icon: 'reload', c: C.mini,
      onOk: function () { Library.clear(pl.id); toast(t('reload')); } }),
    UI.mini({ label: t('change_list'), icon: 'list', c: C.mini,
      onOk: function () { go('playlists'); } }),
    UI.mini({ label: t('settings'), icon: 'settings', c: C.mini,
      onOk: function () { go('settings'); } }),
    UI.mini({ label: t('exit'), icon: 'exit', c: C.exit, onOk: exitApp })
  ]);
  body.appendChild(live);
  body.appendChild(h('div', 'hcol', [row, mrow]));
  wrap.appendChild(hdr);
  wrap.appendChild(body);

  /* انتهاء الاشتراك (لو القائمة Xtream) والعدّادات: بيتملوا في الخلفية من غير ما يعطّلوا الشاشة */
  if (pl.type === 'xtream') {
    Xtream.auth(pl).then(function (r) { UI.fillExpiry(exp, r && r.user_info); }, function () {});
  }
  setTimeout(function () {
    var pairs = [['live', live], ['movies', movies], ['series', series]];
    pairs.forEach(function (pair) {
      Library.get(pl, pair[0]).then(function (l) {
        var c = pair[1].querySelector('.cnt');
        if (c && l) c.textContent = l.length;
      }, function () {});
    });
  }, 600);
  return wrap;
};

/* ===== نافذة (حوار) فوق الشاشة: التنقل جواها بس ===== */
var Dlg = { saved: null };
function openDlg(el, onKey, onBack) {
  var m = document.getElementById('modal');
  Dlg.saved = { back: Nav.onBack, extra: Nav.onExtraKey, focus: document.activeElement };
  m.innerHTML = ''; m.appendChild(h('div', 'dlg', [el])); m.classList.remove('hidden');
  Nav.onExtraKey = onKey || null;
  Nav.onBack = onBack || closeDlg;
}
function closeDlg() {
  var m = document.getElementById('modal');
  m.classList.add('hidden'); m.innerHTML = '';
  if (Dlg.saved) { Nav.onBack = Dlg.saved.back; Nav.onExtraKey = Dlg.saved.extra; var f = Dlg.saved.focus; Dlg.saved = null; if (f && document.body.contains(f)) Nav.focus(f); }
}
/* ترتيب يدوي: OK على عنصر يمسكه، أسهم فوق/تحت تحرّكه، OK تاني يسيبه */
function reorderDlg(title, entries, onChange, onDone) {
  var arr = entries.slice(), grabbed = -1;
  var box = h('div', 'form'), listEl = h('div', 'rolist scroller');
  box.appendChild(h('h1', null, title)); box.appendChild(h('div', 'desc dim', t('reorder_hint'))); box.appendChild(listEl);
  var done = btn(t('done'), 'primary', function () { finish(); });
  box.appendChild(done);
  function finish() { closeDlg(); if (onDone) onDone(arr); }
  function draw(focusIdx) {
    listEl.innerHTML = '';
    arr.forEach(function (e, i) {
      var b = btn((i + 1) + '.  ' + e.label, 'cat' + (i === grabbed ? ' grab' : ''), function () { grabbed = grabbed === i ? -1 : i; draw(i); });
      listEl.appendChild(b);
    });
    if (focusIdx !== undefined && listEl.children[focusIdx]) Nav.focus(listEl.children[focusIdx]);
  }
  function key(e) {
    if (grabbed < 0) return false;
    var k = e.keyCode, K = Nav.KEY, to = k === K.UP ? grabbed - 1 : k === K.DOWN ? grabbed + 1 : -1;
    if (to < 0 || to >= arr.length) return k === K.UP || k === K.DOWN || k === K.LEFT || k === K.RIGHT;
    var x = arr.splice(grabbed, 1)[0]; arr.splice(to, 0, x); grabbed = to;
    if (onChange) onChange(arr); draw(to); return true;
  }
  openDlg(box, key, function () { if (grabbed >= 0) { grabbed = -1; draw(); } else finish(); });
  draw(0);
}

/* ===== المعاينة المصغّرة: آخر قناة اتشغلت في الجلسة (مفيش تشغيل تلقائي لقناة عشوائية) ===== */
var Preview = { item: null };

/* ===== التصفّح ===== */
Screens.browse = function (p) {
  var kind = p.kind, pl = Store.active();
  var wrap = h('div', 'screen browse');
  var side = h('div', 'side scroller');
  var main = h('div', 'main');
  var search = h('input', 'focusable field search');
  search.type = 'text'; search.placeholder = t('search'); search.dir = 'auto';
  var searchRow = h('div', 'searchrow', [search]);
  var grid = h('div', 'grid scroller');
  main.appendChild(searchRow); main.appendChild(grid);
  wrap.appendChild(side); wrap.appendChild(main);

  var FAV = '\u0001fav';
  var favKind = kind === 'live' || kind === 'movies' || kind === 'series' ? kind : null;
  var favSet = {};
  function loadFavs() { favSet = {}; Store.favs(pl.id, favKind).forEach(function (i) { favSet[i] = 1; }); }
  loadFavs();
  var list = [], cats = [], cat = '', q = '', filtered = [], shown = 0;
  var modeKey = 'sc_catmode_' + pl.id + '_' + kind, orderKey = 'sc_catorder_' + pl.id + '_' + kind;
  var catMode = Store.get(modeKey, 'server'), serverCats = [];
  function computeCats() {
    var base = serverCats.slice();
    if (catMode === 'az') base.sort(function (a, b) { return a.toLowerCase() < b.toLowerCase() ? -1 : a.toLowerCase() > b.toLowerCase() ? 1 : 0; });
    else if (catMode === 'mine') {
      var saved = Store.get(orderKey, []), pos = {};
      saved.forEach(function (c, i) { pos[c] = i; });
      var idx = {}; base.forEach(function (c, i) { idx[c] = i; });
      base.sort(function (a, b) {
        var x = pos[a] === undefined ? 1e6 + idx[a] : pos[a], y = pos[b] === undefined ? 1e6 + idx[b] : pos[b];
        return x - y;
      });
    }
    cats = base;
  }
  var pvBox = null, pvVideo = null, pvTimer = null, pvRetry = 0;
  function stopPreview() { clearTimeout(pvTimer); if (pvVideo) { try { pvVideo.pause(); pvVideo.removeAttribute('src'); pvVideo.load(); } catch (e) {} } }
  App.cleanup = stopPreview;
  if (kind === 'live' && Preview.item) {
    var pit = Preview.item;
    pvVideo = document.createElement('video'); pvVideo.setAttribute('autoplay', ''); pvVideo.setAttribute('playsinline', '');
    pvVideo.src = pit.url;
    pvVideo.addEventListener('error', function () { if (pvRetry++ < 3) pvTimer = setTimeout(function () { pvVideo.src = pit.url; pvVideo.load(); var pr = pvVideo.play(); if (pr && pr.catch) pr.catch(function () {}); }, 2500); });
    pvVideo.addEventListener('playing', function () { pvRetry = 0; });
    pvBox = btn('', 'pvbox', function () {
      var i = -1; filtered.forEach(function (x, n) { if (String(x.id) === String(pit.id)) i = n; });
      if (i >= 0) go('player', { list: filtered, index: i, kind: 'live' }); else go('player', { list: [pit], index: 0, kind: 'live' });
    });
    pvBox.appendChild(pvVideo);
    pvBox.appendChild(h('div', 'pvname', pit.name));
    main.insertBefore(pvBox, grid);
    grid.classList.add('withpv');
  }

  function card(item, idx) {
    var b = btn('', 'card ' + (kind === 'live' ? 'wideimg' : 'poster'), function () { open(item, idx); });
    var img = h('div', 'img');
    if (item.logo) {
      var im = document.createElement('img');
      im.src = item.logo; im.onerror = function () { im.parentNode && im.parentNode.removeChild(im); img.textContent = initials(item.name); };
      img.appendChild(im);
    } else img.textContent = initials(item.name);
    b.appendChild(img);
    b.appendChild(h('div', 'ctitle', item.name));
    if (favSet[String(item.id)]) b.classList.add('isfav');
    return b;
  }
  function open(item, idx) {
    if (kind === 'series') { go('series', { item: item }); return; }
    if (CONFIG.REQUIRE_ACTIVATION && !Premium.active) { go('pro'); return; }
    go('player', { list: filtered, index: idx, kind: kind });
  }
  function more() {
    var end = Math.min(filtered.length, shown + CONFIG.CHUNK);
    for (var i = shown; i < end; i++) grid.appendChild(card(filtered[i], i));
    shown = end;
  }
  function refresh() {
    var ql = q.toLowerCase();
    if (cat === FAV) {
      var byId = {}; list.forEach(function (i) { byId[String(i.id)] = i; });
      filtered = Store.favs(pl.id, favKind).map(function (id) { return byId[id]; }).filter(function (i) { return i && (!ql || i.name.toLowerCase().indexOf(ql) >= 0); });
    } else
    filtered = list.filter(function (i) { return (!cat ? true : i.cat === cat) && (!ql || i.name.toLowerCase().indexOf(ql) >= 0); });
    grid.innerHTML = ''; grid.scrollTop = 0; shown = 0;
    if (!filtered.length) grid.appendChild(h('div', 'empty', t('empty')));
    more();
  }
  grid.addEventListener('focusin', function (e) {
    var idx = Array.prototype.indexOf.call(grid.children, e.target);
    if (idx >= 0 && idx >= shown - 9 && shown < filtered.length) more();
  });
  var timer;
  search.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(function () { q = search.value.trim(); refresh(); }, 250); });

  function buildSide() {
    side.innerHTML = '';
    var all = btn(t('all'), 'cat on', function () { setCat(''); });
    all.setAttribute('data-first', '1');
    side.appendChild(all);
    side.appendChild(btn(t('fav'), 'cat fav', function () { setCat(FAV); }));
    side.appendChild(btn('⇅ ' + t('sort'), 'cat sortbtn', openSort));
    cats.forEach(function (c) { side.appendChild(btn(c, 'cat', function () { setCat(c); })); });
  }
  function rebuildSide() { var keep = cat; buildSide(); var bs = side.children; for (var i = 0; i < bs.length; i++) bs[i].classList.toggle('on', (i === 0 && !keep) || (!!keep && keep !== FAV && bs[i].textContent === keep) || (keep === FAV && bs[i].classList.contains('fav'))); }
  function openSort() {
    var box = h('div', 'form');
    box.appendChild(h('h1', null, t('sort')));
    [['server', 'sort_server'], ['mine', 'sort_mine'], ['az', 'sort_az']].forEach(function (m) {
      box.appendChild(btn((catMode === m[0] ? '✓  ' : '') + t(m[1]), 'wide', function () {
        catMode = m[0]; Store.set(modeKey, catMode); closeDlg(); computeCats(); rebuildSide();
      }));
    });
    box.appendChild(btn(t('sort_arrange_cats'), 'wide', function () {
      closeDlg();
      var entries = cats.map(function (c) { return { key: c, label: c }; });
      reorderDlg(t('sort_arrange_cats'), entries, function (a) { Store.set(orderKey, a.map(function (e) { return e.key; })); }, function (a) {
        Store.set(orderKey, a.map(function (e) { return e.key; })); catMode = 'mine'; Store.set(modeKey, 'mine'); computeCats(); rebuildSide();
      });
    }));
    if (favKind) box.appendChild(btn(t('sort_arrange_favs'), 'wide', function () {
      closeDlg();
      var byId = {}; list.forEach(function (i) { byId[String(i.id)] = i; });
      var entries = Store.favs(pl.id, favKind).filter(function (id) { return byId[id]; }).map(function (id) { return { key: id, label: byId[id].name }; });
      if (!entries.length) { toast(t('empty')); return; }
      reorderDlg(t('sort_arrange_favs'), entries, function (a) { Store.set('sc_fav_' + pl.id + '_' + favKind, a.map(function (e) { return e.key; })); }, function (a) {
        Store.set('sc_fav_' + pl.id + '_' + favKind, a.map(function (e) { return e.key; })); if (cat === FAV) refresh();
      });
    }));
    box.appendChild(btn(t('close'), '', closeDlg));
    openDlg(box);
    setTimeout(function () { Nav.focusFirst(); }, 0);
  }
  function setCat(c) {
    cat = c;
    var bs = side.children;
    for (var i = 0; i < bs.length; i++) bs[i].classList.toggle('on', (i === 0 && !c) || (c === FAV ? bs[i].classList.contains('fav') : (!bs[i].classList.contains('fav') && bs[i].textContent === c)));
    refresh();
    Nav.focus(grid.firstChild && grid.firstChild.classList && grid.firstChild.classList.contains('focusable') ? grid.firstChild : search);
  }

  var hint = h('div', 'favhint', t('fav_hint'));
  searchRow.appendChild(hint);
  Nav.onExtraKey = function (e) {
    if (e.keyCode !== Nav.KEY.YELLOW || !favKind) return false;
    var a = document.activeElement;
    var idx = a && a.parentNode === grid ? Array.prototype.indexOf.call(grid.children, a) : -1;
    var item = idx >= 0 ? filtered[idx] : null;
    if (!item) return true;
    var on = Store.toggleFav(pl.id, favKind, item.id);
    loadFavs(); toast(t(on ? 'fav_added' : 'fav_removed'));
    if (cat === FAV && !on) { refresh(); Nav.focus(grid.children[Math.min(idx, grid.children.length - 1)] || search); }
    else a.classList.toggle('isfav', on);
    return true;
  };
  Net.begin(); Progress.set(t('loading'));
  showLoading(t('loading'), function () { goBack(); });
  Library.get(pl, kind).then(function (l) {
    list = l; serverCats = Library.categories(l); computeCats();
    hideLoading(); buildSide(); refresh(); Nav.focusFirst('.cat');
  }, function (err) { if (err && err.message === 'cancelled') return; hideLoading(); toast(t('error_load')); goBack(); });
  return wrap;
};

/* ===== المسلسل ===== */
Screens.series = function (p) {
  var pl = Store.active(), it = p.item;
  var wrap = h('div', 'screen browse');
  var side = h('div', 'side scroller');
  var main = h('div', 'main');
  main.appendChild(h('h1', 'stitle', it.name));
  var grid = h('div', 'grid scroller epgrid');
  main.appendChild(grid);
  wrap.appendChild(side); wrap.appendChild(main);
  var seasons = {};
  function showSeason(sn) {
    var bs = side.children;
    for (var i = 0; i < bs.length; i++) bs[i].classList.toggle('on', bs[i].getAttribute('data-sn') === sn);
    grid.innerHTML = '';
    var eps = seasons[sn] || [];
    eps.forEach(function (e, idx) {
      var b = btn('', 'card ep', function () {
        if (CONFIG.REQUIRE_ACTIVATION && !Premium.active) { go('pro'); return; }
        go('player', { list: eps, index: idx, kind: 'episode' });
      });
      b.appendChild(h('div', 'epnum', String(e.num || idx + 1)));
      b.appendChild(h('div', 'ctitle', e.name));
      grid.appendChild(b);
    });
  }
  Net.begin(); Progress.set(t('loading'));
  showLoading(t('loading'), function () { goBack(); });
  Xtream.seriesInfo(pl, it.seriesId).then(function (s) {
    seasons = s; hideLoading();
    var keys = Object.keys(s).sort(function (a, b) { return parseInt(a, 10) - parseInt(b, 10); });
    keys.forEach(function (sn) {
      var b = btn(t('season') + ' ' + sn, 'cat', function () { showSeason(sn); Nav.focus(grid.firstChild); });
      b.setAttribute('data-sn', sn); side.appendChild(b);
    });
    if (keys.length) { showSeason(keys[0]); Nav.focusFirst('.cat'); } else grid.appendChild(h('div', 'empty', t('empty')));
  }, function (err) { if (err && err.message === 'cancelled') return; hideLoading(); toast(t('error_load')); goBack(); });
  return wrap;
};

/* ===== المشغّل ===== */
Screens.player = function (p) {
  var list = p.list, idx = p.index, isLive = p.kind === 'live';
  var wrap = h('div', 'player');
  var v = document.createElement('video');
  v.setAttribute('autoplay', ''); v.setAttribute('playsinline', '');
  wrap.appendChild(v);
  var ov = h('div', 'pov');
  var title = h('div', 'ptitle'), sub = h('div', 'psub');
  var bar = h('div', 'pbar'), fill = h('div', 'pfill'); bar.appendChild(fill);
  ov.appendChild(title); ov.appendChild(sub); if (!isLive) ov.appendChild(bar);
  // أزرار التحكم على الشاشة (متطلب LG: تشغيل/إيقاف/تقديم/تأخير بدون أزرار الميديا)
  var ctrl = h('div', 'pctrl');
  var bPrev = btn('⏮', 'pbtn', function () { load(idx - 1); });
  var bRew = btn('⏪', 'pbtn', function () { seek(-10); });
  var bPlay = btn('⏸', 'pbtn big', function () { toggle(); });
  var bFf = btn('⏩', 'pbtn', function () { seek(10); });
  var bNext = btn('⏭', 'pbtn', function () { load(idx + 1); });
  bPlay.setAttribute('data-first', '1');
  var favKind = p.kind === 'live' || p.kind === 'movies' ? p.kind : null, favPl = Store.active();
  var bFav = btn('☆', 'pbtn', function () { toggleFav(); });
  function updFav() { var it = list[idx]; bFav.textContent = favKind && favPl && Store.isFav(favPl.id, favKind, it.id) ? '★' : '☆'; }
  function toggleFav() {
    if (!favKind || !favPl) return;
    var on = Store.toggleFav(favPl.id, favKind, list[idx].id); updFav(); toast(t(on ? 'fav_added' : 'fav_removed')); showOv();
  }
  [bPrev, bRew, bPlay, bFf, bNext, bFav].forEach(function (b) { ctrl.appendChild(b); });
  if (isLive) { bRew.style.display = 'none'; bFf.style.display = 'none'; }
  if (!favKind) bFav.style.display = 'none';
  ov.appendChild(ctrl);
  wrap.appendChild(ov);
  var spinTxt = h('div', 'pspintxt', '');
  var spin = h('div', 'pspin hidden', [h('div', 'spin'), spinTxt]);
  wrap.appendChild(spin);
  var err = h('div', 'perr hidden', [h('div', 'etxt', t('play_error'))]);
  var retry = btn(t('retry'), 'primary', function () { load(idx); });
  var bk = btn(t('back'), '', goBack);
  err.appendChild(h('div', 'row', [retry, bk]));
  wrap.appendChild(err);

  var hideT;
  function ovVisible() { return !ov.classList.contains('hidden'); }
  function showOv(focusPlay) {
    var was = ovVisible();
    ov.classList.remove('hidden');
    clearTimeout(hideT);
    hideT = setTimeout(hideOv, 5000);
    if (!was || focusPlay) setTimeout(function () { if (err.classList.contains('hidden')) Nav.focus(bPlay); }, 0);
  }
  function hideOv() {
    ov.classList.add('hidden');
    var a = document.activeElement; if (a && a.blur && wrap.contains(a) && err.classList.contains('hidden')) a.blur();
  }
  function fmt(s) { s = Math.floor(s || 0); var m = Math.floor(s / 60); return (m >= 60 ? Math.floor(m / 60) + ':' + pad2(m % 60) : m) + ':' + pad2(s % 60); }
  var retries = 0, resumeAt = 0, lastProg = Date.now(), lastRecon = 0, reconT;
  /* إعادة اتصال تلقائية لو القناة وقفت أو حصل خطأ */
  function reconnect() {
    clearTimeout(reconT);
    if (retries >= (isLive ? 6 : 3)) { spin.classList.add('hidden'); err.classList.remove('hidden'); Nav.focus(retry); return false; }
    retries++; lastRecon = Date.now(); lastProg = Date.now();
    if (!isLive && v.currentTime > 1) resumeAt = v.currentTime;
    spinTxt.textContent = t('reconnecting') + ' (' + retries + ')';
    spin.classList.remove('hidden');
    var it = list[idx];
    reconT = setTimeout(function () {
      v.src = it.url; v.load();
      var pr = v.play(); if (pr && pr.catch) pr.catch(function () {});
    }, 1200);
    return true;
  }
  v.addEventListener('loadedmetadata', function () { if (resumeAt && !isLive) { try { v.currentTime = resumeAt; } catch (e) {} resumeAt = 0; } });
  var wd = setInterval(function () {
    if (!err.classList.contains('hidden') || v.paused || v.ended) { lastProg = Date.now(); return; }
    if (Date.now() - lastProg > (isLive ? 12000 : 20000)) reconnect();
  }, 3000);
  function load(i) {
    idx = (i + list.length) % list.length;
    var it = list[idx];
    retries = 0; resumeAt = 0; spinTxt.textContent = '';
    err.classList.add('hidden'); spin.classList.remove('hidden');
    updFav();
    title.textContent = it.name; sub.textContent = isLive ? (it.cat || '') : '';
    fill.style.width = '0';
    v.src = it.url; v.load();
    var pr = v.play(); if (pr && pr.catch) pr.catch(function () {});
    showOv();
  }
  v.addEventListener('playing', function () { lastProg = Date.now(); spin.classList.add('hidden'); spinTxt.textContent = ''; err.classList.add('hidden'); bPlay.textContent = '⏸'; });
  v.addEventListener('pause', function () { bPlay.textContent = '▶'; });
  v.addEventListener('play', function () { bPlay.textContent = '⏸'; });
  v.addEventListener('waiting', function () { spin.classList.remove('hidden'); });
  v.addEventListener('error', function () { reconnect(); });
  v.addEventListener('timeupdate', function () {
    lastProg = Date.now(); if (retries && Date.now() - lastRecon > 30000) retries = 0;
    if (isLive || !v.duration) return;
    fill.style.width = (v.currentTime / v.duration * 100) + '%';
    sub.textContent = fmt(v.currentTime) + ' / ' + fmt(v.duration);
  });
  v.addEventListener('ended', function () { if (!isLive && idx < list.length - 1) load(idx + 1); });
  function play() { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); }
  function seek(d) { if (!isLive && v.duration) { v.currentTime = Math.max(0, Math.min(v.duration, v.currentTime + d)); } showOv(); }
  function toggle() { if (v.paused) play(); else v.pause(); showOv(); }
  wrap.addEventListener('mousemove', function () { showOv(); });
  Nav.onExtraKey = function (e) {
    var k = e.keyCode, K = Nav.KEY;
    if (k === K.PLAY) { play(); showOv(); return true; }
    if (k === K.PAUSE) { v.pause(); showOv(); return true; }
    if (k === K.FF) { seek(10); return true; }
    if (k === K.REW) { seek(-10); return true; }
    if (k === K.CHUP) { load(idx + 1); return true; }
    if (k === K.CHDOWN) { load(idx - 1); return true; }
    if (k === K.YELLOW) { toggleFav(); return true; }
    if (!err.classList.contains('hidden')) {   // حالة الخطأ: أزرار الخطأ بالتنقّل العادي، وتغيير القناة شغّال في البث
      if (isLive && k === K.UP) { load(idx + 1); return true; }
      if (isLive && k === K.DOWN) { load(idx - 1); return true; }
      return false;
    }
    if (ovVisible()) {                         // التحكم ظاهر: الأسهم يمين/يسار وOK بتتحرك بين الأزرار
      if (isLive && k === K.UP) { load(idx + 1); return true; }
      if (isLive && k === K.DOWN) { load(idx - 1); return true; }
      showOv();                                 // أي ضغطة بتمدّد وقت الظهور
      if (k === K.UP || k === K.DOWN) return true;
      return false;
    }
    // التحكم مخفي
    if (k === K.ENTER) { showOv(true); return true; }
    if (k === K.UP) { if (isLive) load(idx + 1); else showOv(); return true; }
    if (k === K.DOWN) { if (isLive) load(idx - 1); else showOv(); return true; }
    if (k === K.RIGHT) { if (isLive) showOv(); else seek(10); return true; }
    if (k === K.LEFT) { if (isLive) showOv(); else seek(-10); return true; }
    return false;
  };
  App.cleanup = function () { if (isLive && list[idx]) Preview.item = list[idx]; clearTimeout(hideT); clearTimeout(reconT); clearInterval(wd); try { v.pause(); v.removeAttribute('src'); v.load(); } catch (e) {} };
  setTimeout(function () { load(idx); }, 0);
  return wrap;
};

/* ===== Pro ===== */
Screens.pro = function () {
  var wrap = h('div', 'screen center');
  var box = h('div', 'form');
  var title = h('h1', null, ''), desc = h('div', 'desc', ''), code = h('div', 'code', Premium.code || '');
  var recheck = btn('', 'primary', function () { Premium.refresh(upd); upd(); });
  var back = btn(t('back'), '', goBack);
  var offline = h('div', 'desc dim', t('pro_offline'));
  function upd() {
    if (!document.body.contains(box)) return;
    if (Premium.active) { title.textContent = t('pro_active'); desc.textContent = ''; code.style.display = 'none'; recheck.style.display = 'none'; offline.style.display = 'none'; }
    else {
      title.textContent = t('pro_title'); desc.textContent = t('pro_desc'); code.style.display = ''; recheck.style.display = '';
      recheck.textContent = Premium.checking ? t('pro_checking') : t('pro_check');
      offline.style.display = Premium.lastError ? '' : 'none';
    }
  }
  box.appendChild(h('div', 'crownbig', '♛'));
  box.appendChild(title); box.appendChild(desc); box.appendChild(code); box.appendChild(recheck); box.appendChild(offline); box.appendChild(back);
  wrap.appendChild(box);
  setTimeout(function () { upd(); if (!Premium.active) Premium.refresh(upd); upd(); }, 0);
  return wrap;
};

/* ===== الإعدادات ===== */
Screens.settings = function () {
  var wrap = h('div', 'screen center');
  var box = h('div', 'form');
  box.appendChild(h('h1', null, t('settings')));
  box.appendChild(btn(t('lang') + ':  ' + t('lang_val'), 'wide', function () { setLang(LANG === 'ar' ? 'en' : 'ar'); go('settings', {}, true); }));
  box.appendChild(btn(t('change_list'), 'wide', function () { go('playlists'); }));
  box.appendChild(btn(t('remove'), 'wide', function () {
    var a = Store.active(); if (!a) return;
    Store.remove(a.id); Library.clear(a.id); App.stack = [];
    if (Store.active()) go('home', {}, true); else go('add', { type: 'xtream' }, true);
  }));
  box.appendChild(h('div', 'desc dim', t('about') + ': SC Player webOS ' + CONFIG.VERSION));
  box.appendChild(btn(t('back'), 'wide', goBack));
  wrap.appendChild(box);
  return wrap;
};

/* ===== نسخة التطبيق الحقيقية (من appinfo.json، مش رقم مكتوب بالإيد) ===== */
function loadAppVersion() {
  try {
    var x = new XMLHttpRequest();
    x.open('GET', 'appinfo.json', true);
    x.onload = function () {
      try {
        var a = JSON.parse(x.responseText);
        if (a && a.version) {
          CONFIG.VERSION = a.version;
          if (App.cur && App.cur.name === 'settings') renderScreen();
        }
      } catch (e) {}
    };
    x.send();
  } catch (e) {}
}

/* ===== التشغيل ===== */
(function boot() {
  Theme.load();
  Theme.apply();
  loadAppVersion();
  Nav.init();
  go('splash', {}, true);
  Premium.load();
  Premium.initCode(function () {
    Store.savePlaylists(Store.playlists()); // تشفير أي بيانات قديمة
    setTimeout(function () { App.stack = []; if (Store.active()) go('home', {}, true); else go('add', { type: 'xtream' }, true); }, 1000);
  });
})();
