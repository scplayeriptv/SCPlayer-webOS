/* ترجمة بسيطة: عربي / إنجليزي */
var I18N = {
  ar: {
    app: 'SC Player', live: 'البث المباشر', movies: 'أفلام', series: 'مسلسلات', settings: 'الإعدادات',
    change_list: 'تغيير القائمة', reload: 'إعادة تحميل', exit: 'خروج', pro: 'Pro', all: 'الكل', search: 'بحث…',
    add_title: 'إضافة قائمة', xtream: 'Xtream', m3u: 'رابط M3U', name: 'اسم القائمة', server: 'السيرفر (http://...)',
    user: 'اسم المستخدم', pass: 'كلمة السر', m3u_url: 'رابط M3U', save: 'حفظ ودخول', cancel: 'إلغاء',
    loading: 'جاري التحميل…', error_load: 'مقدرتش أحمّل القائمة. اتأكد من البيانات والنت.', empty: 'مفيش عناصر',
    play_error: 'مقدرتش أشغّل ده', retry: 'إعادة المحاولة', lang: 'اللغة', lang_val: 'العربية',
    remove: 'مسح القائمة دي', about: 'عن التطبيق', back: 'رجوع', episodes: 'الحلقات', season: 'الموسم',
    pro_title: 'Pro — محتاج تفعيل', pro_desc: 'ابعت كود الجهاز (الماك) ده لصاحب التطبيق علشان يفعّله.',
    pro_active: 'Pro مفعّل. شكراً ليك!', pro_check: 'اتفعّلت — افحص تاني', pro_checking: 'بيتفحص…',
    pro_offline: 'مقدرتش أوصل لسيرفر التفعيل. اتأكد من النت.', pro_locked: 'مقفول — دوس للتفعيل', pro_on: 'مفعّل',
    playlists: 'القوايم', fill_all: 'املا كل الحقول', connecting: 'بيتصل بالسيرفر…', expires: 'ينتهي في',
    unlimited: 'غير محدود', welcome_hint: 'استخدم الأسهم و OK للتنقل'
  },
  en: {
    app: 'SC Player', live: 'Live TV', movies: 'Movies', series: 'Series', settings: 'Settings',
    change_list: 'Change playlist', reload: 'Reload', exit: 'Exit', pro: 'Pro', all: 'All', search: 'Search…',
    add_title: 'Add playlist', xtream: 'Xtream', m3u: 'M3U link', name: 'Playlist name', server: 'Server (http://...)',
    user: 'Username', pass: 'Password', m3u_url: 'M3U URL', save: 'Save & enter', cancel: 'Cancel',
    loading: 'Loading…', error_load: 'Could not load the playlist. Check the details and your connection.', empty: 'Nothing here',
    play_error: 'Could not play this', retry: 'Retry', lang: 'Language', lang_val: 'English',
    remove: 'Remove this playlist', about: 'About', back: 'Back', episodes: 'Episodes', season: 'Season',
    pro_title: 'Pro — activation required', pro_desc: 'Send this device code (MAC) to the app owner to activate it.',
    pro_active: 'Pro is active. Thank you!', pro_check: "I've been activated — check again", pro_checking: 'Checking…',
    pro_offline: "Couldn't reach the activation server. Check your internet.", pro_locked: 'Locked — select to unlock', pro_on: 'Active',
    playlists: 'Playlists', fill_all: 'Fill in all fields', connecting: 'Connecting…', expires: 'Expires',
    unlimited: 'Unlimited', welcome_hint: 'Use arrows and OK to navigate'
  }
};
var LANG = (function () {
  try { var s = localStorage.getItem('sc_lang'); if (s) return s; } catch (e) {}
  return (navigator.language || 'ar').toLowerCase().indexOf('en') === 0 ? 'en' : 'ar';
})();
function t(k) { return (I18N[LANG] && I18N[LANG][k]) || I18N.en[k] || k; }
function setLang(l) {
  LANG = l;
  try { localStorage.setItem('sc_lang', l); } catch (e) {}
  applyLang();
}
function applyLang() {
  document.documentElement.lang = LANG;
  document.documentElement.dir = LANG === 'ar' ? 'rtl' : 'ltr';
}
applyLang();
