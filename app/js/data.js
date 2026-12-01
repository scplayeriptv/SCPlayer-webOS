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
function httpGet(url, asJson, timeoutMs) {
  return new Promise(function (resolve, reject) {
    var x = new XMLHttpRequest();
    x.open('GET', url, true);
    x.timeout = timeoutMs || 60000;
    x.onload = function () {
      if (x.status < 200 || x.status >= 300) { reject(new Error('HTTP ' + x.status)); return; }
      if (!asJson) { resolve(x.responseText); return; }
      try { resolve(JSON.parse(x.responseText)); } catch (e) { reject(e); }
    };
    x.onerror = function () { reject(new Error('network')); };
    x.ontimeout = function () { reject(new Error('timeout')); };
    x.send();
  });
}

function normServer(s) {
  s = (s || '').trim();
  if (!/^https?:\/\//i.test(s)) s = 'http://' + s;
  return s.replace(/\/player_api\.php.*$/i, '').replace(/\/+$/, '');
}

/* ===== Xtream ===== */
var Xtream = {
  api: function (p, action, extra) {
    var base = normServer(p.server);
    var u = base + '/player_api.php?username=' + encodeURIComponent(p.user) + '&password=' + encodeURIComponent(p.pass);
    if (action) u += '&action=' + action;
    if (extra) u += extra;
    return httpGet(u, true);
  },
  auth: function (p) { return Xtream.api(p, null); },
  catMap: function (arr) {
    var m = {};
    (arr || []).forEach(function (c) { m[String(c.category_id)] = c.category_name; });
    return m;
  },
  live: function (p) {
    var base = normServer(p.server);
    return Promise.all([Xtream.api(p, 'get_live_categories'), Xtream.api(p, 'get_live_streams')]).then(function (r) {
      var cm = Xtream.catMap(r[0]);
      return (r[1] || []).map(function (s) {
        return { id: s.stream_id, name: s.name, logo: s.stream_icon, cat: cm[String(s.category_id)] || '', kind: 'live',
          url: base + '/live/' + encodeURIComponent(p.user) + '/' + encodeURIComponent(p.pass) + '/' + s.stream_id + '.m3u8' };
      });
    });
  },
  movies: function (p) {
    var base = normServer(p.server);
    return Promise.all([Xtream.api(p, 'get_vod_categories'), Xtream.api(p, 'get_vod_streams')]).then(function (r) {
      var cm = Xtream.catMap(r[0]);
      return (r[1] || []).map(function (s) {
        return { id: s.stream_id, name: s.name, logo: s.stream_icon, cat: cm[String(s.category_id)] || '', kind: 'movie',
          url: base + '/movie/' + encodeURIComponent(p.user) + '/' + encodeURIComponent(p.pass) + '/' + s.stream_id + '.' + (s.container_extension || 'mp4') };
      });
    });
  },
  series: function (p) {
    return Promise.all([Xtream.api(p, 'get_series_categories'), Xtream.api(p, 'get_series')]).then(function (r) {
      var cm = Xtream.catMap(r[0]);
      return (r[1] || []).map(function (s) {
        return { id: s.series_id, name: s.name, logo: s.cover, cat: cm[String(s.category_id)] || '', kind: 'series', seriesId: s.series_id };
      });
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
      return seasons;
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
  get: function (p, kind) {
    var key = p.id + ':' + kind;
    if (Library.cache[key]) return Promise.resolve(Library.cache[key]);
    var pr;
    if (p.type === 'xtream') {
      pr = kind === 'live' ? Xtream.live(p) : kind === 'movies' ? Xtream.movies(p) : Xtream.series(p);
    } else {
      var src = Library.m3u ? Promise.resolve(Library.m3u) : httpGet(p.url, false, 120000).then(function (txt) { Library.m3u = M3U.parse(txt); return Library.m3u; });
      pr = src.then(function (o) { return o[kind]; });
    }
    return pr.then(function (list) { Library.cache[key] = list; return list; });
  },
  categories: function (list) {
    var seen = {}, out = [];
    list.forEach(function (i) { if (i.cat && !seen[i.cat]) { seen[i.cat] = 1; out.push(i.cat); } });
    return out;
  }
};
