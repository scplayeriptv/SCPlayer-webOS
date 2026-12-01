# App Self Checklist — DRAFT (based on LG's public checklist page)

IMPORTANT: LG requires *actual test results on a real TV*. Items marked "VERIFY ON TV" must be tested by you on a physical LG TV before submitting. Download LG's official template from your Seller Lounge account and copy the results in.

| Item | Requirement | Status |
|---|---|---|
| Remote: 4-way arrows, OK, Back operate all selectable UI | Mandatory | Implemented; passed in browser keyboard test. VERIFY ON TV |
| Pointer (Magic Remote) operates all selectable UI | Mandatory | Implemented (hover focus + click). VERIFY ON TV |
| Visible selection effect on every selectable object | Mandatory | Implemented (white border, glow, scale). Passed in browser test |
| Wheel button scrolls lists | Mandatory | Native scrolling in list containers. VERIFY ON TV |
| Back on entry page returns to LG Home | Mandatory (webOS 23-25) | App calls platform back/close on Home screen. VERIFY ON TV |
| Playback controls usable with arrows, pointer and on-screen menu | Recommended | On-screen controls added (prev, -10s, play/pause, +10s, next). Passed in browser test |
| Play/Pause toggles | Recommended | Implemented |
| Loading indicator while content loads/buffers | Recommended | Spinner on loading and buffering |
| Min button 75x75 px, text 20 px at 1920x1080 | Recommended | Buttons >= 74 px high, text >= 22 px. Re-check on TV |
| Resolution 1920x1080 | Recommended | Set in appinfo.json |
| LG Virtual Keyboard for input fields | Recommended | Standard input fields are used. VERIFY ON TV |
| No hardcoded credentials/tokens in source | Privacy | None hardcoded. User-entered values stored encoded |
| No credential/token terms in file names | Privacy | OK |
| Prohibited content (gambling, violence, etc.) | Content | App ships no content; user's own playlists |

Open points to discuss with LG / verify:
- Whether user-provided playlist players are accepted (not covered by the public checklist page).
- Whether the optional Pro activation by device code (payment handled outside the app) is acceptable. If not, set CONFIG.REQUIRE_ACTIVATION=false and hide the Pro screen in the store build.
