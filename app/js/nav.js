/* تنقّل بالريموت: أسهم (اتجاهي حسب المكان على الشاشة) + OK + رجوع */
var Nav = {
  KEY: { LEFT: 37, UP: 38, RIGHT: 39, DOWN: 40, ENTER: 13, BACK: 461, ESC: 27, BACKSPACE: 8,
         YELLOW: 405, PLAY: 415, PAUSE: 19, STOP: 413, FF: 417, REW: 412, CHUP: 427, CHDOWN: 428 },
  onBack: null,       // بيتحدّد من الشاشة الحالية
  onExtraKey: null,   // مفاتيح خاصة بالشاشة (مشغّل..)
  root: function () {
    var m = document.getElementById('modal');
    return m && !m.classList.contains('hidden') ? m : document.getElementById('app');
  },
  items: function () {
    var all = Nav.root().querySelectorAll('.focusable');
    var out = [];
    for (var i = 0; i < all.length; i++) {
      var r = all[i].getBoundingClientRect();
      if (r.width > 0 && r.height > 0 && !all[i].disabled) out.push(all[i]);
    }
    return out;
  },
  focus: function (el) {
    if (!el) return;
    el.focus();
    Nav.ensureVisible(el);
  },
  focusFirst: function (sel) {
    var root = Nav.root();
    var el = (sel && root.querySelector(sel)) || root.querySelector('.focusable[data-first]') || Nav.items()[0];
    Nav.focus(el);
  },
  ensureVisible: function (el) {
    var p = el.parentNode;
    while (p && p !== document.body) {
      if (p.classList && p.classList.contains('scroller')) {
        var pr = p.getBoundingClientRect(), er = el.getBoundingClientRect();
        var pad = 30;
        if (er.top < pr.top + pad) p.scrollTop -= (pr.top + pad - er.top);
        else if (er.bottom > pr.bottom - pad) p.scrollTop += (er.bottom - pr.bottom + pad);
        break;
      }
      p = p.parentNode;
    }
  },
  editing: false,
  _switching: false,
  /* خانات الإدخال بتبقى readOnly وهي متحدّدة (بدون كيبورد)، وOK بيفتح كيبورد webOS */
  edit: function (inp) {
    if (!inp) return;
    Nav._switching = true;
    inp.readOnly = false; Nav.editing = true;
    inp.blur();
    setTimeout(function () {
      inp.focus();
      try { var n = inp.value.length; inp.setSelectionRange(n, n); } catch (e) {}
      Nav._switching = false;
    }, 40);
  },
  endEdit: function (inp, advance) {
    Nav._switching = true;
    Nav.editing = false; inp.readOnly = true;
    inp.blur(); inp.focus();
    Nav._switching = false;
    if (advance) Nav.move('down');
  },
  move: function (dir) { Nav.moveFrom(document.activeElement, dir); },
  moveFrom: function (cur, dir) {
    var items = Nav.items();
    if (!cur || !cur.classList || !cur.classList.contains('focusable') || items.indexOf(cur) < 0) { Nav.focusFirst(); return; }
    var r = cur.getBoundingClientRect(), ox = r.left + r.width / 2, oy = r.top + r.height / 2;
    var best = null, bs = 1e12;
    for (var i = 0; i < items.length; i++) {
      var el = items[i]; if (el === cur) continue;
      var q = el.getBoundingClientRect(), cx = q.left + q.width / 2, cy = q.top + q.height / 2;
      var dx = cx - ox, dy = cy - oy, horiz = dir === 'left' || dir === 'right';
      var ok = dir === 'left' ? q.right <= r.left + r.width * 0.5 + 1 && dx < 0
        : dir === 'right' ? q.left >= r.right - r.width * 0.5 - 1 && dx > 0
        : dir === 'up' ? q.bottom <= r.top + r.height * 0.5 + 1 && dy < 0
        : q.top >= r.bottom - r.height * 0.5 - 1 && dy > 0;
      if (!ok) continue;
      var prim = horiz ? Math.abs(dx) : Math.abs(dy), sec = horiz ? Math.abs(dy) : Math.abs(dx);
      // المسافة الجانبية = صفر لو العنصرين متداخلين في المحور التاني (خانات عريضة)
      var gap = horiz ? Math.max(0, Math.max(q.top - r.bottom, r.top - q.bottom)) : Math.max(0, Math.max(q.left - r.right, r.left - q.right));
      var edge = horiz ? Math.abs(q.top - r.top) : Math.abs(q.left - r.left);
      var sc = prim + gap * 3 + (edge + sec) * 0.15;
      if (sc < bs) { bs = sc; best = el; }
    }
    if (best) Nav.focus(best);
  },
  init: function () {
    document.addEventListener('keydown', function (e) {
      var k = e.keyCode, a = document.activeElement, typing = a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA');
      if (Nav.onExtraKey && Nav.onExtraKey(e) === true) { e.preventDefault(); return; }
      if (typing && !a.readOnly) {
        // وضع الكتابة (كيبورد webOS مفتوح)
        if (k === Nav.KEY.ENTER) { e.preventDefault(); Nav.endEdit(a, true); }
        else if (k === Nav.KEY.BACK || k === Nav.KEY.ESC) { e.preventDefault(); Nav.endEdit(a, false); }
        else if (k === Nav.KEY.UP || k === Nav.KEY.DOWN) { e.preventDefault(); Nav.endEdit(a, false); Nav.move(k === Nav.KEY.UP ? 'up' : 'down'); }
        return;
      }
      if (k === Nav.KEY.LEFT) { e.preventDefault(); Nav.move('left'); }
      else if (k === Nav.KEY.RIGHT) { e.preventDefault(); Nav.move('right'); }
      else if (k === Nav.KEY.UP) { e.preventDefault(); Nav.move('up'); }
      else if (k === Nav.KEY.DOWN) { e.preventDefault(); Nav.move('down'); }
      else if (k === Nav.KEY.ENTER) {
        if (a && a.classList && a.classList.contains('focusable')) {
          e.preventDefault();
          if (a.tagName === 'INPUT') Nav.edit(a); else a.click();
        }
      } else if (k === Nav.KEY.BACK || k === Nav.KEY.ESC || k === Nav.KEY.BACKSPACE) {
        e.preventDefault();
        if (Nav.onBack) Nav.onBack();
      }
    });
    // المؤشر (Magic Remote): الفوكس يتبع الماوس
    document.addEventListener('mouseover', function (e) {
      var el = e.target; while (el && el !== document.body) {
        if (el.classList && el.classList.contains('focusable')) { if (el !== document.activeElement && !Nav.editing) el.focus(); return; }
        el = el.parentNode;
      }
    });
    // لو الكيبورد اتقفل (رجوع من الكيبورد نفسه): نرجّع الخانة readOnly
    document.addEventListener('blur', function (e) {
      var t = e.target;
      if (t && t.tagName === 'INPUT' && !t.readOnly && !Nav._switching) { t.readOnly = true; Nav.editing = false; }
    }, true);
    // المؤشر: كليك على خانة يفتح الكتابة
    document.addEventListener('click', function (e) {
      var t = e.target;
      if (t && t.tagName === 'INPUT' && t.readOnly && t.classList.contains('focusable')) Nav.edit(t);
    });
  }
};
