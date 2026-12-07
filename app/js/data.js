/* طبقة البيانات: تخزين القوايم + Xtream + M3U */
/* تمويه/تشفير خفيف لبيانات الدخول المخزّنة (مربوط بكود الجهاز) */
var Secret = {
  key: function () { return 'scp1|' + ((typeof Premium !== 'undefined' && Premium.code) || 'x'); },
  enc: function (s) {
    if (!s || s.indexOf('enc:') === 0) return s;
    var k = Secret.key(), p = encodeURIComponent(s), o = '';
    for (var i = 0; i < p.length; i++) o += String.fromCharCode(p.charCodeAt(i) ^ k.charCodeAt(i % k.length));
    return 'enc:' + btoa(o);
  },
  dec: function (s) {
    if (!s || s.indexOf('enc:') !== 0) return s;
    try {
      var k = Secret.key(), p = atob(s.substring(4)), o = '';
      for (var i = 0; i < p.length; i++) o += String.fromCharCode(p.charCodeAt(i) ^ k.charCodeAt(i % k.length));
      return decodeURIComponent(o);
    } catch (e) { return ''; }
  }
};

var Store = {
  get: function (k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  playlists: function () {
    return Store.get('sc_playlists', []).map(function (p) {
      var c = {}; for (var k in p) c[k] = p[k];
      if (c.pass) c.pass = Secret.dec(c.pass);
      if (c.url) c.url = Secret.dec(c.url);
      return c;
    });
  },
  savePlaylists: function (l) {
    Store.set('sc_playlists', l.map(function (p) {
      var c = {}; for (var k in p) c[k] = p[k];
      if (c.pass) c.pass = Secret.enc(c.pass);
      if (c.url) c.url = Secret.enc(c.url);
      return c;
    }));
  },
  activeId: function () { return Store.get('sc_active', null); },
  setActive: function (id) { Store.set('sc_active', id); },
  active: function () {
    var id = Store.activeId(), l = Store.playlists();
    for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i];
    return l[0] || null;
  },
  add: function (p) {
    var l = Store.playlists(); p.id = 'p' + Date.now(); l.push(p);
    Store.savePlaylists(l); Store.setActive(p.id); return p;
  },
  remove: function (id) {
    var l = Store.playlists().filter(function (p) { return p.id !== id; });
    Store.savePlaylists(l); Store.setActive(l.length ? l[0].id : null);
  }
};

/* طلبات الشبكة (XHR علشان تشتغل على كروميوم القديم في webOS) */
var Net = {
  active: [], cancelled: false,
  begin: function () { Net.cancelled = false; Progress.reset(); },
  cancelAll: function () {
    Net.cancelled = true;
    Net.active.slice().forEach(function (x) { try { x.abort(); } catch (e) {} });
    Net.active = [];
  }
};
/* تقدّم التحميل: مرحلة + حجم + محاولات */
var Progress = {
  text: '', note: '', bytes: 0, t0: 0,
  reset: function () { Progress.text = ''; Progress.note = ''; Progress.bytes = 0; Progress.t0 = Date.now(); },
  set: function (txt) { Progress.text = txt; Progress.note = ''; }
};
/* GET مع إعادة محاولة تلقائية (شبكة/مهلة/5xx) وإلغاء وتتبّع الحجم */
function httpGet(url, asJson, timeoutMs, tries) {
  tries = tries === undefined ? 3 : tries;
  return new Promise(function (resolve, reject) {
    var n = 0;
    (function attempt() {
      n++;
      var x = new XMLHttpRequest(), done = false; x._l = 0;
      Net.active.push(x);
      function drop() { var i = Net.active.indexOf(x); if (i >= 0) Net.active.splice(i, 1); }
      function fail(err, retry) {
        if (done) return; done = true; drop();
        if (Net.cancelled) { reject(new Error('cancelled')); return; }
        if (retry && n < tries) {
          Progress.note = t('retrying') + ' (' + (n + 1) + '/' + tries + ')';
          setTimeout(function () { if (Net.cancelled) reject(new Error('cancelled')); else attempt(); }, 900 * n);
        } else reject(err);
      }
      x.open('GET', url, true);
      x.timeout = timeoutMs || 60000;
      x.onprogress = function (e) { Progress.bytes += (e.loaded || 0) - x._l; x._l = e.loaded || 0; };
      x.onload = function () {
        if (done) return;
        if (x.status >= 500 || x.status === 0 || x.status === 429) { fail(new Error('HTTP ' + x.status), true); return; }
        if (x.status < 200 || x.status >= 300) { fail(new Error('HTTP ' + x.status), false); return; }
        done = true; drop();
        if (!asJson) { resolve(x.responseText); return; }
        try { resolve(JSON.parse(x.responseText)); } catch (e) { reject(new Error('parse')); }
      };
      x.onerror = function () { fail(new Error('network'), true); };
      x.ontimeout = function () { fail(new Error('timeout'), true); };
      x.onabort = function () { fail(new Error('cancelled'), false); };
      x.send();
    })();
  });
}

