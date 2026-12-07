# SC Player — نسخة LG webOS (المرحلة 1)

## إيه ده
تطبيق ويب لشاشات LG (webOS)، منفصل تماماً عن تطبيق الأندرويد. ريبو مستقل. المشاهدة بس (من غير تحميل/تسجيل) + كود التفعيل Pro.

## الهيكل
- `app/appinfo.json` — بيانات التطبيق (id: com.scplayer.tv، type web، 1920x1080، disableBackHistoryAPI عشان زرار Back يوصل للتطبيق).
- `app/index.html`, `app/css/app.css`
- `app/js/config.js` — إعدادات (REQUIRE_ACTIVATION=false: المشاهدة مجانية؛ ACTIVATIONS_URL = نفس activations.txt بتاع ريبو الأندرويد).
- `app/js/i18n.js` — عربي/إنجليزي (يتغيّر من الإعدادات).
- `app/js/data.js` — تخزين القوايم (localStorage)، Xtream API، M3U parser، Library (كاش في الذاكرة).
- `app/js/premium.js` — كود الجهاز شكل MAC (من LGUDID لو متاح، وإلا كود ثابت متخزّن) + قراءة activations.txt (CODE أو CODE,yyyy-MM-dd) + كاش.
- `app/js/nav.js` — تنقّل بالأسهم (اتجاهي حسب مكان العناصر) + OK + Back (461) + الماوس (Magic Remote).
- `app/js/app.js` — الشاشات: splash، إضافة قائمة (Xtream / M3U)، القوايم، الرئيسية، التصفّح (تصنيفات + بحث + تحميل تدريجي)، المسلسل (مواسم/حلقات)، المشغّل، Pro، الإعدادات.
- `app/icon.png` (80), `app/largeIcon.png` (130).

## المشغّل
`<video>` الأصلي بتاع webOS (HLS شغّال أصلاً). البث المباشر: Xtream بيطلب `.m3u8`. أسهم أعلى/أسفل أو CH+/CH- = تغيير القناة، OK = إيقاف/تشغيل، يمين/يسار = ±10 ثواني للأفلام، Back = خروج.

## البناء (GitHub Actions)
`.github/workflows/build.yml` (بتعمله إنت يدوي من المتصفح): بيفك update.zip، يثبّت `@webos-tools/cli`، `ares-package app --no-minify`، ويرفع الـ IPK كـ Artifact وفي Release اسمه latest. الإصدار = 1.0.<run_number>.

## اتجرّب إيه
اتجرّب في Chromium بمقاس 1920x1080 ببيانات Xtream وهمية: الإضافة، الرئيسية (عربي/إنجليزي)، تصفّح الأفلام (2000 عنصر، تحميل تدريجي)، المسلسلات، التنقل بالأسهم، التفعيل (قائمة وهمية). مش متجرّب على شاشة LG حقيقية، ولا بناء الـ IPK.

## لسه (المرحلة 2)
- EPG ودليل البرامج، مفضلة، آخر مشاهدة/استكمال، كاش للقوايم (IndexedDB).
- التأكد من تشغيل الصيغ على شاشة حقيقية (TS/MKV)، وhls.js كاحتياطي.
- النشر على LG Content Store (حساب مطوّر + مراجعة) أو التثبيت بـ Developer Mode.
- تحذير: Chromium القديم في webOS 4 مش بيدعم بعض الـ CSS؛ مستهدف webOS 5+ (2020 وأحدث).

## 2026-11-29 — LG submission prep
- Added on-screen playback controls (prev, -10s, play/pause, +10s, next).
- Stored playlist credentials (pass/url) are now encoded; old data migrates on boot.
- Added PRIVACY.md and LG-Submission-Pack (description, UX scenario PDF, self-checklist draft, screenshots).
- NOT verified on a real TV or in a real ares-package build.

## 2026-12-02 — Removed all activation/Pro from the LG build (no outside-store activation). No Pro badge, screen, or activation network call.

## 2026-12-07 — Fixes from LG Cloud Test Lab (stuck on Add playlist)
- Remote arrows now move through Name/Server/Username/Password/Save in order (nav scoring uses overlap, not centers).
- Input fields are read-only while focused; OK opens the webOS keyboard; OK/Back/arrows leave edit mode.
- Failed Save (Xtream and M3U tabs) moves focus to the first empty field and opens its keyboard.
- First screen without playlists now has Settings and Exit buttons; Back there exits to LG Home.
- NOT verified on a real TV until GitHub build is green and the Test Lab retest passes.

## 2026-12-07 — Stage 1 toward Android parity (LG)
- Loading: auto-retry (3 tries) on network/timeout/5xx, cancel (Back or button), progress card (stage, KB, seconds, retry note); Xtream add falls back to get.php M3U if player_api returns non-JSON.
- Lists cached in IndexedDB (24h); Reload tile clears cache. Entering Live/Movies/Series is instant on second visit.
- Categories and items follow server category order (e.g. Adult last if server says so).
- Favorites per playlist for Live/Movies/Series: yellow button in lists/player, ★ button in player, "★ Favorites" category.
- Player: auto reconnect on stall (12s live / 20s VOD, resumes position) and on error (up to 6 live / 3 VOD).
- New SC logo used in splash, header, and app icons (icon.png, largeIcon.png).
- Not possible in a webOS web app: custom User-Agent headers (browser forbids it).
- NOT verified on a real TV until GitHub build is green and tested.

## 2026-12-07 — Stage 2 (LG): mini preview + manual ordering
- Live screen: mini preview (480x270) of the last channel played this session; no autoplay of any channel before the user plays one; OK on preview opens full screen; auto-retry on error; stops when leaving.
- "⇅ Sort" in the sidebar: categories by server order / my order / A–Z, manual arrange (OK grabs, up/down moves, OK drops), and manual arrange of favorites. Saved per playlist and per section.
- NOT verified on a real TV until GitHub build is green and tested.
