/* ===== مكوّنات الواجهة المشتركة =====
   نفس مفردات تطبيق الأندرويد: لوحة كبيرة (HubPanel) بميدالية وعدّاد وشريط لون،
   ومربع صغير (Tile3D) بحافة سميكة، وكبسولة زجاجية (TopPill). كلها أزرار بتشتغل
   بالفوكس بتاع الريموت (.focusable) زي باقي الشاشات. */

var SVG_HEAD = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">';

var ICONS = {
  live:     '<rect x="2.5" y="7.5" width="19" height="13" rx="2.6"/><path d="M8 3.2l4 4.3 4-4.3"/>',
  movies:   '<rect x="2.5" y="4.5" width="19" height="15" rx="2.6"/><path d="M7 4.5v15M17 4.5v15M2.5 9.6H7M17 9.6h4.5M2.5 14.4H7M17 14.4h4.5"/>',
  series:   '<path d="M12 3l9 4.6-9 4.6-9-4.6L12 3z"/><path d="M3 12.2l9 4.6 9-4.6"/><path d="M3 16.6l9 4.6 9-4.6"/>',
  reload:   '<path d="M20.2 12a8.2 8.2 0 1 1-2.4-5.8"/><path d="M20.5 3.6v4.6h-4.6"/>',
  list:     '<path d="M4 6.5h16M4 12h16M4 17.5h10"/>',
  settings: '<path d="M3.5 7h9M17.5 7h3M3.5 17h3M11.5 17h9M3.5 12h5M13.5 12h7"/><circle cx="15" cy="7" r="2.4"/><circle cx="9.5" cy="17" r="2.4"/><circle cx="11.5" cy="12" r="2.4"/>',
  exit:     '<path d="M15 4h3.4A1.6 1.6 0 0 1 20 5.6v12.8A1.6 1.6 0 0 1 18.4 20H15"/><path d="M10 8.2L6 12l4 3.8"/><path d="M6 12h8.5"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.6"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'
};

function mk(tag, cls, content) {
  var e = document.createElement(tag);
  if (cls) e.className = cls;
  if (content !== undefined && content !== null) {
    if (typeof content === 'string') e.textContent = content;
    else if (content.nodeType) e.appendChild(content);
    else for (var i = 0; i < content.length; i++) e.appendChild(content[i]);
  }
  return e;
}

var UI = {
  iconEl: function (name, cls) {
    var s = mk('span', 'ico' + (cls ? ' ' + cls : ''));
    s.innerHTML = SVG_HEAD + (ICONS[name] || '') + '</svg>';
    return s;
  },

  /* لوحة كبيرة: ميدالية + عدّاد + وسم LIVE + عنوان + شريط لون + سهم */
  hub: function (o) {
    var b = mk('button', 'focusable hub');
    b.style.setProperty('--h1', o.c[0]);
    b.style.setProperty('--h2', o.c[1]);
    if (o.first) b.setAttribute('data-first', '1');
    b.onclick = o.onOk || function () {};
    b.appendChild(mk('div', 'orb'));
    b.appendChild(mk('div', 'gloss'));
    b.appendChild(UI.iconEl(o.icon, 'mark'));
    var med = mk('div', 'med');
    med.appendChild(UI.iconEl(o.icon));
    b.appendChild(med);
    var cnt = mk('div', 'cnt', o.count === undefined || o.count === null ? '' : String(o.count));
    b.appendChild(cnt);
    if (o.tag) {
      var tag = mk('div', 'tag');
      tag.appendChild(mk('div', 'dot'));
      tag.appendChild(mk('span', null, o.tag));
      b.appendChild(tag);
    }
    b.appendChild(mk('div', 'hlabel', o.label));
    b.appendChild(mk('div', 'hbar'));
    b.appendChild(mk('div', 'arrow', LANG === 'ar' ? '‹' : '›'));
    return b;
  },

  /* مربع صغير */
  mini: function (o) {
    var b = mk('button', 'focusable mtile');
    b.style.setProperty('--h1', o.c[0]);
    b.style.setProperty('--h2', o.c[1]);
    b.onclick = o.onOk || function () {};
    var med = mk('div', 'med2');
    med.appendChild(UI.iconEl(o.icon));
    b.appendChild(med);
    b.appendChild(mk('div', 'mlabel', o.label));
    return b;
  },


  /* بوستر 2:3 زي PosterCard في الأندرويد: صورة + تدرّج + عنوان + نجمة مفضلة + شريط تقدّم */
  poster: function (o) {
    var b = mk('button', 'focusable pcard');
    b.onclick = o.onOk || function () {};
    var img = mk('div', 'pimg');
    if (o.item.logo) {
      var im = document.createElement('img');
      im.src = o.item.logo;
      im.onerror = function () { if (im.parentNode) im.parentNode.removeChild(im); img.appendChild(mk('div', 'pfall', initials(o.item.name))); };
      img.appendChild(im);
    } else img.appendChild(mk('div', 'pfall', initials(o.item.name)));
    b.appendChild(img);
    b.appendChild(mk('div', 'pgrad'));
    b.appendChild(mk('div', 'ptitle', o.item.name));
    if (o.fav) b.appendChild(mk('div', 'pstar', '\u2605'));
    if (o.progress && o.progress > 0.01) {
      var bar = mk('div', 'pbar'), f = mk('div', 'pfill');
      f.style.width = Math.min(100, Math.round(o.progress * 100)) + '%';
      bar.appendChild(f); b.appendChild(bar);
    }
    return b;
  },

  /* صف تصنيف بالعدّاد (زي CategoryRow في الأندرويد) */
  crow: function (o) {
    var b = mk('button', 'focusable crow' + (o.selected ? ' on' : ''));
    b.onclick = o.onOk || function () {};
    b.appendChild(mk('div', 'cbar'));
    b.appendChild(mk('div', 'clabel', o.label));
    if (o.count !== undefined && o.count !== null) b.appendChild(mk('div', 'ccount', String(o.count)));
    return b;
  },

  /* كبسولة انتهاء الاشتراك: بتتملي بعد ما يرد السيرفر (زي ExpiryPill في الأندرويد) */
  fillExpiry: function (el, userInfo) {
    if (!el) return;
    var exp = userInfo && userInfo.exp_date;
    var has = exp && exp !== 'null' && exp !== '' && String(exp) !== '0';
    el.innerHTML = '';
    el.appendChild(UI.iconEl('calendar'));
    el.appendChild(mk('div', 'exlbl', t('expires')));
    if (!has) {
      el.appendChild(mk('div', 'exval', t('unlimited')));
      el.classList.remove('hidden');
      return;
    }
    var ms = parseInt(exp, 10) * 1000;
    var d = new Date(ms);
    var days = Math.floor((ms - Date.now()) / 86400000);
    var color = days <= 7 ? '#F87171' : days <= 30 ? '#FBBF24' : '#34D399';
    el.appendChild(mk('div', 'exval', d.toLocaleDateString(LANG === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' })));
    var sub = days < 0 ? t('expired') : (days.toLocaleString(LANG === 'ar' ? 'ar-EG' : 'en-GB') + ' ' + t('days_left'));
    var dEl = mk('div', 'exdays', sub);
    dEl.style.color = color;
    el.appendChild(dEl);
    el.classList.remove('hidden');
  }
};