/* كاش على IndexedDB: الدخول التاني فوري */
var Cache = {
  db: null, TTL: 24 * 3600 * 1000,
  open: function () {
    if (Cache._p) return Cache._p;
    Cache._p = new Promise(function (res) {
      try {
        var r = indexedDB.open('scp', 1);
        r.onupgradeneeded = function () { r.result.createObjectStore('lists'); };
        r.onsuccess = function () { Cache.db = r.result; res(Cache.db); };
        r.onerror = function () { res(null); };
      } catch (e) { res(null); }
    });
    return Cache._p;
  },
  get: function (k) {
    return Cache.open().then(function (db) {
      if (!db) return null;
      return new Promise(function (res) {
        try { var q = db.transaction('lists').objectStore('lists').get(k); q.onsuccess = function () { res(q.result || null); }; q.onerror = function () { res(null); }; } catch (e) { res(null); }
      });
    });
  },
  put: function (k, v) {
    Cache.open().then(function (db) { if (!db) return; try { db.transaction('lists', 'readwrite').objectStore('lists').put(v, k); } catch (e) {} });
  },
  clear: function (pid) {
    Cache.open().then(function (db) {
      if (!db) return;
      try { var st = db.transaction('lists', 'readwrite').objectStore('lists');
        ['live', 'movies', 'series'].forEach(function (kd) { st.delete(pid + ':' + kd); }); } catch (e) {}
    });
  }
};

