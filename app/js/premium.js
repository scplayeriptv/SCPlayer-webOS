/* التفعيل (Pro): كود الجهاز شكل MAC + قراءة activations.txt */
var Premium = {
  active: false, checking: false, lastError: false, code: null,

  /* بيحاول ياخد معرّف الجهاز من نظام LG (LGUDID)، وإلا بيولّد كود ثابت ويخزّنه */
  initCode: function (done) {
    var stored = null;
    try { stored = localStorage.getItem('sc_devcode'); } catch (e) {}
    if (stored) { Premium.code = stored; done(); return; }
    function fallback() {
      var hex = '';
      for (var i = 0; i < 12; i++) hex += Math.floor(Math.random() * 16).toString(16);
      Premium.save(hex, done);
    }
    try {
      if (window.PalmServiceBridge) {
        var b = new PalmServiceBridge(), fired = false;
        b.onservicecallback = function (msg) {
          if (fired) return; fired = true;
          try {
            var r = JSON.parse(msg), id = r.idList && r.idList[0] && r.idList[0].idValue;
            var hex = (id || '').replace(/[^0-9a-fA-F]/g, '');
            if (hex.length >= 12) { Premium.save(hex.substring(0, 12), done); return; }
          } catch (e) {}
          fallback();
        };
        b.call('luna://com.webos.service.sm/deviceid/getIDs', JSON.stringify({ idType: ['LGUDID'] }));
        setTimeout(function () { if (!fired) { fired = true; fallback(); } }, 1500);
        return;
      }
    } catch (e) {}
    fallback();
  },
  save: function (hex, done) {
    hex = hex.toUpperCase();
    Premium.code = hex.match(/.{2}/g).join(':');
    try { localStorage.setItem('sc_devcode', Premium.code); } catch (e) {}
    done();
  },
  norm: function (s) { return (s || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); },

  load: function () {
    var v = Store.get('sc_pro', null);
    Premium.active = !!(v && v.on && (!v.until || v.until >= Date.now()));
  },

  refresh: function (cb) {
    if (Premium.checking) return;
    Premium.checking = true;
    var me = Premium.norm(Premium.code), on = false, until = 0, ok = false;
    httpGet(CONFIG.ACTIVATIONS_URL + '?t=' + Date.now(), false, 8000).then(function (txt) {
      ok = true;
      txt.split(/\r?\n/).forEach(function (raw) {
        var line = raw.split('#')[0].trim();
        if (!line) return;
        var parts = line.split(/[,; \t]+/);
        if (Premium.norm(parts[0]) !== me) return;
        var u = 0;
        if (parts[1]) { var d = new Date(parts[1] + 'T23:59:59'); if (!isNaN(d.getTime())) u = d.getTime(); }
        if (!u || u >= Date.now()) { on = true; until = u; }
      });
    }, function (e) {
      if (e && /HTTP 404/.test(e.message)) ok = true; // الملف مش موجود = محدش مفعّل
    }).then(function () {
      if (ok) Store.set('sc_pro', { on: on, until: until });
      Premium.load();
      Premium.lastError = !ok;
      Premium.checking = false;
      if (cb) cb();
    });
  }
};
