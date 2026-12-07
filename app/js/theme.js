/* ===== الثيمات =====
   نسخة من ألوان تطبيق الأندرويد (ui/theme/Theme.kt): كل ثيم له خلفية ولوحة ولون تمييز
   وتدرّج ووهج. التصفّح بينها هييجي في مرحلة الإعدادات؛ دلوقتي الثيم الافتراضي قرمزي
   (نفس هوية نسخة LG الحالية) وأي ثيم تاني بيتفعّل بـ Theme.set('violet') مثلاً. */
var THEMES = {
  crimson:{ n:'Crimson', bg:'#000000', panel:'#0C0C0C', p:'#E11D2E', l:'#FF6B6B', g1:'#B91C1C', g2:'#EF4444', glow:'#7F1D1D', style:'waves' },
  violet: { n:'Violet',  bg:'#080512', panel:'#110A24', p:'#8B5CF6', l:'#C4B5FD', g1:'#7C3AED', g2:'#A855F7', glow:'#2563EB', style:'glow' },
  ocean:  { n:'Ocean',   bg:'#04101C', panel:'#08203A', p:'#0EA5E9', l:'#7DD3FC', g1:'#0284C7', g2:'#38BDF8', glow:'#6366F1', style:'glow' },
  emerald:{ n:'Emerald', bg:'#04120D', panel:'#072A1E', p:'#10B981', l:'#6EE7B7', g1:'#059669', g2:'#34D399', glow:'#0EA5E9', style:'glow' },
  sunset: { n:'Sunset',  bg:'#140A04', panel:'#2A1508', p:'#F97316', l:'#FDBA74', g1:'#EA580C', g2:'#FB923C', glow:'#EC4899', style:'glow' },
  rose:   { n:'Rose',    bg:'#14040C', panel:'#2A0816', p:'#EC4899', l:'#F9A8D4', g1:'#DB2777', g2:'#F472B6', glow:'#8B5CF6', style:'glow' },
  amoled: { n:'AMOLED',  bg:'#000000', panel:'#0A0A0A', p:'#8B5CF6', l:'#C4B5FD', g1:'#7C3AED', g2:'#A855F7', glow:'#1E3A8A', style:'glow' },
  aurora: { n:'Aurora',  bg:'#030B14', panel:'#07182A', p:'#2DD4BF', l:'#99F6E4', g1:'#0D9488', g2:'#8B5CF6', glow:'#22D3EE', style:'glow' },
  starry: { n:'Starry',  bg:'#05060F', panel:'#0B0E22', p:'#6366F1', l:'#A5B4FC', g1:'#4F46E5', g2:'#818CF8', glow:'#312E81', style:'glow' },
  neon:   { n:'Neon',    bg:'#07040F', panel:'#120826', p:'#D946EF', l:'#F0ABFC', g1:'#C026D3', g2:'#22D3EE', glow:'#06B6D4', style:'glow' },
  gold:   { n:'Gold',    bg:'#0A0804', panel:'#1A1408', p:'#F59E0B', l:'#FDE68A', g1:'#B45309', g2:'#FBBF24', glow:'#92400E', style:'glow' },
  forest: { n:'Forest',  bg:'#030A06', panel:'#0A1C12', p:'#22C55E', l:'#BBF7D0', g1:'#15803D', g2:'#4ADE80', glow:'#065F46', style:'glow' },
  dusk:   { n:'Dusk',    bg:'#0B0714', panel:'#1A1030', p:'#FB7185', l:'#FDA4AF', g1:'#E11D48', g2:'#F59E0B', glow:'#7C3AED', style:'glow' }
};

function hexA(hex, a) {
  var h = String(hex || '#000000').replace('#', '');
  if (h.length === 3) h = h.charAt(0) + h.charAt(0) + h.charAt(1) + h.charAt(1) + h.charAt(2) + h.charAt(2);
  var n = parseInt(h, 16);
  return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
}

var Theme = {
  id: 'crimson',
  list: function () { return Object.keys(THEMES); },
  load: function () {
    try { var s = localStorage.getItem('sc_theme'); if (s && THEMES[s]) Theme.id = s; } catch (e) {}
    return Theme.id;
  },
  set: function (id) {
    if (THEMES[id]) Theme.id = id;
    Theme.apply();
    try { localStorage.setItem('sc_theme', Theme.id); } catch (e) {}
  },
  apply: function () {
    var t = THEMES[Theme.id] || THEMES.crimson;
    var r = document.documentElement.style;
    r.setProperty('--bg', t.bg);
    r.setProperty('--panel', t.panel);
    r.setProperty('--primary', t.p);
    r.setProperty('--light', t.l);
    r.setProperty('--grad1', t.g1);
    r.setProperty('--grad2', t.g2);
    r.setProperty('--glow', t.glow);
    r.setProperty('--primary-a35', hexA(t.p, .35));
    r.setProperty('--primary-a14', hexA(t.p, .14));
    r.setProperty('--primary-a50', hexA(t.p, .50));
    r.setProperty('--glow-a25', hexA(t.glow, .25));
    if (document.body) document.body.setAttribute('data-bg', t.style || 'glow');
  },
  /* ألوان اللوحات: نفس توزيع الأندرويد — Live بلون الثيم، أفلام أزرق، مسلسلات برتقالي،
     المربعات الصغيرة رمادي مزرق، الخروج أحمر. */
  hub: function () {
    if (Theme.id === 'crimson') {
      return { live:['#E11D2E','#2A0508'], movies:['#B91C1C','#1C0306'], series:['#9F1239','#1C0306'],
               mini:['#B91C1C','#140406'], exit:['#EF4444','#7F1D1D'] };
    }
    var t = THEMES[Theme.id] || THEMES.violet;
    return { live:[t.g1, t.g2], movies:['#3B82F6','#1E3A8A'], series:['#F97316','#B45309'],
             mini:['#64748B','#1E293B'], exit:['#EF4444','#7F1D1D'] };
  }
};