function normServer(s) {
  s = (s || '').trim();
  if (!/^https?:\/\//i.test(s)) s = 'http://' + s;
  return s.replace(/\/player_api\.php.*$/i, '').replace(/\/+$/, '');
}

/* ===== Xtream ===== */
/* ترتيب العناصر والتصنيفات زي ترتيب السيرفر */
function orderByServer(items, catsArr) {
  var names = [], idx = {};
  (catsArr || []).forEach(function (c) { var n = c.category_name; if (n != null && idx[n] === undefined) { idx[n] = names.length; names.push(n); } });
  items.forEach(function (it, i) { it._i = i; });
  items.sort(function (a, b) {
    var x = idx[a.cat] === undefined ? 1e9 : idx[a.cat], y = idx[b.cat] === undefined ? 1e9 : idx[b.cat];
    return x - y || a._i - b._i;
  });
  items.catOrder = names;
  return items;
}

var Xtream = {
  api: function (p, action, extra) {
    var base = normServer(p.server);
    var u = base + '/player_api.php?username=' + encodeURIComponent(p.user) + '&password=' + encodeURIComponent(p.pass);
    if (action) u += '&action=' + action;
    if (extra) u += extra;
    return httpGet(u, true);
  },
  auth: function (p) { return Xtream.api(p, null); },
  m3uUrl: function (p) {
    return normServer(p.server) + '/get.php?username=' + encodeURIComponent(p.user) + '&password=' + encodeURIComponent(p.pass) + '&type=m3u_plus&output=ts';
  },
  catMap: function (arr) {
    var m = {};
    (arr || []).forEach(function (c) { m[String(c.category_id)] = c.category_name; });
    return m;
  },
  live: function (p) {
    var base = normServer(p.server);
    return Promise.all([Xtream.api(p, 'get_live_categories'), Xtream.api(p, 'get_live_streams')]).then(function (r) {
      var cm = Xtream.catMap(r[0]);
      return orderByServer((r[1] || []).map(function (s) {
        return { id: s.stream_id, name: s.name, logo: s.stream_icon, cat: cm[String(s.category_id)] || '', kind: 'live',
          url: base + '/live/' + encodeURIComponent(p.user) + '/' + encodeURIComponent(p.pass) + '/' + s.stream_id + '.m3u8' };
      }), r[0]);
    });
  },
  movies: function (p) {
    var base = normServer(p.server);
    return Promise.all([Xtream.api(p, 'get_vod_categories'), Xtream.api(p, 'get_vod_streams')]).then(function (r) {
      var cm = Xtream.catMap(r[0]);
      return orderByServer((r[1] || []).map(function (s) {
        return { id: s.stream_id, name: s.name, logo: s.stream_icon, cat: cm[String(s.category_id)] || '', kind: 'movie',
          url: base + '/movie/' + encodeURIComponent(p.user) + '/' + encodeURIComponent(p.pass) + '/' + s.stream_id + '.' + (s.container_extension || 'mp4') };
      }), r[0]);
    });
  },
  series: function (p) {
    return Promise.all([Xtream.api(p, 'get_series_categories'), Xtream.api(p, 'get_series')]).then(function (r) {
      var cm = Xtream.catMap(r[0]);
      return orderByServer((r[1] || []).map(function (s) {
        return { id: s.series_id, name: s.name, logo: s.cover, cat: cm[String(s.category_id)] || '', kind: 'series', seriesId: s.series_id };
      }), r[0]);
    });
  },
  seriesInfo: function (p, id) {
    var base = normServer(p.server);
    return Xtream.api(p, 'get_series_info', '&series_id=' + id).then(function (d) {
      var seasons = {};
      var eps = d.episodes || {};
      Object.keys(eps).forEach(function (sn) {
        seasons[sn] = (eps[sn] || []).map(function (e) {
          return { id: e.id, name: e.title || ('E' + e.episode_num), logo: e.info && e.info.movie_image, kind: 'episode', num: e.episode_num,
            url: base + '/series/' + encodeURIComponent(p.user) + '/' + encodeURIComponent(p.pass) + '/' + e.id + '.' + (e.container_extension || 'mp4') };
        });
      });
      var i = d.info || {};
      return { seasons: seasons, info: { plot: i.plot || '', genre: i.genre || '', cast: i.cast || '',
        rating: i.rating || '', year: String(i.releaseDate || i.releasedate || '').slice(0, 4), cover: i.cover || '' } };
    });
  },
  /* تفاصيل فيلم (القصة/التقييم/النوع/المدة) — زي MediaHeader في الأندرويد */
  vodInfo: function (p, id) {
    return Xtream.api(p, 'get_vod_info', '&vod_id=' + id).then(function (d) {
      var i = (d && d.info) || {};
      return { plot: i.plot || i.description || '', genre: i.genre || '', rating: i.rating || '',
        year: String(i.releasedate || i.release_date || '').slice(0, 4), duration: i.duration || '',
        cast: i.cast || '', director: i.director || '', backdrop: i.backdrop_path || i.movie_image || '' };
    });
  }
};

/* ===== M3U ===== */
var M3U = {
  parse: function (text) {
    var out = { live: [], movies: [], series: [] };
    var lines = text.split(/\r?\n/), cur = null, n = 0;
    for (var i = 0; i < lines.length; i++) {
      var l = lines[i].trim();
      if (!l) continue;
      if (l.indexOf('#EXTINF') === 0) {
        var logo = /tvg-logo="([^"]*)"/i.exec(l), grp = /group-title="([^"]*)"/i.exec(l);
        cur = { name: l.substring(l.lastIndexOf(',') + 1).trim(), logo: logo ? logo[1] : '', cat: grp ? grp[1] : '' };
      } else if (l.charAt(0) !== '#' && cur) {
        cur.url = l; cur.id = ++n;
        if (/\/movie\//i.test(l)) { cur.kind = 'movie'; out.movies.push(cur); }
        else if (/\/series\//i.test(l)) { cur.kind = 'movie'; out.series.push(cur); }
        else { cur.kind = 'live'; out.live.push(cur); }
        cur = null;
      }
    }
    return out;
  }
};

/* ===== مدير القوايم: بيحمّل ويخزّن في الذاكرة ===== */
var Library = {
  cache: {}, m3u: null,
  reset: function () { Library.cache = {}; Library.m3u = null; },
  clear: function (pid) { Library.reset(); if (pid) Cache.clear(pid); },
  get: function (p, kind) {
    var key = p.id + ':' + kind;
    if (Library.cache[key]) return Promise.resolve(Library.cache[key]);
    return Cache.get(key).then(function (c) {
      if (c && c.items && Date.now() - c.t < Cache.TTL) {
        c.items.catOrder = c.catOrder || []; Library.cache[key] = c.items; return c.items;
      }
      var pr;
      if (p.type === 'xtream') {
        Progress.set(t(kind === 'live' ? 'st_live' : kind === 'movies' ? 'st_movies' : 'st_series'));
        pr = kind === 'live' ? Xtream.live(p) : kind === 'movies' ? Xtream.movies(p) : Xtream.series(p);
      } else {
        Progress.set(t('st_playlist'));
        var src = Library.m3u ? Promise.resolve(Library.m3u) : httpGet(p.url, false, 120000).then(function (txt) {
          Progress.set(t('st_parse'));
          return new Promise(function (r) { setTimeout(function () { r(M3U.parse(txt)); }, 30); });
        }).then(function (o) {
          Library.m3u = o;
          ['live', 'movies', 'series'].forEach(function (kd) { Cache.put(p.id + ':' + kd, { t: Date.now(), items: o[kd], catOrder: [] }); });
          return o;
        });
        pr = src.then(function (o) { return o[kind]; });
      }
      return pr.then(function (list) {
        Library.cache[key] = list;
        if (p.type === 'xtream') Cache.put(key, { t: Date.now(), items: list, catOrder: list.catOrder || [] });
        return list;
      });
    });
  },
  /* التصنيفات بترتيب السيرفر */
  categories: function (list) {
    var present = {}, out = [];
    list.forEach(function (i) { if (i.cat) present[i.cat] = 1; });
    (list.catOrder || []).forEach(function (c) { if (present[c]) { out.push(c); present[c] = 2; } });
    list.forEach(function (i) { if (i.cat && present[i.cat] === 1) { present[i.cat] = 2; out.push(i.cat); } });
    return out;
  }
};

/* ===== المفضلة (لكل قائمة ولكل نوع) ===== */
Store.favs = function (pid, kind) { return Store.get('sc_fav_' + pid + '_' + kind, []); };
Store.isFav = function (pid, kind, id) { return Store.favs(pid, kind).indexOf(String(id)) >= 0; };
Store.toggleFav = function (pid, kind, id) {
  var l = Store.favs(pid, kind), i = l.indexOf(String(id)), on = i < 0;
  if (on) l.push(String(id)); else l.splice(i, 1);
  Store.set('sc_fav_' + pid + '_' + kind, l);
  return on;
};

/* ===== سجل المشاهدة: آخر ما اتشغّل + موضع التوقف (بديل UserPrefs.recents/PositionStore في الأندرويد) ===== */
Store.recents = function (pid, kind) { return Store.get('sc_rec_' + pid + '_' + kind, []); };
Store.pushRecent = function (pid, kind, id) {
  if (!pid || id === undefined || id === null) return;
  var l = Store.recents(pid, kind).filter(function (x) { return String(x) !== String(id); });
  l.unshift(String(id));
  if (l.length > 80) l.length = 80;
  Store.set('sc_rec_' + pid + '_' + kind, l);
};
Store.progress = function (id) { return Store.get('sc_pos_' + id, 0) || 0; };
Store.setProgress = function (id, f) { if (!(f >= 0)) return; Store.set('sc_pos_' + id, Math.round(f * 1000) / 1000); };
Store.clearProgress = function (id) { try { localStorage.removeItem('sc_pos_' + id); } catch (e) {} };
